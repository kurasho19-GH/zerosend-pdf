import {
  type MergeBlockConfig,
  type PipelineBlock,
  type PipelineContext,
  type ResolvedPageDescriptor,
  PipelineUserError,
} from './types';
import {
  addRotations,
  buildDefaultPageDescriptors,
  buildPdfDocumentFromDescriptors,
  evaluatePageSelection,
} from './utils';

/**
 * ブロックA：PDF結合＆ページ整理
 * - 複数PDF・画像の順番通りの結合＋ファイル単位回転の反映
 * - 「指定ページを除外する」または「指定ページだけ残す（抽出）」モード対応
 * - 一括回転（0° / 90° / 180° / 270°）対応
 */
export const mergeBlock: PipelineBlock<MergeBlockConfig> = {
  type: 'merge',
  stepLabel: 'ブロックA：結合・ページ整理中...',

  async execute(context: PipelineContext, config: MergeBlockConfig): Promise<void> {
    const allPages = buildDefaultPageDescriptors(context.inputFiles);
    const totalInputPages = allPages.length;

    if (totalInputPages === 0) {
      throw new PipelineUserError('結合対象のページがありません。有効なファイルを追加してください。');
    }

    const { keptPageNumbers, error } = evaluatePageSelection(
      config.filterMode,
      config.pageNumbers,
      totalInputPages
    );
    if (error) {
      throw new PipelineUserError(`ブロックA（ページ指定）：${error}`);
    }

    const keptDescriptors: ResolvedPageDescriptor[] = [];
    allPages.forEach((desc, idx) => {
      const pageNumber1Based = idx + 1;
      if (keptPageNumbers.has(pageNumber1Based)) {
        keptDescriptors.push({
          ...desc,
          rotation: addRotations(desc.rotation, config.rotation),
        });
      }
    });

    if (keptDescriptors.length === 0) {
      throw new PipelineUserError(
        config.filterMode === 'exclude'
          ? `全 ${totalInputPages} ページすべてが除外対象になっているため出力できません。除外指定を見直してください。`
          : `指定されたページ番号（${config.pageNumbers}）が全 ${totalInputPages} ページの範囲外のため、抽出できるページがありません。`
      );
    }

    context.resolvedPages = keptDescriptors;
    context.pdfDoc = await buildPdfDocumentFromDescriptors(context, keptDescriptors);

    const modeLabel = config.filterMode === 'exclude' ? '除外モード' : '抽出モード';
    context.meta.logs.push(
      `結合＆ページ整理完了（${modeLabel}）：全${totalInputPages}ページ → 出力${keptDescriptors.length}ページ（一括回転${config.rotation}°）`
    );
  },
};