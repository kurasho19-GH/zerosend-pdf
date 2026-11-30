import type { PipelineBlock, PipelineContext, RenameBlockConfig } from './types';

/** OSでファイル名に使用できない文字を安全な文字へ置換する */
function sanitizeFilePart(raw: string): string {
  return raw
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '')
    .trim();
}

/** ローカル日時から YYYYMMDD 文字列を生成する */
export function formatDateYYYYMMDD(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/** 入力ファイル名から拡張子を除いたベース名を取得する */
export function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '');
}

/**
 * ルール設定から最終出力ファイル名を生成する（UIのリアルタイムプレビューと実行処理で共通利用）
 */
export function generateOutputFileName(
  config: RenameBlockConfig,
  fallbackBaseName = 'まとめ資料',
  now: Date = new Date()
): string {
  const parts: string[] = [];

  if (config.addDatePrefix) {
    parts.push(formatDateYYYYMMDD(now));
  }

  const cleanPrefix = sanitizeFilePart(config.prefix).replace(/^_+|_+$/g, '');
  if (cleanPrefix) {
    parts.push(cleanPrefix);
  }

  const rawBase = sanitizeFilePart(config.baseName).replace(/^_+|_+$/g, '');
  const cleanFallback = sanitizeFilePart(fallbackBaseName).replace(/^_+|_+$/g, '') || 'output';
  parts.push(rawBase || cleanFallback);

  const cleanSuffix = sanitizeFilePart(config.suffix).replace(/^_+|_+$/g, '');
  if (cleanSuffix) {
    parts.push(cleanSuffix);
  }

  const joined = parts.join('_').replace(/\.pdf$/i, '');
  return `${joined || 'output'}.pdf`;
}

/**
 * ブロックC：ルール一括リネーム
 * - 日付プレフィックス（YYYYMMDD_）・接頭辞・ベース名・接尾辞から出力ファイル名を自動生成
 */
export const renameBlock: PipelineBlock<RenameBlockConfig> = {
  type: 'rename',
  stepLabel: 'ブロックC：出力ファイル名を生成中...',

  async execute(context: PipelineContext, config: RenameBlockConfig): Promise<void> {
    const firstFileBase = context.inputFiles[0]
      ? stripExtension(context.inputFiles[0].name)
      : 'まとめ資料';

    context.outputFileName = generateOutputFileName(config, firstFileBase, new Date());
    context.meta.logs.push(`リネーム適用：${context.outputFileName}`);
  },
};