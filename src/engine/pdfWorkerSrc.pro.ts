import pdfWorkerCode from 'pdfjs-dist/build/pdf.worker.min.mjs?raw';

let cachedBlobUrl: string | null = null;

/**
 * Pro単一HTML版（file:// 直開き対応）：
 * インライン化した PDF.js Worker コードから Blob URL を動的生成し、
 * 外部ファイル参照や file:// 由来の CORS 制約を回避して完全オフライン動作させる
 */
export function getPdfWorkerSrc(): string {
  if (!cachedBlobUrl) {
    const blob = new Blob([pdfWorkerCode], { type: 'text/javascript' });
    cachedBlobUrl = URL.createObjectURL(blob);
  }
  return cachedBlobUrl;
}