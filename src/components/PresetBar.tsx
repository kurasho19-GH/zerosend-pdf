import React, { useState } from 'react';
import { BookmarkPlus, Check, Lock, Sparkles, X } from 'lucide-react';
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
  const isFull = presets.length >= MAX_FREE_PRESETS;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull) return;
    const defaultName = `プリセット${presets.length + 1}`;
    onSavePreset(presetName.trim() || defaultName);
    setPresetName('');
  };

  return (
    <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookmarkPlus className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-bold text-slate-800">
            マイプリセット保存・1クリック呼び出し（無料版：{presets.length} / {MAX_FREE_PRESETS} 枠）
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-full">
          <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" />
          無制限プリセット・電子印鑑・フォルダ自動監視はデスクトップPro版（開発中）で対応予定
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => {
          const isActive = activePresetId === preset.id;
          return (
            <div
              key={preset.id}
              className={`inline-flex items-center rounded-lg border text-xs font-semibold overflow-hidden transition-all ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'
              }`}
            >
              <button
                type="button"
                onClick={() => onApplyPreset(preset)}
                className="px-3 py-1.5 inline-flex items-center gap-1.5"
                title={`「${preset.name}」の設定を復元`}
              >
                {isActive && <Check className="w-3.5 h-3.5" />}
                <span>{preset.name}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeletePreset(preset.id)}
                aria-label={`プリセット「${preset.name}」を削除`}
                title="このプリセットを削除"
                className={`px-2 py-1.5 border-l transition-colors ${
                  isActive
                    ? 'border-blue-500 text-blue-100 hover:bg-blue-700 hover:text-white'
                    : 'border-slate-200 text-slate-400 hover:bg-red-50 hover:text-red-600'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}

        {!isFull ? (
          <form onSubmit={handleSave} className="inline-flex items-center gap-1.5">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="例: 月末請求書送付用"
              maxLength={24}
              className="w-44 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white transition-colors"
            >
              ＋ 現在の設定を保存
            </button>
          </form>
        ) : (
          <button
            type="button"
            disabled
            title="無料Web版は3枠まで保存可能です"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
          >
            <Lock className="w-3.5 h-3.5" />
            4枠目を追加（Pro版で無制限開放）
          </button>
        )}
      </div>
    </div>
  );
};