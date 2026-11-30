import React, { useEffect } from 'react';
import {
  ArrowDown,
  Eye,
  HelpCircle,
  Lock,
  Sliders,
  UploadCloud,
  X,
} from 'lucide-react';

interface QuickGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickGuideModal: React.FC<QuickGuideModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div
        className="w-full max-w-lg max-h-[85vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600 shrink-0" />
            <h2 id="guide-modal-title" className="text-sm sm:text-base font-bold text-slate-900">
              Zero Send PDF かんたん3ステップ使い方ガイド
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-2">
          {/* Step 1 */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                  Step 1
                </span>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  PDFや画像をドラッグ＆ドロップ
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                複数のPDFや領収書画像（JPG/PNG）をまとめて投入できます。ドラッグでの順番変更や、横向き書類だけの「個別90°回転」も可能です。
              </p>
            </div>
          </div>

          <div className="flex justify-center text-slate-300" aria-hidden="true">
            <ArrowDown className="w-4 h-4" />
          </div>

          {/* Step 2 */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sliders className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                  Step 2
                </span>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  使いたい処理ブロックをONにして設定
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                「結合＆サムネイル整理」「軽量化・スキャン強圧縮」「文字透かし（社外秘・控え等）」「日付・ルールリネーム」を自由に組み合わせ、最大3枠までプリセット保存できます。
              </p>
            </div>
          </div>

          <div className="flex justify-center text-slate-300" aria-hidden="true">
            <ArrowDown className="w-4 h-4" />
          </div>

          {/* Step 3 */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Eye className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Step 3
                </span>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  実行ボタン1回でプレビュー確認 → ローカル保存
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                画面内のプレビューでページ順・回転・透かしを確認してから「このPDFを保存する」でダウンロードできます。
              </p>
            </div>
          </div>

          <div className="pt-2">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-900 font-medium">
              <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>すべての処理がお使いの端末内で完結し、外部サーバーへの送信はゼロです。</span>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            さっそく使ってみる
          </button>
        </div>
      </div>
    </div>
  );
};