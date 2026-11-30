import React, { useEffect } from 'react';
import {
  AlertTriangle,
  Database,
  ExternalLink,
  Info,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';

export const CONTACT_FORM_URL = 'https://forms.gle/S4cr2mt2ZVBhASXPA';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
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
      aria-labelledby="privacy-modal-title"
    >
      <div
        className="w-full max-w-xl max-h-[85vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <h2 id="privacy-modal-title" className="text-sm sm:text-base font-bold text-slate-900">
              Zero Send PDF｜プライバシーポリシー・免責事項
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

        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <section className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1.5">
            <h3 className="font-bold text-emerald-950 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              1. ファイル処理とプライバシー
            </h3>
            <p className="text-emerald-900 text-xs sm:text-sm">
              投入されたPDF・画像ファイルはすべて利用者のブラウザメモリ内（ローカル環境）でのみ処理され、外部サーバーへのアップロード・保存・送信は一切行われません。ページの読み込み完了後は、Wi-Fiを切った機内モード・オフライン環境でもそのまま動作します。
            </p>
          </section>

          <section className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-blue-600 shrink-0" />
              2. ローカル設定保存（localStorage）
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm">
              パイプラインの設定状態や保存したマイプリセットを次回アクセス時にも維持するため、お使いのブラウザ内の{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-800 font-mono text-xs">
                localStorage
              </code>{' '}
              を使用します。ファイルデータ自体が保存されることはありません。
            </p>
          </section>

          <section className="rounded-xl bg-amber-50/60 border border-amber-200 p-4 space-y-1.5">
            <h3 className="font-bold text-amber-950 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              3. 免責事項
            </h3>
            <p className="text-amber-900 text-xs sm:text-sm">
              本ツールの利用により生じた損害（変換・圧縮結果のレイアウト崩れ、文字化け、データ消失等）について開発者は一切の責任を負いかねます。取引先や公的機関等への提出前に、必ずプレビューおよび保存後の出力PDFの内容をご自身でご確認ください。
            </p>
          </section>

          <section className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-slate-500 shrink-0" />
              4. 広告・アフィリエイト表記
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm">
              本サイトの一部（処理完了後の関連ツール紹介枠等）には、アフィリエイトプログラム（PR）を利用した紹介リンクが含まれる場合があります。
            </p>
          </section>

          <section className="rounded-xl bg-blue-50/70 border border-blue-200 p-4 space-y-2.5">
            <h3 className="font-bold text-blue-950 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-blue-600 shrink-0" />
              5. お問い合わせ・ご要望窓口
            </h3>
            <p className="text-blue-900 text-xs sm:text-sm">
              不具合のご報告・ご要望はこちらのお問い合わせフォーム（対象アプリで「Zero Send PDF」を選択）よりお送りください。
            </p>
            <div>
              <a
                href={CONTACT_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-blue-700 bg-white hover:bg-blue-100/70 border border-blue-300 shadow-sm transition-colors"
              >
                <span>お問い合わせフォームを開く</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </section>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 transition-colors"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};