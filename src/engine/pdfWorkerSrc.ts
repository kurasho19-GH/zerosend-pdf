import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

/** 無料Web版：ViteがバンドルしたローカルWorkerアセットURLを返す */
export function getPdfWorkerSrc(): string {
  return pdfWorkerUrl;
}