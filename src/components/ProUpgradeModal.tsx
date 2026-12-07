import React, { useRef } from 'react';
import { Check, ExternalLink, Package, ShieldCheck, X } from 'lucide-react';
import { hasProStoreUrl, PRO_STORE_URL } from '../config/edition';
import { useModalFocusTrap } from './useModalFocusTrap';

interface ProUpgradeModalProps {
  isOpen: boolean;
  triggerFeature?: string;
  onClose: () => void;
}

const PRO_BENEFITS = [
  {
    title: '単一HTML・完全オフライン買い切りパッケージ',
    description:
      'ZIPを解凍してHTMLをダブルクリックするだけで起動。社内規定で外部サイトへアクセスできない環境や機内モードでも Windows / Mac 両対応で動作します。',
  },
  {
    title: 'マイプリセット無制限 ＋ JSONチーム共有',
    description:
      '業務ごとの処理パターンを無制限に保存でき、JSONファイルでバックアップやチーム内での設定配布が可能です。',
  },
  {
    title: '画像スタンプ（社印・角印・電子印鑑）の押印',
    description:
      '透過PNG/JPGの印影画像を読み込み、配置・サイズ・対象ページ（1ページ目のみ／全ページ等）を指定して一括押印できます。',
  },
  {
    title: '複数PDFの個別一括処理＆ZIPまとめて保存',
    description:
      '結合せずファイルごとに同じ処理（スタンプ・圧縮・リネーム）を適用し、1つのZIPファイルにまとめてダウンロードできます。',
  },
  {
    title: 'PR・外部リンクを排除した業務用クリーンUI',
    description:
      '画面内のPR表示や外部導線をすべて取り除き、日々の実務に集中できる静かな環境を提供します。',
  },
];

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  isOpen,
  triggerFeature,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useModalFocusTrap(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  const storeReady = hasProStoreUrl();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-upgrade-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[85vh] flex flex-col bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
            <h2 id="pro-upgrade-modal-title" className="text-sm sm:text-base font-bold text-slate-900">
              Zero Send PDF Pro（買い切りオフライン版）
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {triggerFeature && (
            <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-blue-950 font-medium">
              「{triggerFeature}」は Zero Send PDF Pro（ローカル買い切り版）でご利用いただけます。
            </div>
          )}

          <p className="text-xs sm:text-sm text-slate-600">
            無料Web版の基本機能はそのまま、月額課金なしの買い切りパッケージ（単一HTML＋使い方マニュアル）として手元に置いて使える業務用エディションです。
          </p>

          <ul className="space-y-3">
            {PRO_BENEFITS.map((item) => (
              <li key={item.title} className="flex items-start gap-2.5">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>インストール不要・OS警告なしの単一HTML形式（Windows / Mac 対応）</span>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            閉じる
          </button>

          {storeReady ? (
            <a
              href={PRO_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              <span>BOOTH 販売ページを見る</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold text-slate-500 bg-slate-200">
              BOOTH 販売ページ準備中
            </span>
          )}
        </div>
      </div>
    </div>
  );
};