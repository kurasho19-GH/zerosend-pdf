import {
  type OptimizeBlockConfig,
  type PipelineBlock,
  type PipelineContext,
} from './types';
import { rasterizeAndCompressPdf } from './pdfjsService';
import {
  buildDefaultPageDescriptors,
  buildPdfDocumentFromDescriptors,
  clearPdfMetadata,
  compressImageViaCanvas,
} from './utils';

/**
 * ブロックB：軽量化・最適化
 * - 通常最適化（不要メタデータ削除・オブジェクトストリーム圧縮・追加画像のCanvas圧縮）
 * - スキャン書類向け・強圧縮モード（pdfjs-distで各PDFページをCanvas画像化＆JPEG再圧縮）
 */
export const optimizeBlock: PipelineBlock<OptimizeBlockConfig> = {
  type: 'optimize',
  stepLabel: 'ブロックB：軽量化・最適化中...',

  async execute(
    context: PipelineContext,
    config: OptimizeBlockConfig,
    onSubProgress?: (detail: string) => void
  ): Promise<void> {
    const imageFiles = context.inputFiles.filter((f) => f.kind === 'image' && !f.error);

    // 1. 入力画像のリサイズ＆JPEG品質圧縮
    if (config.compressImages && imageFiles.length > 0) {
      for (let i = 0; i < imageFiles.length; i++) {
        const imgFile = imageFiles[i];
        onSubProgress?.(
          `ブロックB：追加画像を圧縮中 (${i + 1}/${imageFiles.length}: ${imgFile.name})...`
        );
        const compressed = await compressImageViaCanvas(
          imgFile.bytes,
          imgFile.mimeType,
          config.maxImageWidth,
          config.jpegQuality
        );
        context.workingImageBuffers.set(imgFile.id, compressed);
      }

      if (context.pdfDoc && context.resolvedPages) {
        context.pdfDoc = await buildPdfDocumentFromDescriptors(context, context.resolvedPages);
      }
    }

    // 2. スキャン書類向け・強圧縮モード
    if (config.strongCompress) {
      if (context.pdfDoc) {
        context.pdfDoc = await rasterizeAndCompressPdf(
          context.pdfDoc,
          config.strongCompressDpi,
          config.jpegQuality,
          (cur, total) => {
            onSubProgress?.(
              `ブロックB：強圧縮レンダリング中 (${cur}/${total} ページ・${config.strongCompressDpi}dpi)...`
            );
          }
        );
        context.pendingStrongCompress = null;
      } else {
        // ブロックBがブロックAより前に配置されている場合は、結合完了後に強圧縮を実行するよう予約する
        context.pendingStrongCompress = {
          dpi: config.strongCompressDpi,
          jpegQuality: config.jpegQuality,
        };
      }
    }

    // 3. オブジェクトストリーム圧縮設定
    context.saveOptions.useObjectStreams = config.useObjectStreams;

    // 4. メタデータ削除予約＆適用
    if (config.clearMetadata) {
      context.clearMetadataRequested = true;
      if (context.pdfDoc) {
        clearPdfMetadata(context.pdfDoc);
      }
    }

    if (!context.resolvedPages) {
      context.resolvedPages = buildDefaultPageDescriptors(context.inputFiles);
    }

    const appliedItems: string[] = [];
    if (config.strongCompress) {
      appliedItems.push(
        `強圧縮モード(${config.strongCompressDpi}dpi・品質${Math.round(config.jpegQuality * 100)}%)`
      );
    }
    if (config.clearMetadata) appliedItems.push('メタデータ削除');
    if (config.useObjectStreams) appliedItems.push('オブジェクトストリーム圧縮');
    if (config.compressImages && imageFiles.length > 0) {
      appliedItems.push(
        `画像圧縮(${imageFiles.length}枚・最大幅${config.maxImageWidth}px・品質${Math.round(config.jpegQuality * 100)}%)`
      );
    }
    context.meta.logs.push(
      `軽量化・最適化を適用：${appliedItems.length > 0 ? appliedItems.join(' / ') : '変更なし'}`
    );
  },
};