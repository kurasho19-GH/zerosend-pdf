import React, { useId, useState } from 'react';
import { Bookmark, Check, Plus, X } from 'lucide-react';
import { MAX_FREE_PRESETS, type NamedPipelinePreset } from '../engine';

interface PresetBarProps {
  presets: NamedPipelinePreset[];
  activePresetId: string | null;
  onSavePreset: (name: string) => void;
  onApplyPreset: (preset: NamedPipelinePreset) => void;
  onDeletePreset: (id: string) => void;
}

export const PresetBar: React.FC<PresetBarProps> = ({
  presets,
  activePresetId,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
}) => {
  const [presetName, setPresetName] = useState('');
  const presetInputId = useId();
  const isFull = presets.length >= MAX_FREE_PRESETS;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull) return;
    const defaultName = `プリセット${presets.length + 1}`;
    onSavePreset(presetName.trim() || defaultName);
    setPresetName('');
  };

  return (
    <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Bookmark className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>マイプリセット</span>
          <span className="text-slate-500 font-normal tabular-nums">
            （{presets.length} / {MAX_FREE_PRESETS}）
          </span>
        </div>
        {isFull && (
          <span className="text-xs text-slate-500">
            上限に達しています（不要なプリセットを削除すると追加できます）
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <div
              key={preset.id}
              className={`inline-flex items-center rounded-lg border text-xs font-semibold overflow-hidden transition-colors ${
                isActive
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onApplyPreset(preset)}
                className="px-3 py-1.5 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400"
                title={`「${preset.name}」の設定を復元`}
              >
                {isActive && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{preset.name}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePreset(preset.id)}
                aria-label={`プリセット「${preset.name}」を削除`}
                title="このプリセットを削除"
                className={`px-2 py-1.5 border-l transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 ${
                  isActive
                    ? 'border-blue-600 text-blue-100 hover:bg-blue-800 hover:text-white'
                    : 'border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700'
                }`}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}

        {!isFull && (
          <form onSubmit={handleSave} className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            <label htmlFor={presetInputId} className="sr-only">
              保存するプリセット名
            </label>
            <input
              id={presetInputId}
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="例: 月末請求書送付用"
              maxLength={24}
              className="flex-1 sm:flex-none sm:w-44 min-w-[140px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              現在の設定を保存
            </button>
          </form>
        )}
      </div>
    </div>
  );
};