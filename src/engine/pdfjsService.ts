import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';
import { type InputFileItem, PipelineUserError } from './types';

// CDN通信を一切発生させないよう、ViteでローカルバンドルされたWorkerアセットを設定
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/** Canvasメモリを即座に解放するヘルパー */
export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * 入力ファイル（PDFまたは画像）の全ページ縮小サムネイル（DataURL配列）を生成する
 * pdfjsへ渡すバイト列は .slice() で複製し、元の ArrayBuffer が detach されるのを防止する
 */
export async function renderFileThumbnails(
  file: InputFileItem,
  targetWidth = 220
): Promise<string[]> {
  if (file.error || file.pageCount <= 0) {
    return [];
  }

  if (file.kind === 'image') {
    return new Promise((resolve) => {
      const blob = new Blob([file.bytes], { type: file.mimeType });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        const scale = img.naturalWidth > targetWidth ? targetWidth / img.naturalWidth : 1;
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          releaseCanvas(canvas);
          resolve([]);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        releaseCanvas(canvas);
        resolve([dataUrl]);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve([]);
      };
      img.src = url;
    });
  }

  // PDFの各ページを縮小レンダリング
  const loadingTask = pdfjsLib.getDocument({
    data: file.bytes.slice(),
    isEvalSupported: false,
  });

  const thumbnails: string[] = [];
  const pdf = await loadingTask.promise;

  try {
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = baseViewport.width > 0 ? targetWidth / baseViewport.width : 0.4;
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        thumbnails.push(canvas.toDataURL('image/jpeg', 0.76));
      }

      releaseCanvas(canvas);
      page.cleanup();
    }
  } finally {
    await pdf.destroy();
  }

  return thumbnails;
}

/**
 * スキャンPDF向け「強圧縮モード」：
 * PDFDocument の各ページを pdfjs-dist で指定DPI相当のCanvasへ描画し、JPEG再圧縮して再構築する
 */
export async function rasterizeAndCompressPdf(
  sourceDoc: PDFDocument,
  dpi: number,
  jpegQuality: number,
  onPageProgress?: (current: number, total: number) => void
): Promise<PDFDocument> {
  const tempPdfBytes = await sourceDoc.save({ useObjectStreams: false });
  const loadingTask = pdfjsLib.getDocument({
    data: tempPdfBytes.slice(),
    isEvalSupported: false,
  });

  const pdf = await loadingTask.promise;
  const outDoc = await PDFDocument.create();
  const renderScale = Math.max(0.8, dpi / 72);
  const clampedQuality = Math.min(0.95, Math.max(0.4, jpegQuality));

  try {
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      onPageProgress?.(pageNum, pdf.numPages);
      const page = await pdf.getPage(pageNum);
      const ptViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(renderViewport.width));
      canvas.height = Math.max(1, Math.floor(renderViewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        releaseCanvas(canvas);
        throw new PipelineUserError('強圧縮処理用のCanvasコンテキストを取得できませんでした。');
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;

      const jpegBlob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/jpeg', clampedQuality);
      });

      // メモリリーク防止のため即座にCanvasサイズを0へ解放
      releaseCanvas(canvas);
      page.cleanup();

      if (!jpegBlob) {
        throw new PipelineUserError(`${pageNum}ページ目のJPEG再圧縮に失敗しました。`);
      }

      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const embeddedJpg = await outDoc.embedJpg(jpegBytes);
      const outPage = outDoc.addPage([ptViewport.width, ptViewport.height]);
      outPage.drawImage(embeddedJpg, {
        x: 0,
        y: 0,
        width: ptViewport.width,
        height: ptViewport.height,
      });
    }
  } finally {
    await pdf.destroy();
  }

  return outDoc;
}