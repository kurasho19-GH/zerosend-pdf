import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Combine,
  FileSignature,
  Gauge,
  RotateCcw,
  Stamp,
} from 'lucide-react';
import {
  generateOutputFileName,
  stripExtension,
  type InputFileItem,
  type MergeBlockConfig,
  type NamedPipelinePreset,
  type OptimizeBlockConfig,
  type PipelineBlockItem,
  type PipelineResult,
  type RenameBlockConfig,
  type WatermarkBlockConfig,
} from '../engine';
import { PresetBar } from './PresetBar';
import {
  MergeBlockBody,
  OptimizeBlockBody,
  RenameBlockBody,
  WatermarkBlockBody,
} from './BlockForms';

interface PipelineBlocksSectionProps {
  blocks: PipelineBlockItem[];
  inputFiles: InputFileItem[];
  lastResult: PipelineResult | null;
  presets: NamedPipelinePreset[];
  activePresetId: string | null;
  onSavePreset: (name: string) => void;
  onApplyPreset: (preset: NamedPipelinePreset) => void;
  onDeletePreset: (id: string) => void;
  onToggleBlock: (id: string) => void;
  onMoveBlock: (index: number, direction: 'up' | 'down') => void;
  onUpdateMergeConfig: (id: string, patch: Partial<MergeBlockConfig>) => void;
  onUpdateOptimizeConfig: (id: string, patch: Partial<OptimizeBlockConfig>) => void;
  onUpdateWatermarkConfig: (id: string, patch: Partial<WatermarkBlockConfig>) => void;
  onUpdateRenameConfig: (id: string, patch: Partial<RenameBlockConfig>) => void;
  onResetBlocks: () => void;
}

function getBlockTitle(type: PipelineBlockItem['type']): string {
  switch (type) {
    case 'merge':
      return 'PDF結合・ページ整理';
    case 'optimize':
      return '軽量化・最適化';
    case 'watermark':
      return '文字透かし挿入';
    case 'rename':
      return 'ルール一括リネーム';
  }
}

function getBlockSummary(block: PipelineBlockItem, fallbackBase: string): string {
  if (!block.enabled) return 'スキップ（オフ）';

  switch (block.type) {
    case 'merge': {
      const parts: string[] = [];
      if (block.config.pageNumbers.trim()) {
        parts.push(
          block.config.filterMode === 'exclude'
            ? `除外: ${block.config.pageNumbers.trim()}`
            : `抽出: ${block.config.pageNumbers.trim()}`
        );
      } else {
        parts.push('全ページ出力');
      }
      parts.push(block.config.rotation === 0 ? '回転なし' : `一括回転 +${block.config.rotation}°`);
      return parts.join(' / ');
    }
    case 'optimize': {
      const parts: string[] = [];
      if (block.config.strongCompress) {
        parts.push(`強圧縮 ${block.config.strongCompressDpi}dpi`);
      } else {
        if (block.config.clearMetadata) parts.push('メタデータ削除');
        if (block.config.useObjectStreams) parts.push('構造圧縮');
      }
      if (block.config.compressImages) {
        parts.push(`画像圧縮 ${Math.round(block.config.jpegQuality * 100)}%`);
      }
      return parts.length > 0 ? parts.join(' / ') : '最適化オプション未選択';
    }
    case 'watermark': {
      const text = block.config.text.trim() || '（文字未入力）';
      const place = block.config.placement === 'center-diagonal' ? '中央斜め' : '右上';
      return `「${text}」・${place}・濃さ ${Math.round(block.config.opacity * 100)}%`;
    }
    case 'rename': {
      return generateOutputFileName(block.config, fallbackBase, new Date());
    }
  }
}

export const PipelineBlocksSection: React.FC<PipelineBlocksSectionProps> = ({
  blocks,
  inputFiles,
  lastResult,
  presets,
  activePresetId,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onToggleBlock,
  onMoveBlock,
  onUpdateMergeConfig,
  onUpdateOptimizeConfig,
  onUpdateWatermarkConfig,
  onUpdateRenameConfig,
  onResetBlocks,
}) => {
  // 初期状態はすべて折りたたんで1行サマリーで俯瞰できるようにする
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleBlockWithExpand = (block: PipelineBlockItem) => {
    const willEnable = !block.enabled;
    onToggleBlock(block.id);
    // オフ→オンに切り替えたときはそのまま設定しやすいよう展開する
    if (willEnable) {
      setExpandedIds((prev) => ({ ...prev, [block.id]: true }));
    }
  };

  const validFiles = inputFiles.filter((f) => !f.error);
  const totalInputPages = validFiles.reduce((acc, f) => acc + f.pageCount, 0);
  const imageCount = validFiles.filter((f) => f.kind === 'image').length;
  const fallbackBase = validFiles[0] ? stripExtension(validFiles[0].name) : '出力ファイル';

  return (
    <section aria-labelledby="section-pipeline-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="section-pipeline-title" className="text-base font-bold text-slate-900">
            2. パイプライン設定（処理の連結）
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            必要な処理だけオンにし、各行をクリックして詳細を調整できます（上から順に実行）
          </p>
        </div>

        <button
          type="button"
          onClick={onResetBlocks}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          初期設定に戻す
        </button>
      </div>

      <PresetBar
        presets={presets}
        activePresetId={activePresetId}
        onSavePreset={onSavePreset}
        onApplyPreset={onApplyPreset}
        onDeletePreset={onDeletePreset}
      />

      {/* 単一コンテナ内の区切りリスト（多重入れ子カード・装飾矢印を排除） */}
      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
        {blocks.map((block, index) => {
          const isLast = index === blocks.length - 1;
          const title = getBlockTitle(block.type);
          const summary = getBlockSummary(block, fallbackBase);
          const isExpanded = block.enabled && Boolean(expandedIds[block.id]);

          return (
            <div
              key={block.id}
              className={block.enabled ? 'bg-white' : 'bg-slate-50/70'}
            >
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                {/* 左側：クリックで開閉できるタイトル＋1行サマリー */}
                <button
                  type="button"
                  disabled={!block.enabled}
                  aria-expanded={isExpanded}
                  onClick={() => toggleExpand(block.id)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left group disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md py-0.5"
                >
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold tabular-nums shrink-0 ${
                      block.enabled
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {index + 1}
                  </span>

                  <span
                    className={`shrink-0 ${block.enabled ? 'text-slate-700' : 'text-slate-500'}`}
                    aria-hidden="true"
                  >
                    {block.type === 'merge' && <Combine className="w-4 h-4" />}
                    {block.type === 'optimize' && <Gauge className="w-4 h-4" />}
                    {block.type === 'watermark' && <Stamp className="w-4 h-4" />}
                    {block.type === 'rename' && <FileSignature className="w-4 h-4" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3
                        className={`text-sm font-bold truncate ${
                          block.enabled ? 'text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {title}
                      </h3>
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        block.enabled ? 'text-slate-600' : 'text-slate-500'
                      }`}
                    >
                      {summary}
                    </p>
                  </div>

                  {block.enabled && (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-blue-700 shrink-0 transition-colors"
                      aria-hidden="true"
                    >
                      <span className="hidden sm:inline">{isExpanded ? '閉じる' : '設定'}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 motion-reduce:transition-none ${
                          isExpanded ? 'rotate-180 text-blue-700' : ''
                        }`}
                      />
                    </span>
                  )}
                </button>

                {/* 右側：順序入替 ＋ ON/OFFスイッチ */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onMoveBlock(index, 'up')}
                      disabled={index === 0}
                      title="実行順を1つ上へ"
                      aria-label={`「${title}」を1つ上へ移動`}
                      className="p-2 sm:p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <div className="w-px h-4 bg-slate-200" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => onMoveBlock(index, 'down')}
                      disabled={isLast}
                      title="実行順を1つ下へ"
                      aria-label={`「${title}」を1つ下へ移動`}
                      className="p-2 sm:p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={block.enabled}
                    aria-label={`「${title}」を有効にする`}
                    onClick={() => handleToggleBlockWithExpand(block)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                      block.enabled ? 'bg-blue-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-150 motion-reduce:transition-none ${
                        block.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 展開された設定フォーム（入れ子カードではなくフラットな背景差で分離） */}
              {isExpanded && (
                <div className="border-t border-slate-200 bg-slate-50/50">
                  {block.type === 'merge' && (
                    <MergeBlockBody
                      config={block.config}
                      inputFiles={inputFiles}
                      totalInputPages={totalInputPages}
                      onChange={(patch) => onUpdateMergeConfig(block.id, patch)}
                    />
                  )}

                  {block.type === 'optimize' && (
                    <OptimizeBlockBody
                      config={block.config}
                      imageCount={imageCount}
                      lastResult={lastResult}
                      onChange={(patch) => onUpdateOptimizeConfig(block.id, patch)}
                    />
                  )}

                  {block.type === 'watermark' && (
                    <WatermarkBlockBody
                      config={block.config}
                      onChange={(patch) => onUpdateWatermarkConfig(block.id, patch)}
                    />
                  )}

                  {block.type === 'rename' && (
                    <RenameBlockBody
                      config={block.config}
                      fallbackBaseName={fallbackBase}
                      onChange={(patch) => onUpdateRenameConfig(block.id, patch)}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};