import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck,
  HardDriveDownload,
  Play,
} from 'lucide-react';
import {
  formatBytes,
  type PipelineProgress,
  type PipelineResult,
} from '../engine';
import { AffiliateCard } from './AffiliateCard';

interface ExecutionSectionProps {
  canExecute: boolean;
  isRunning: boolean;
  progress: PipelineProgress | null;
  result: PipelineResult | null;
  previewBlobUrl: string | null;
  errorMessage: string | null;
  enabledBlockCount: number;
  fileCount: number;
  onRunPipeline: () => Promise<void>;
  onDownloadPdf: () => void;
}

export const ExecutionSection: React.FC<ExecutionSectionProps> = ({
  canExecute,
  isRunning,
  progress,
  result,
  previewBlobUrl,
  errorMessage,
  enabledBlockCount,
  fileCount,
  onRunPipeline,
  onDownloadPdf,
}) => {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex items-center gap-3">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold shadow-sm">
          3
        </span>
        <div>
          <h2 className="text-base font-bold text-slate-800">
            一括実行 ＆ 仕上がり確認・ローカル保存
          </h2>
          <p className="text-xs text-slate-500">
            有効なブロックを順番に実行し、ブラウザ内で仕上がりPDFを確認してから保存できます
          </p>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={onRunPipeline}
            disabled={!canExecute || isRunning}
            className="w-full sm:w-auto min-w-[260px] sm:min-w-[300px] inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-4 rounded-xl text-sm sm:text-base font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-md shadow-blue-600/20 transition-all disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none disabled:cursor-not-allowed"
          >
            {isRunning ? (
              <>
                <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                パイプライン処理を実行中...
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                パイプラインを実行（プレビュー生成）
              </>
            )}
          </button>

          <p className="text-xs text-slate-500 text-center">
            {fileCount === 0
              ? '※ ステップ1でPDFまたは画像ファイルを追加してください'
              : `対象ファイル ${fileCount} 件 / 有効ブロック ${enabledBlockCount} 個を連続実行します（自動DLせずプレビューを表示します）`}
          </p>
        </div>

        {isRunning && progress && (
          <div className="rounded-xl bg-blue-50/80 border border-blue-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
              <span>{progress.stepLabel}</span>
              <span className="font-mono">{progress.percentage}%</span>
            </div>
            <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-200"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        )}

        {errorMessage && !isRunning && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-red-900">処理を完了できませんでした</p>
              <p className="text-xs text-red-700 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        {result && !isRunning && (
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-emerald-200/70">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-emerald-950">
                      仕上がりPDFの生成が完了しました！下のプレビューをご確認のうえ保存してください
                    </h3>
                    <p className="text-xs text-emerald-800 font-mono break-all mt-1">
                      出力予定ファイル名：{result.outputFileName}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onDownloadPdf}
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all"
                >
                  <Download className="w-4 h-4" />
                  ⬇️ このPDFを保存する
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg bg-white border border-emerald-100 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <HardDriveDownload className="w-3.5 h-3.5 text-emerald-600" />
                    ファイルサイズ変化
                  </div>
                  <p className="text-sm font-bold text-slate-800 mt-1">
                    {formatBytes(result.originalTotalBytes)} → {formatBytes(result.outputBytes)}
                  </p>
                  <p
                    className={`text-xs font-semibold mt-0.5 ${
                      result.reductionPercent >= 0 ? 'text-emerald-600' : 'text-slate-600'
                    }`}
                  >
                    {result.reductionPercent >= 0
                      ? `削減率 ${result.reductionPercent.toFixed(1)}% 軽量化`
                      : `+${Math.abs(result.reductionPercent).toFixed(1)}%（透かし・構造分）`}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-emerald-100 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <FileCheck className="w-3.5 h-3.5 text-blue-600" />
                    最終ページ数
                  </div>
                  <p className="text-lg font-bold text-slate-800 mt-1">
                    全 {result.finalPageCount} ページ
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-emerald-100 p-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    処理時間
                  </div>
                  <p className="text-lg font-bold text-slate-800 mt-1">
                    {result.durationMs < 1000
                      ? `${result.durationMs} ミリ秒`
                      : `${(result.durationMs / 1000).toFixed(2)} 秒`}
                  </p>
                </div>
              </div>

              {previewBlobUrl && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-blue-600 shrink-0" />
                      仕上がりインラインプレビュー（ページ順・回転・透かしをその場で確認）
                    </span>
                    <a
                      href={previewBlobUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      別タブで大きく開く ↗
                    </a>
                  </div>
                  <iframe
                    src={previewBlobUrl}
                    title="Zero Send PDF 仕上がりプレビュー"
                    className="w-full h-[380px] sm:h-[500px] rounded-xl border border-slate-300 bg-slate-100 shadow-inner"
                  />
                </div>
              )}

              {result.logs.length > 0 && (
                <div className="text-xs text-slate-600 bg-white/80 rounded-lg border border-emerald-100 px-3.5 py-2.5 space-y-1">
                  {result.logs.map((line, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span className="break-words min-w-0">{line}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* パイプライン実行完了後のプレビュー下部のみに1枠だけ表示する控えめなPRカード */}
            <AffiliateCard />
          </div>
        )}
      </div>
    </section>
  );
};