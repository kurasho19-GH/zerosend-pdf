import {
  type ImageStampBlockConfig,
  type PipelineBlock,
  type PipelineContext,
  PipelineUserError,
} from './types';
import {
  buildDefaultPageDescriptors,
  buildPdfDocumentFromDescriptors,
} from './utils';

const MM_TO_PT = 72 / 25.4;
const DEFAULT_MARGIN_MM = 14;

/** DataURL（data:image/png;base64,... または image/jpeg）をバイナリとMIME型へ変換 */
function decodeImageDataUrl(dataUrl: string): {
  bytes: Uint8Array;
  kind: 'png' | 'jpeg';
} {
  const match = /^data:(image\/(?:png|jpe?g));base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new PipelineUserError(
      '画像スタンプ：PNGまたはJPG形式のスタンプ画像を選択してください。'
    );
  }
  const mime = match[1].toLowerCase();
  const base64 = match[2];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return {
    bytes,
    kind: mime === 'image/png' ? 'png' : 'jpeg',
  };
}

/**
 * Pro限定ブロック：画像スタンプ（社印・角印・電子印鑑）押印
 * 1枚の画像オブジェクトをPDF内へ埋め込み、対象ページで共有参照するため軽量に出力できる
 */
export const imageStampBlock: PipelineBlock<ImageStampBlockConfig> = {
  type: 'imageStamp',
  stepLabel: '画像スタンプ（電子印鑑・社印）を押印中...',

  async execute(context: PipelineContext, config: ImageStampBlockConfig): Promise<void> {
    if (!config.imageDataUrl.trim()) {
      throw new PipelineUserError(
        '画像スタンプ：押印するPNG/JPG画像を選択してください（不要な場合はブロックをOFFにしてください）。'
      );
    }

    if (!context.pdfDoc) {
      const descriptors = context.resolvedPages ?? buildDefaultPageDescriptors(context.inputFiles);
      context.resolvedPages = descriptors;
      context.pdfDoc = await buildPdfDocumentFromDescriptors(context, descriptors);
    }

    const { bytes, kind } = decodeImageDataUrl(config.imageDataUrl);
    const embeddedImage =
      kind === 'png'
        ? await context.pdfDoc.embedPng(bytes)
        : await context.pdfDoc.embedJpg(bytes);

    const pages = context.pdfDoc.getPages();
    const totalPages = pages.length;
    if (totalPages === 0) return;

    const widthMm = Math.min(120, Math.max(8, config.widthMm || 24));
    const drawWidth = widthMm * MM_TO_PT;
    const aspectRatio = embeddedImage.width > 0 ? embeddedImage.height / embeddedImage.width : 1;
    const drawHeight = drawWidth * aspectRatio;
    const marginPt = DEFAULT_MARGIN_MM * MM_TO_PT;
    const offsetXPt = (config.offsetXMm || 0) * MM_TO_PT;
    const offsetYPt = (config.offsetYMm || 0) * MM_TO_PT;
    const opacity = Math.min(1, Math.max(0.1, config.opacity || 0.9));

    let stampedCount = 0;

    for (let i = 0; i < totalPages; i++) {
      if (config.targetPages === 'first' && i !== 0) continue;
      if (config.targetPages === 'last' && i !== totalPages - 1) continue;

      const page = pages[i];
      const { width: pageW, height: pageH } = page.getSize();

      let x = 0;
      let y = 0;
      switch (config.anchor) {
        case 'bottom-right':
          x = pageW - drawWidth - marginPt;
          y = marginPt;
          break;
        case 'top-right':
          x = pageW - drawWidth - marginPt;
          y = pageH - drawHeight - marginPt;
          break;
        case 'bottom-left':
          x = marginPt;
          y = marginPt;
          break;
        case 'top-left':
          x = marginPt;
          y = pageH - drawHeight - marginPt;
          break;
        case 'center':
          x = (pageW - drawWidth) / 2;
          y = (pageH - drawHeight) / 2;
          break;
      }

      page.drawImage(embeddedImage, {
        x: x + offsetXPt,
        y: y + offsetYPt,
        width: drawWidth,
        height: drawHeight,
        opacity,
      });
      stampedCount++;
    }

    const targetLabel =
      config.targetPages === 'first'
        ? '1ページ目のみ'
        : config.targetPages === 'last'
        ? '最終ページのみ'
        : `全 ${stampedCount} ページ`;

    context.meta.logs.push(
      `画像スタンプ「${config.imageFileName || 'スタンプ画像'}」（幅 ${widthMm}mm / ${targetLabel}）を押印しました`
    );
  },
};