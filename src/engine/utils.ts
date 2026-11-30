import { PDFDocument, degrees } from 'pdf-lib';
import {
  type InputFileItem,
  type PageFilterMode,
  type PipelineContext,
  type ResolvedPageDescriptor,
  type RotationAngle,
  PipelineUserError,
} from './types';
import { releaseCanvas } from './pdfjsService';

const A4_SHORT_PT = 595.28;
const A4_LONG_PT = 841.89;

/** 一意なIDを生成する */
export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/** バイト数を人間が読みやすい表記（KB / MB）に変換する */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** 全角数字・全角カンマ・全角ハイフンを半角へ正規化する */
export function normalizePageRangeInput(raw: string): string {
  return raw
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[、，]/g, ',')
    .replace(/[ー－―〜～–—]/g, '-')
    .trim();
}

/**
 * ページ番号文字列（例: "1, 3-5"）をパースし、1始まりのページ番号Setを返す
 */
export function parsePageNumberSpec(
  rawInput: string,
  totalPages?: number
): { pages: Set<number>; error?: string } {
  const normalized = normalizePageRangeInput(rawInput);
  const pages = new Set<number>();

  if (!normalized) {
    return { pages };
  }

  const tokens = normalized.split(',').map((t) => t.trim()).filter(Boolean);

  for (const token of tokens) {
    if (token.includes('-')) {
      const parts = token.split('-').map((p) => p.trim());
      if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
        return {
          pages,
          error: `範囲指定「${token}」の書式が正しくありません（例: 1, 3-5）。`,
        };
      }
      const start = Number(parts[0]);
      const end = Number(parts[1]);
      if (start < 1 || end < 1) {
        return {
          pages,
          error: 'ページ番号は 1 以上の数字で指定してください。',
        };
      }
      if (start > end) {
        return {
          pages,
          error: `範囲指定「${token}」の開始ページが終了ページより大きくなっています。`,
        };
      }
      for (let p = start; p <= end; p++) {
        if (!totalPages || p <= totalPages) {
          pages.add(p);
        }
      }
    } else {
      if (!/^\d+$/.test(token)) {
        return {
          pages,
          error: `「${token}」は有効なページ番号ではありません（例: 1, 3-5）。`,
        };
      }
      const pageNum = Number(token);
      if (pageNum < 1) {
        return {
          pages,
          error: 'ページ番号は 1 以上の数字で指定してください。',
        };
      }
      if (!totalPages || pageNum <= totalPages) {
        pages.add(pageNum);
      }
    }
  }

  return { pages };
}

/**
 * 1始まりのページ番号Setをコンパクトな範囲文字列（例: "1, 3-5, 8"）へ変換する（サムネイル操作との双方向同期用）
 */
export function formatPageSetToRangeString(pages: Set<number>): string {
  const sorted = Array.from(pages)
    .filter((n) => Number.isInteger(n) && n >= 1)
    .sort((a, b) => a - b);

  if (sorted.length === 0) return '';

  const ranges: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    if (cur === prev + 1) {
      prev = cur;
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = cur;
      prev = cur;
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);

  return ranges.join(', ');
}

/**
 * 除外モード / 抽出モードと入力文字列から、各ページ（1..totalPages）が採用されるかどうかを計算する
 */
export function evaluatePageSelection(
  filterMode: PageFilterMode,
  rawInput: string,
  totalPages: number
): { keptPageNumbers: Set<number>; specifiedPages: Set<number>; error?: string } {
  const { pages: specifiedPages, error } = parsePageNumberSpec(
    rawInput,
    totalPages > 0 ? totalPages : undefined
  );

  const keptPageNumbers = new Set<number>();
  if (error) {
    return { keptPageNumbers, specifiedPages, error };
  }

  for (let p = 1; p <= totalPages; p++) {
    if (filterMode === 'exclude') {
      if (!specifiedPages.has(p)) {
        keptPageNumbers.add(p);
      }
    } else {
      // extractモード：空欄の場合は全ページ採用、入力がある場合は指定ページのみ採用
      if (specifiedPages.size === 0 || specifiedPages.has(p)) {
        keptPageNumbers.add(p);
      }
    }
  }

  return { keptPageNumbers, specifiedPages };
}

/** PDF読み込みエラーを日本語メッセージへ変換する */
export function classifyPdfError(
  err: unknown,
  fileName: string
): { type: 'encrypted' | 'corrupted'; message: string } {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  const name = err instanceof Error ? err.name.toLowerCase() : '';
  if (msg.includes('encrypt') || name.includes('encrypt') || msg.includes('password')) {
    return {
      type: 'encrypted',
      message: `「${fileName}」はパスワードで保護されているため処理できません。パスワードを解除してから再度お試しください。`,
    };
  }
  return {
    type: 'corrupted',
    message: `「${fileName}」は破損しているか、有効なPDF形式として読み込めませんでした。`,
  };
}

/** ブラウザ上で画像バイナリが正常にデコード可能か検証する */
async function verifyImageDecodable(bytes: Uint8Array, mimeType: string): Promise<boolean> {
  return new Promise((resolve) => {
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img.naturalWidth > 0 && img.naturalHeight > 0);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    img.src = url;
  });
}

/** 選択・ドロップされた File を検査し InputFileItem を生成する */
export async function inspectInputFile(file: File): Promise<InputFileItem> {
  const id = createId('file');
  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
  const isJpg =
    file.type === 'image/jpeg' || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg');
  const isPng = file.type === 'image/png' || lowerName.endsWith('.png');

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return {
      id,
      name: file.name,
      size: file.size,
      kind: isPdf ? 'pdf' : 'image',
      mimeType: file.type || 'application/octet-stream',
      pageCount: 0,
      bytes: new Uint8Array(0),
      rotation: 0,
      error: {
        type: 'corrupted',
        message: `「${file.name}」の読み込みに失敗しました。ファイルが破損していないかご確認ください。`,
      },
    };
  }

  const bytes = new Uint8Array(buffer);

  if (!isPdf && !isJpg && !isPng) {
    return {
      id,
      name: file.name,
      size: file.size,
      kind: 'pdf',
      mimeType: file.type || 'application/octet-stream',
      pageCount: 0,
      bytes,
      rotation: 0,
      error: {
        type: 'unsupported',
        message: `「${file.name}」は未対応の形式です。PDF・JPG・PNGファイルを選択してください。`,
      },
    };
  }

  if (isPdf) {
    if (bytes.byteLength === 0) {
      return {
        id,
        name: file.name,
        size: file.size,
        kind: 'pdf',
        mimeType: 'application/pdf',
        pageCount: 0,
        bytes,
        rotation: 0,
        error: {
          type: 'corrupted',
          message: `「${file.name}」は空のファイル（0バイト）のため処理できません。`,
        },
      };
    }
    try {
      const pdfDoc = await PDFDocument.load(bytes, { updateMetadata: false });
      const pageCount = pdfDoc.getPageCount();
      return {
        id,
        name: file.name,
        size: file.size,
        kind: 'pdf',
        mimeType: 'application/pdf',
        pageCount,
        bytes,
        rotation: 0,
      };
    } catch (err) {
      const classified = classifyPdfError(err, file.name);
      return {
        id,
        name: file.name,
        size: file.size,
        kind: 'pdf',
        mimeType: 'application/pdf',
        pageCount: 0,
        bytes,
        rotation: 0,
        error: classified,
      };
    }
  }

  const resolvedMime = isPng ? 'image/png' : 'image/jpeg';
  const ok = await verifyImageDecodable(bytes, resolvedMime);
  if (!ok) {
    return {
      id,
      name: file.name,
      size: file.size,
      kind: 'image',
      mimeType: resolvedMime,
      pageCount: 0,
      bytes,
      rotation: 0,
      error: {
        type: 'corrupted',
        message: `「${file.name}」は画像データとして読み込めませんでした。ファイルが破損している可能性があります。`,
      },
    };
  }

  return {
    id,
    name: file.name,
    size: file.size,
    kind: 'image',
    mimeType: resolvedMime,
    pageCount: 1,
    bytes,
    rotation: 0,
  };
}

/** Canvas APIを用いて画像を最大幅リサイズ＆JPEG品質圧縮する（使用後はCanvasメモリを即時解放） */
export async function compressImageViaCanvas(
  bytes: Uint8Array,
  mimeType: string,
  maxWidth: number,
  jpegQuality: number
): Promise<{ bytes: Uint8Array; mimeType: 'image/jpeg' }> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      try {
        let targetWidth = img.naturalWidth;
        let targetHeight = img.naturalHeight;

        if (maxWidth > 0 && targetWidth > maxWidth) {
          const ratio = maxWidth / targetWidth;
          targetWidth = Math.max(1, Math.round(targetWidth * ratio));
          targetHeight = Math.max(1, Math.round(targetHeight * ratio));
        }

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          releaseCanvas(canvas);
          reject(new PipelineUserError('ブラウザのCanvas描画コンテキストを初期化できませんでした。'));
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const clampedQuality = Math.min(0.95, Math.max(0.5, jpegQuality));
        canvas.toBlob(
          async (outBlob) => {
            releaseCanvas(canvas);
            if (!outBlob) {
              reject(new PipelineUserError('画像のJPEG圧縮処理に失敗しました。'));
              return;
            }
            const arrayBuf = await outBlob.arrayBuffer();
            resolve({
              bytes: new Uint8Array(arrayBuf),
              mimeType: 'image/jpeg',
            });
          },
          'image/jpeg',
          clampedQuality
        );
      } catch {
        releaseCanvas(canvas);
        reject(new PipelineUserError('画像の変換処理中にエラーが発生しました。'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new PipelineUserError('画像データのデコードに失敗しました。破損ファイルの可能性があります。'));
    };

    img.src = url;
  });
}

/** 2つの回転角を時計回り360°で合算する */
export function addRotations(a: RotationAngle, b: RotationAngle): RotationAngle {
  return (((a + b) % 360) as RotationAngle);
}

/** 全入力ファイルからデフォルトのページ記述子リスト（ファイル個別回転を反映）を作る */
export function buildDefaultPageDescriptors(inputFiles: InputFileItem[]): ResolvedPageDescriptor[] {
  const list: ResolvedPageDescriptor[] = [];
  for (const file of inputFiles) {
    if (file.error) continue;
    if (file.kind === 'pdf') {
      for (let i = 0; i < file.pageCount; i++) {
        list.push({
          sourceFileId: file.id,
          sourceKind: 'pdf',
          sourcePageIndex: i,
          rotation: file.rotation,
        });
      }
    } else {
      list.push({
        sourceFileId: file.id,
        sourceKind: 'image',
        sourcePageIndex: 0,
        rotation: file.rotation,
      });
    }
  }
  return list;
}

/** ページ記述子リストから新しい PDFDocument を構築する */
export async function buildPdfDocumentFromDescriptors(
  context: PipelineContext,
  descriptors: ResolvedPageDescriptor[]
): Promise<PDFDocument> {
  const outDoc = await PDFDocument.create();
  const fileMap = new Map<string, InputFileItem>(context.inputFiles.map((f) => [f.id, f]));
  const loadedPdfCache = new Map<string, PDFDocument>();

  for (const desc of descriptors) {
    const file = fileMap.get(desc.sourceFileId);
    if (!file) {
      throw new PipelineUserError('入力ファイル情報が見つかりませんでした。再度ファイルを追加してください。');
    }
    if (file.error) {
      throw new PipelineUserError(file.error.message);
    }

    if (desc.sourceKind === 'pdf') {
      let srcPdf = loadedPdfCache.get(file.id);
      if (!srcPdf) {
        try {
          srcPdf = await PDFDocument.load(file.bytes, { updateMetadata: false });
          loadedPdfCache.set(file.id, srcPdf);
        } catch (err) {
          throw new PipelineUserError(classifyPdfError(err, file.name).message);
        }
      }
      const [copiedPage] = await outDoc.copyPages(srcPdf, [desc.sourcePageIndex]);
      if (desc.rotation !== 0) {
        const currentAngle = copiedPage.getRotation().angle;
        copiedPage.setRotation(degrees((currentAngle + desc.rotation) % 360));
      }
      outDoc.addPage(copiedPage);
    } else {
      const workingImg = context.workingImageBuffers.get(file.id);
      const imgBytes = workingImg ? workingImg.bytes : file.bytes;
      const imgMime = workingImg ? workingImg.mimeType : file.mimeType;

      let embeddedImg;
      try {
        if (imgMime === 'image/png') {
          embeddedImg = await outDoc.embedPng(imgBytes);
        } else {
          embeddedImg = await outDoc.embedJpg(imgBytes);
        }
      } catch {
        const normalized = await compressImageViaCanvas(imgBytes, imgMime, 0, 0.92);
        embeddedImg = await outDoc.embedJpg(normalized.bytes);
      }

      const isLandscape = embeddedImg.width > embeddedImg.height;
      const baseWidth = isLandscape ? A4_LONG_PT : A4_SHORT_PT;
      const pageWidth = baseWidth;
      const pageHeight = Math.max(1, baseWidth * (embeddedImg.height / embeddedImg.width));

      const page = outDoc.addPage([pageWidth, pageHeight]);
      page.drawImage(embeddedImg, {
        x: 0,
        y: 0,
        width: pageWidth,
        height: pageHeight,
      });

      if (desc.rotation !== 0) {
        page.setRotation(degrees(desc.rotation));
      }
    }
  }

  return outDoc;
}

/** PDFドキュメントの不要メタデータをすべてクリアする */
export function clearPdfMetadata(pdfDoc: PDFDocument): void {
  pdfDoc.setTitle('');
  pdfDoc.setAuthor('');
  pdfDoc.setSubject('');
  pdfDoc.setKeywords([]);
  pdfDoc.setCreator('');
  pdfDoc.setProducer('');
}