import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Combine,
  FileSignature,
  Gauge,
  RotateCcw,
  Stamp,
} from 'lucide-react';
import {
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
  const validFiles = inputFiles.filter((f) => !f.error);
  const totalInputPages = validFiles.reduce((acc, f) => acc + f.pageCount, 0);
  const imageCount = validFiles.filter((f) => f.kind === 'image').length;
  const fallbackBase = validFiles[0] ? stripExtension(validFiles[0].name) : '請求書まとめ';

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold shadow-sm">
            2
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-800">
              パイプライン・ブロック（処理の連結と設定）
            </h2>
            <p className="text-xs text-slate-500">
              各処理のON/OFF切替・実行順の入れ替え・マイプリセットへの保存が可能です
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetBlocks}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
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

      <div className="p-6">
        {blocks.map((block, index) => {
          const isLast = index === blocks.length - 1;

          return (
            <React.Fragment key={block.id}>
              <div
                className={`rounded-xl border transition-all ${
                  block.enabled
                    ? 'bg-white border-blue-200 shadow-sm ring-1 ring-blue-50'
                    : 'bg-slate-50/80 border-slate-200 opacity-75'
                }`}
              >
                <div className="px-4 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        block.enabled
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      順序 {index + 1}
                    </span>

                    {block.type === 'merge' && (
                      <div className="flex items-center gap-2">
                        <Combine className={`w-4 h-4 ${block.enabled ? 'text-blue-600' : 'text-slate-400'}`} />
                        <h3 className="text-sm font-bold text-slate-800">ブロックA：PDF結合＆ページ整理</h3>
                      </div>
                    )}

                    {block.type === 'optimize' && (
                      <div className="flex items-center gap-2">
                        <Gauge className={`w-4 h-4 ${block.enabled ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <h3 className="text-sm font-bold text-slate-800">ブロックB：軽量化・最適化</h3>
                      </div>
                    )}

                    {block.type === 'watermark' && (
                      <div className="flex items-center gap-2">
                        <Stamp className={`w-4 h-4 ${block.enabled ? 'text-rose-600' : 'text-slate-400'}`} />
                        <h3 className="text-sm font-bold text-slate-800">ブロックD：文字透かし挿入</h3>
                      </div>
                    )}

                    {block.type === 'rename' && (
                      <div className="flex items-center gap-2">
                        <FileSignature className={`w-4 h-4 ${block.enabled ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <h3 className="text-sm font-bold text-slate-800">ブロックC：ルール一括リネーム</h3>
                      </div>
                    )}

                    {!block.enabled && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                        スキップ（OFF）
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onMoveBlock(index, 'up')}
                        disabled={index === 0}
                        title="実行順を1つ上へ"
                        aria-label="ブロックを1つ上へ移動"
                        className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 transition-colors"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <div className="w-px h-4 bg-slate-200" />
                      <button
                        type="button"
                        onClick={() => onMoveBlock(index, 'down')}
                        disabled={isLast}
                        title="実行順を1つ下へ"
                        aria-label="ブロックを1つ下へ移動"
                        className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 transition-colors"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={block.enabled}
                      onClick={() => onToggleBlock(block.id)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 ${
                        block.enabled ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                    >
                      <span className="sr-only">ブロックの有効・無効を切り替え</span>
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                          block.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {block.enabled && block.type === 'merge' && (
                  <MergeBlockBody
                    config={block.config}
                    inputFiles={inputFiles}
                    totalInputPages={totalInputPages}
                    onChange={(patch) => onUpdateMergeConfig(block.id, patch)}
                  />
                )}

                {block.enabled && block.type === 'optimize' && (
                  <OptimizeBlockBody
                    config={block.config}
                    imageCount={imageCount}
                    lastResult={lastResult}
                    onChange={(patch) => onUpdateOptimizeConfig(block.id, patch)}
                  />
                )}

                {block.enabled && block.type === 'watermark' && (
                  <WatermarkBlockBody
                    config={block.config}
                    onChange={(patch) => onUpdateWatermarkConfig(block.id, patch)}
                  />
                )}

                {block.enabled && block.type === 'rename' && (
                  <RenameBlockBody
                    config={block.config}
                    fallbackBaseName={fallbackBase}
                    onChange={(patch) => onUpdateRenameConfig(block.id, patch)}
                  />
                )}
              </div>

              {!isLast && (
                <div className="flex flex-col items-center py-1.5" aria-hidden="true">
                  <div className="w-0.5 h-3 bg-blue-200" />
                  <div className="w-6 h-6 rounded-full bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shadow-sm">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-0.5 h-3 bg-blue-200" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </section>
  );
};