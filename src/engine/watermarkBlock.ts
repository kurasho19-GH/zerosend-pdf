import { degrees } from 'pdf-lib';
import { releaseCanvas } from './pdfjsService';
import {
  type PipelineBlock,
  type PipelineContext,
  PipelineUserError,
  type WatermarkBlockConfig,
  type WatermarkColor,
} from './types';
import {
  buildDefaultPageDescriptors,
  buildPdfDocumentFromDescriptors,
} from './utils';

const COLOR_MAP: Record<WatermarkColor, string> = {
  red: '#DC2626',
  gray: '#475569',
  blue: '#1D4ED8',
};

/**
 * ブラウザ標準の日本語フォントを使ってCanvas上に透過PNGスタンプ画像を1枚だけ生成する
 * （フォント埋め込みを一切行わないため、何ページのPDFでも増加容量を十数KB以内に抑制できる）
 */
async function createWatermarkPngBytes(
  config: WatermarkBlockConfig
): Promise<{ bytes: Uint8Array; aspectRatio: number }> {
  const cleanText = config.text.trim();
  if (!cleanText) {
    throw new PipelineUserError('ブロックD（文字透かし）：透かし文字を入力してください。');
  }

  const canvas = document.createElement('canvas');
  const isStamp = config.placement === 'top-right';
  const fontSize = isStamp ? 54 : 86;
  const fontFamily =
    '"Hiragino Kaku Gothic ProN", "Hiragino Sans", "BIZ UDPGothic", "Meiryo", system-ui, sans-serif';

  const measureCtx = canvas.getContext('2d');
  if (!measureCtx) {
    releaseCanvas(canvas);
    throw new PipelineUserError('透かし描画用Canvasの初期化に失敗しました。');
  }

  measureCtx.font = `bold ${fontSize}px ${fontFamily}`;
  const measuredWidth = Math.ceil(measureCtx.measureText(cleanText).width);

  const padX = isStamp ? 44 : 56;
  const padY = isStamp ? 28 : 36;
  const width = Math.max(220, measuredWidth + padX * 2);
  const height = fontSize + padY * 2;

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    releaseCanvas(canvas);
    throw new PipelineUserError('透かし描画用Canvasの取得に失敗しました。');
  }

  ctx.clearRect(0, 0, width, height);
  ctx.globalAlpha = Math.min(0.5, Math.max(0.1, config.opacity));

  const strokeAndFill = COLOR_MAP[config.color] ?? COLOR_MAP.red;
  ctx.fillStyle = strokeAndFill;
  ctx.strokeStyle = strokeAndFill;

  if (isStamp) {
    // 右上スタンプ：日本のビジネス書類らしい角丸枠付きスタンプ描画
    const inset = 6;
    const r = 14;
    const rw = width - inset * 2;
    const rh = height - inset * 2;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(inset, inset, rw, rh, r);
    ctx.stroke();
  }

  ctx.font = `bold ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanText, width / 2, height / 2 + 2);

  const aspectRatio = width / height;

  const pngBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png');
  });
  releaseCanvas(canvas);

  if (!pngBlob) {
    throw new PipelineUserError('透かしPNG画像の生成に失敗しました。');
  }

  const arrayBuffer = await pngBlob.arrayBuffer();
  return {
    bytes: new Uint8Array(arrayBuffer),
    aspectRatio,
  };
}

/**
 * ブロックD：文字透かし挿入
 * - 1つの透過PNG XObjectを embedPng で埋め込み、全ページで共有描画する
 */
export const watermarkBlock: PipelineBlock<WatermarkBlockConfig> = {
  type: 'watermark',
  stepLabel: 'ブロックD：文字透かしを挿入中...',

  async execute(context: PipelineContext, config: WatermarkBlockConfig): Promise<void> {
    if (!context.pdfDoc) {
      const descriptors = context.resolvedPages ?? buildDefaultPageDescriptors(context.inputFiles);
      context.resolvedPages = descriptors;
      context.pdfDoc = await buildPdfDocumentFromDescriptors(context, descriptors);
    }

    const { bytes: pngBytes, aspectRatio } = await createWatermarkPngBytes(config);
    const sharedWatermarkImg = await context.pdfDoc.embedPng(pngBytes);

    const pages = context.pdfDoc.getPages();
    for (const page of pages) {
      const { width: pageW, height: pageH } = page.getSize();
      const shortSide = Math.min(pageW, pageH);

      if (config.placement === 'center-diagonal') {
        // ページ短辺の約62%をスタンプ幅とし、回転後の矩形中心がページ中央に一致するよう配置
        const drawW = Math.min(pageW * 0.78, shortSide * 0.65);
        const drawH = drawW / aspectRatio;
        const rad = (45 * Math.PI) / 180;
        const x = pageW / 2 - (drawW / 2) * Math.cos(rad) + (drawH / 2) * Math.sin(rad);
        const y = pageH / 2 - (drawW / 2) * Math.sin(rad) - (drawH / 2) * Math.cos(rad);

        page.drawImage(sharedWatermarkImg, {
          x,
          y,
          width: drawW,
          height: drawH,
          rotate: degrees(45),
        });
      } else {
        // 右上スタンプ配置
        const drawW = Math.min(150, shortSide * 0.26);
        const drawH = drawW / aspectRatio;
        const margin = Math.max(20, shortSide * 0.045);

        page.drawImage(sharedWatermarkImg, {
          x: Math.max(8, pageW - drawW - margin),
          y: Math.max(8, pageH - drawH - margin),
          width: drawW,
          height: drawH,
        });
      }
    }

    const posLabel = config.placement === 'center-diagonal' ? '中央斜め45°' : '右上スタンプ';
    context.meta.logs.push(
      `文字透かし挿入完了：「${config.text.trim()}」（${posLabel}・透明度${Math.round(config.opacity * 100)}%・スタンプ容量 ${(pngBytes.byteLength / 1024).toFixed(1)} KBを全${pages.length}ページで共有）`
    );
  },
};