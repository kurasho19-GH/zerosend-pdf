import { zipSync } from 'fflate';
import { IS_PRO_EDITION } from '../config/edition';
import { imageStampBlock } from './imageStampBlock';
import { mergeBlock } from './mergeBlock';
import { optimizeBlock } from './optimizeBlock';
import { rasterizeAndCompressPdf } from './pdfjsService';
import { renameBlock, stripExtension } from './renameBlock';
import { watermarkBlock } from './watermarkBlock';
import {
  type BatchItemSummary,
  type BatchPipelineResult,
  type BlockType,
  type InputFileItem,
  type NamedPipelinePreset,
  type PipelineBlock,
  type PipelineBlockItem,
  type PipelineContext,
  type PipelinePreset,
  type PipelineProgress,
  type PipelineResult,
  PipelineUserError,
} from './types';
import {
  buildDefaultPageDescriptors,
  buildPdfDocumentFromDescriptors,
  clearPdfMetadata,
  createId,
} from './utils';

const ACTIVE_BLOCKS_STORAGE_KEY = 'zerosend_pdf_active_blocks_v2';
const NAMED_PRESETS_STORAGE_KEY = 'zerosend_pdf_named_presets_v1';

/** 無料Web版で保存可能な名前付きプリセット上限 */
export const MAX_FREE_PRESETS = 3;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const BLOCK_REGISTRY: Record<BlockType, PipelineBlock<any>> = {
  merge: mergeBlock,
  optimize: optimizeBlock,
  watermark: watermarkBlock,
  imageStamp: imageStampBlock,
  rename: renameBlock,
};

/** 初期状態のデフォルト4ブロック構成 */
export function createDefaultBlocks(): PipelineBlockItem[] {
  return [
    {
      id: 'block-merge',
      type: 'merge',
      enabled: true,
      config: {
        filterMode: 'exclude',
        pageNumbers: '',
        rotation: 0,
      },
    },
    {
      id: 'block-optimize',
      type: 'optimize',
      enabled: true,
      config: {
        clearMetadata: true,
        useObjectStreams: true,
        compressImages: true,
        maxImageWidth: 1600,
        jpegQuality: 0.8,
        strongCompress: false,
        strongCompressDpi: 150,
      },
    },
    {
      id: 'block-watermark',
      type: 'watermark',
      enabled: false,
      config: {
        text: '控え',
        placement: 'center-diagonal',
        opacity: 0.25,
        color: 'red',
      },
    },
    {
      id: 'block-image-stamp',
      type: 'imageStamp',
      enabled: false,
      config: {
        imageDataUrl: '',
        imageFileName: '',
        anchor: 'bottom-right',
        offsetXMm: 0,
        offsetYMm: 0,
        widthMm: 24,
        opacity: 0.9,
        targetPages: 'first',
      },
    },
    {
      id: 'block-rename',
      type: 'rename',
      enabled: true,
      config: {
        addDatePrefix: true,
        prefix: '',
        baseName: '',
        suffix: '',
      },
    },
  ];
}

/** ブロック配列をディープコピーし、不足している新ブロックがあれば補完する */
export function normalizeBlocks(rawBlocks: PipelineBlockItem[]): PipelineBlockItem[] {
  const defaults = createDefaultBlocks();
  const cloned = JSON.parse(JSON.stringify(rawBlocks)) as PipelineBlockItem[];
  const existingTypes = new Set(cloned.map((b) => b.type));

  for (const def of defaults) {
    if (!existingTypes.has(def.type)) {
      // renameの直前または末尾に追加
      const renameIdx = cloned.findIndex((b) => b.type === 'rename');
      if (renameIdx >= 0) {
        cloned.splice(renameIdx, 0, def);
      } else {
        cloned.push(def);
      }
    }
  }

  return cloned;
}

/** ブロック構成をプリセットJSON文字列へシリアライズする */
export function serializePreset(blocks: PipelineBlockItem[], name?: string): string {
  const preset: PipelinePreset = {
    version: 2,
    name,
    updatedAt: new Date().toISOString(),
    blocks,
  };
  return JSON.stringify(preset, null, 2);
}

/** JSON文字列からブロック構成を安全に復元する */
export function deserializePreset(jsonStr: string): PipelineBlockItem[] | null {
  try {
    const parsed = JSON.parse(jsonStr) as { blocks?: PipelineBlockItem[] };
    if (!parsed || !Array.isArray(parsed.blocks) || parsed.blocks.length === 0) {
      return null;
    }
    const validTypes = new Set<BlockType>(['merge', 'optimize', 'watermark', 'rename']);
    for (const b of parsed.blocks) {
      if (!b || typeof b.id !== 'string' || !validTypes.has(b.type) || typeof b.enabled !== 'boolean') {
        return null;
      }
    }
    return normalizeBlocks(parsed.blocks);
  } catch {
    return null;
  }
}

/** localStorage から直近のブロック設定を読み込む */
export function loadBlocksFromLocalStorage(): PipelineBlockItem[] {
  try {
    const raw = localStorage.getItem(ACTIVE_BLOCKS_STORAGE_KEY);
    if (!raw) return createDefaultBlocks();
    return deserializePreset(raw) ?? createDefaultBlocks();
  } catch {
    return createDefaultBlocks();
  }
}

/** localStorage へ現在のブロック設定を自動保存する */
export function saveBlocksToLocalStorage(blocks: PipelineBlockItem[]): void {
  try {
    localStorage.setItem(ACTIVE_BLOCKS_STORAGE_KEY, serializePreset(blocks));
  } catch {
    // プライベートモード等で保存不可の場合は無視
  }
}

/** localStorage から名前付きプリセット一覧を読み込む（無料版は最大3枠・Pro版は無制限） */
export function loadNamedPresetsFromLocalStorage(): NamedPipelinePreset[] {
  try {
    const raw = localStorage.getItem(NAMED_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as NamedPipelinePreset[];
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter(
      (p) => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.blocks)
    );
    const limited = IS_PRO_EDITION ? valid : valid.slice(0, MAX_FREE_PRESETS);
    return limited.map((p) => ({
      ...p,
      blocks: normalizeBlocks(p.blocks),
    }));
  } catch {
    return [];
  }
}

/** 名前付きプリセット一覧を localStorage へ保存する（無料版は最大3枠・Pro版は無制限） */
export function saveNamedPresetsToLocalStorage(presets: NamedPipelinePreset[]): void {
  try {
    const toSave = IS_PRO_EDITION ? presets : presets.slice(0, MAX_FREE_PRESETS);
    localStorage.setItem(NAMED_PRESETS_STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // 保存不可時は無視
  }
}

/** 名前付きプリセット一覧を共有用JSON文字列へ書き出す（Pro版） */
export function exportPresetsBundle(presets: NamedPipelinePreset[]): string {
  return JSON.stringify(
    {
      version: 1,
      app: 'Zero Send PDF Pro',
      exportedAt: new Date().toISOString(),
      presets,
    },
    null,
    2
  );
}

/** 共有用JSON文字列から名前付きプリセット一覧を復元する（Pro版） */
export function importPresetsBundle(jsonStr: string): NamedPipelinePreset[] | null {
  try {
    const parsed = JSON.parse(jsonStr) as {
      presets?: NamedPipelinePreset[];
      name?: string;
      blocks?: PipelineBlockItem[];
    };

    if (Array.isArray(parsed?.presets)) {
      const restored = parsed.presets
        .filter((p) => p && typeof p.name === 'string' && Array.isArray(p.blocks))
        .map((p) => ({
          id: createId('preset'),
          name: p.name.trim() || 'インポート済みプリセット',
          updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
          blocks: normalizeBlocks(p.blocks),
        }));
      return restored.length > 0 ? restored : null;
    }

    if (Array.isArray(parsed?.blocks)) {
      return [
        {
          id: createId('preset'),
          name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'インポート済みプリセット',
          updatedAt: new Date().toISOString(),
          blocks: normalizeBlocks(parsed.blocks),
        },
      ];
    }

    return null;
  } catch {
    return null;
  }
}

/** 新しい名前付きプリセットオブジェクトを作成する */
export function createNamedPreset(name: string, blocks: PipelineBlockItem[]): NamedPipelinePreset {
  return {
    id: createId('preset'),
    name: name.trim() || 'マイプリセット',
    updatedAt: new Date().toISOString(),
    blocks: JSON.parse(JSON.stringify(blocks)) as PipelineBlockItem[],
  };
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 40));
}

/**
 * ONになっている全パイプラインブロックを順番に実行し、最終PDFバイナリと統計情報を返す
 */
export async function runPipeline(
  blocks: PipelineBlockItem[],
  inputFiles: InputFileItem[],
  onProgress?: (progress: PipelineProgress) => void
): Promise<PipelineResult> {
  if (inputFiles.length === 0) {
    throw new PipelineUserError('処理するファイルが選択されていません。PDFまたは画像を追加してください。');
  }

  const errorFile = inputFiles.find((f) => Boolean(f.error));
  if (errorFile && errorFile.error) {
    throw new PipelineUserError(errorFile.error.message);
  }

  const enabledBlocks = blocks.filter((b) => b.enabled && (IS_PRO_EDITION || b.type !== 'imageStamp'));
  if (enabledBlocks.length === 0) {
    throw new PipelineUserError(
      '有効（ON）になっている処理ブロックがありません。少なくとも1つのブロックをONにして実行してください。'
    );
  }

  const startedAt = performance.now();
  const originalTotalBytes = inputFiles.reduce((acc, f) => acc + f.size, 0);
  const firstBaseName = stripExtension(inputFiles[0].name) || 'output';

  const context: PipelineContext = {
    inputFiles,
    workingImageBuffers: new Map(),
    pdfDoc: null,
    resolvedPages: null,
    outputFileName: `${firstBaseName}_processed.pdf`,
    saveOptions: {
      useObjectStreams: false,
    },
    clearMetadataRequested: false,
    pendingStrongCompress: null,
    meta: {
      originalTotalBytes,
      outputBytes: 0,
      finalPageCount: 0,
      startedAt,
      durationMs: 0,
      logs: [],
    },
  };

  const totalSteps = enabledBlocks.length + 1;

  for (let i = 0; i < enabledBlocks.length; i++) {
    const item = enabledBlocks[i];
    const executor = BLOCK_REGISTRY[item.type];
    const basePercent = Math.round(((i + 0.2) / totalSteps) * 100);

    onProgress?.({
      currentStep: i + 1,
      totalSteps,
      stepLabel: executor.stepLabel,
      percentage: Math.max(8, basePercent),
    });
    await yieldToBrowser();

    await executor.execute(context, item.config, (detail) => {
      onProgress?.({
        currentStep: i + 1,
        totalSteps,
        stepLabel: detail,
        percentage: Math.round(((i + 0.55) / totalSteps) * 100),
      });
    });
  }

  onProgress?.({
    currentStep: totalSteps,
    totalSteps,
    stepLabel: '最終PDFファイルを生成・書き出し中...',
    percentage: 90,
  });
  await yieldToBrowser();

  if (!context.pdfDoc) {
    const descriptors = context.resolvedPages ?? buildDefaultPageDescriptors(context.inputFiles);
    context.resolvedPages = descriptors;
    context.pdfDoc = await buildPdfDocumentFromDescriptors(context, descriptors);
  }

  // ブロックBがブロックAより前に置かれていた場合の予約強圧縮を実行
  if (context.pendingStrongCompress) {
    const { dpi, jpegQuality } = context.pendingStrongCompress;
    context.pdfDoc = await rasterizeAndCompressPdf(
      context.pdfDoc,
      dpi,
      jpegQuality,
      (cur, total) => {
        onProgress?.({
          currentStep: totalSteps,
          totalSteps,
          stepLabel: `強圧縮レンダリング中 (${cur}/${total} ページ・${dpi}dpi)...`,
          percentage: 92,
        });
      }
    );
    context.pendingStrongCompress = null;
  }

  if (context.clearMetadataRequested) {
    clearPdfMetadata(context.pdfDoc);
  }

  const pdfBytes = await context.pdfDoc.save({
    useObjectStreams: context.saveOptions.useObjectStreams,
  });

  const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
  const outputBytes = pdfBytes.byteLength;
  const finalPageCount = context.pdfDoc.getPageCount();
  const reductionPercent =
    originalTotalBytes > 0
      ? Number((((originalTotalBytes - outputBytes) / originalTotalBytes) * 100).toFixed(1))
      : 0;

  onProgress?.({
    currentStep: totalSteps,
    totalSteps,
    stepLabel: 'すべての処理が完了しました！',
    percentage: 100,
  });

  return {
    pdfBytes,
    outputFileName: context.outputFileName,
    originalTotalBytes,
    outputBytes,
    reductionPercent,
    finalPageCount,
    durationMs,
    logs: context.meta.logs,
  };
}

/**
 * Pro限定：複数ファイルを結合せず1件ずつパイプライン処理し、1つのZIPファイルへまとめて返す
 */
export async function runBatchIndividualPipeline(
  blocks: PipelineBlockItem[],
  inputFiles: InputFileItem[],
  onProgress?: (progress: PipelineProgress) => void
): Promise<BatchPipelineResult> {
  if (!IS_PRO_EDITION) {
    throw new PipelineUserError('個別一括ZIP出力は Zero Send PDF Pro 限定機能です。');
  }

  const validFiles = inputFiles.filter((f) => !f.error);
  if (validFiles.length === 0) {
    throw new PipelineUserError('処理対象の有効なファイルがありません。');
  }

  const startedAt = performance.now();
  const zipEntries: Record<string, Uint8Array> = {};
  const usedNames = new Set<string>();
  const items: BatchItemSummary[] = [];

  let totalOriginalBytes = 0;
  let totalOutputBytes = 0;

  for (let i = 0; i < validFiles.length; i++) {
    const file = validFiles[i];
    const basePercent = Math.round((i / validFiles.length) * 90);
    onProgress?.({
      currentStep: i + 1,
      totalSteps: validFiles.length,
      stepLabel: `個別処理中（${i + 1}/${validFiles.length}）：${file.name}`,
      percentage: basePercent,
    });

    const singleResult = await runPipeline(blocks, [file]);

    // 同一ファイル名の衝突を回避（例: report.pdf → report (2).pdf）
    let finalName = singleResult.outputFileName;
    if (usedNames.has(finalName.toLowerCase())) {
      const stem = finalName.replace(/\.pdf$/i, '');
      let seq = 2;
      while (usedNames.has(`${stem} (${seq}).pdf`.toLowerCase())) {
        seq++;
      }
      finalName = `${stem} (${seq}).pdf`;
    }
    usedNames.add(finalName.toLowerCase());

    zipEntries[finalName] = singleResult.pdfBytes;
    totalOriginalBytes += file.size;
    totalOutputBytes += singleResult.outputBytes;

    items.push({
      sourceName: file.name,
      outputFileName: finalName,
      originalBytes: file.size,
      outputBytes: singleResult.outputBytes,
      pageCount: singleResult.finalPageCount,
    });
  }

  onProgress?.({
    currentStep: validFiles.length,
    totalSteps: validFiles.length,
    stepLabel: 'ZIPアーカイブを生成しています...',
    percentage: 95,
  });

  // PDFは既に圧縮済みのため level: 0（無圧縮格納）で高速・省メモリにZIP化
  const zipBytes = zipSync(zipEntries, { level: 0 });
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const zipFileName = `ZeroSendPDF_一括処理_${ymd}.zip`;

  const durationMs = Math.round(performance.now() - startedAt);
  const reductionPercent =
    totalOriginalBytes > 0
      ? ((totalOriginalBytes - totalOutputBytes) / totalOriginalBytes) * 100
      : 0;

  onProgress?.({
    currentStep: validFiles.length,
    totalSteps: validFiles.length,
    stepLabel: '完了しました',
    percentage: 100,
  });

  return {
    zipBytes,
    zipFileName,
    items,
    totalOriginalBytes,
    totalOutputBytes,
    reductionPercent,
    durationMs,
  };
}
