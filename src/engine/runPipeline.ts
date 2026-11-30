import { mergeBlock } from './mergeBlock';
import { optimizeBlock } from './optimizeBlock';
import { rasterizeAndCompressPdf } from './pdfjsService';
import { renameBlock, stripExtension } from './renameBlock';
import { watermarkBlock } from './watermarkBlock';
import {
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
      id: 'block-rename',
      type: 'rename',
      enabled: true,
      config: {
        addDatePrefix: true,
        prefix: '',
        baseName: '請求書まとめ',
        suffix: '提出用',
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

/** localStorage から名前付きプリセット一覧（最大3枠）を読み込む */
export function loadNamedPresetsFromLocalStorage(): NamedPipelinePreset[] {
  try {
    const raw = localStorage.getItem(NAMED_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as NamedPipelinePreset[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.blocks))
      .slice(0, MAX_FREE_PRESETS)
      .map((p) => ({
        ...p,
        blocks: normalizeBlocks(p.blocks),
      }));
  } catch {
    return [];
  }
}

/** 名前付きプリセット一覧を localStorage へ保存する */
export function saveNamedPresetsToLocalStorage(presets: NamedPipelinePreset[]): void {
  try {
    localStorage.setItem(
      NAMED_PRESETS_STORAGE_KEY,
      JSON.stringify(presets.slice(0, MAX_FREE_PRESETS))
    );
  } catch {
    // 保存不可時は無視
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

  const enabledBlocks = blocks.filter((b) => b.enabled);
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