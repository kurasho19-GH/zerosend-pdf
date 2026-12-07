import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Lock,
  Play,
  RefreshCw,
} from 'lucide-react';
import { IS_PRO_EDITION } from '../config/edition';
import {
  formatBytes,
  type BatchOutputMode,
  type BatchPipelineResult,
  type PipelineProgress,
  type PipelineResult,
} from '../engine';
import { AffiliateCard } from './AffiliateCard';

interface ExecutionSectionProps {
  outputMode: BatchOutputMode;
  canExecute: boolean;
  hasErrorFiles: boolean;
  isRunning: boolean;
  isResultStale: boolean;
  progress: PipelineProgress | null;
  result: PipelineResult | null;
  batchResult: BatchPipelineResult | null;
  previewBlobUrl: string | null;
  errorMessage: string | null;
  enabledBlockCount: number;
  fileCount: number;
  onChangeOutputMode: (mode: BatchOutputMode) => void;
  onRunPipeline: () => Promise<void>;
  onDownloadPdf: () => void;
  onDownloadZip: () => void;
  onOpenProModal?: (featureName: string) => void;
}

export const ExecutionSection: React.FC<ExecutionSectionProps> = ({
  outputMode,
  canExecute,
  hasErrorFiles,
  isRunning,
  isResultStale,
  progress,
  result,
  batchResult,
  previewBlobUrl,
  errorMessage,
  enabledBlockCount,
  fileCount,
  onChangeOutputMode,
  onRunPipeline,
  onDownloadPdf,
  onDownloadZip,
  onOpenProModal,
}) => {
  const [justDownloaded, setJustDownloaded] = useState(false);
  const downloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setJustDownloaded(false);
  }, [result, batchResult]);

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
    };
  }, []);

  const triggerDownloadFeedback = (fn: () => void) => {
    fn();
    setJustDownloaded(true);
    if (downloadTimerRef.current !== null) {
      window.clearTimeout(downloadTimerRef.current);
    }
    downloadTimerRef.current = window.setTimeout(() => {
      setJustDownloaded(false);
      downloadTimerRef.current = null;
    }, 2500);
  };

  const hasAnyResult = Boolean(result || batchResult);

  return (
    <div className="space-y-4">
      <section
        aria-labelledby="section-execution-title"
        className="bg-white rounded-xl border border-slate-200 overflow-hidden"
      >
        {/* 実行ヘッダー＆出力モード切替＆プライマリCTA */}
        <div className="p-5 space-y-3.5 border-b border-slate-200">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="section-execution-title" className="text-base font-bold text-slate-900">
              3. 実行 ＆ プレビュー・保存
            </h2>
            <span className="text-xs text-slate-600 tabular-nums">
              {fileCount} ファイル / {enabledBlockCount} 処理
            </span>
          </div>

          {/* 出力モード選択（結合PDF vs 個別一括ZIP） */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100" role="group" aria-label="出力モード">
            <button
              type="button"
              aria-pressed={outputMode === 'merge'}
              onClick={() => onChangeOutputMode('merge')}
              className={`px-2.5 py-2 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                outputMode === 'merge'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1つのPDFに結合
            </button>
            <button
              type="button"
              aria-pressed={IS_PRO_EDITION && outputMode === 'individual-zip'}
              onClick={() => {
                if (!IS_PRO_EDITION) {
                  onOpenProModal?.('複数PDFの個別一括処理＆ZIPまとめて保存');
                  return;
                }
                onChangeOutputMode('individual-zip');
              }}
              className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                IS_PRO_EDITION && outputMode === 'individual-zip'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {!IS_PRO_EDITION && <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />}
              <span>個別一括ZIP</span>
              {!IS_PRO_EDITION && (
                <span className="px-1 py-0.2 rounded bg-slate-200 text-slate-700 text-[11px] font-bold">
                  Pro
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onRunPipeline}
            disabled={!canExecute || isRunning}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 active:bg-blue-900 transition-colors disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {isRunning ? (
              <>
                <div
                  className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>パイプライン処理を実行中...</span>
              </>
            ) : isResultStale && hasAnyResult ? (
              <>
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>変更を反映して再実行</span>
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-blue-800/80 text-blue-100 text-xs font-mono font-normal">
                  Ctrl+Enter
                </kbd>
              </>
            ) : outputMode === 'individual-zip' && IS_PRO_EDITION ? (
              <>
                <Archive className="w-4 h-4" aria-hidden="true" />
                <span>個別一括処理を実行（ZIP生成）</span>
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-blue-800/80 text-blue-100 text-xs font-mono font-normal">
                  Ctrl+Enter
                </kbd>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>パイプラインを実行（プレビュー生成）</span>
                <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-blue-800/80 text-blue-100 text-xs font-mono font-normal">
                  Ctrl+Enter
                </kbd>
              </>
            )}
          </button>

          <p className="text-xs text-slate-600 leading-relaxed">
            {fileCount === 0
              ? '左の「1. 入力ファイル」でPDFまたは画像を追加すると実行できます。'
              : hasErrorFiles
              ? 'エラーファイルが含まれています。左の「エラーファイルを除外」を押してください。'
              : enabledBlockCount === 0
              ? '有効な処理ブロックが0個です。1つ以上オンにしてください。'
              : outputMode === 'individual-zip' && IS_PRO_EDITION
              ? '各ファイルを結合せず個別に処理し、1つのZIPファイルにまとめて出力します。'
              : '自動ダウンロードせず、ブラウザ内で仕上がりを確認してから保存できます。'}
          </p>

          {isRunning && progress && (
            <div className="pt-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                <span className="truncate pr-2">{progress.stepLabel}</span>
                <span className="font-mono tabular-nums shrink-0">{progress.percentage}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={progress.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={progress.stepLabel}
                className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"
              >
                <div
                  className="h-full bg-blue-700 rounded-full transition-all duration-200 motion-reduce:transition-none"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* エラー通知 */}
        {errorMessage && !isRunning && (
          <div role="alert" className="p-4 bg-red-50 border-b border-red-200 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 min-w-0">
              <p className="text-sm font-bold text-red-900">処理を完了できませんでした</p>
              <p className="text-xs text-red-800 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* 実行前プレースホルダー */}
        {!hasAnyResult && !isRunning && !errorMessage && (
          <div className="p-6 text-center space-y-2 bg-slate-50/50">
            <div className="w-10 h-10 mx-auto rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center">
              {outputMode === 'individual-zip' && IS_PRO_EDITION ? (
                <Archive className="w-5 h-5" aria-hidden="true" />
              ) : (
                <FileText className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <p className="text-xs font-semibold text-slate-700">
              {outputMode === 'individual-zip' && IS_PRO_EDITION
                ? 'ここに個別一括処理（ZIP）の結果一覧が表示されます'
                : 'ここに仕上がりPDFのプレビューが表示されます'}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {outputMode === 'individual-zip' && IS_PRO_EDITION
                ? '各ファイルの出力名・サイズを確認したうえで、まとめてZIP保存できます。'
                : 'ページ順・回転・透かし・容量削減率を確認したうえで、ローカルへ保存できます。'}
            </p>
          </div>
        )}

        {/* 個別一括ZIP処理の結果表示（Pro版） */}
        {batchResult && !isRunning && (
          <div aria-live="polite" className="divide-y divide-slate-200">
            {isResultStale && (
              <div
                role="status"
                className="px-4 py-3 bg-amber-50 flex items-start gap-2.5 text-xs text-amber-950"
              >
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold">ファイルまたは設定が変更されました</p>
                  <p className="text-amber-900">
                    下のZIPは変更前の結果です。最新を保存するには上の「変更を反映して再実行」を押してください。
                  </p>
                </div>
              </div>
            )}

            <div className={`p-4 space-y-3 ${isResultStale ? 'bg-slate-50/80' : 'bg-emerald-50/60'}`}>
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    isResultStale ? 'text-slate-500' : 'text-emerald-700'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h3
                    className={`text-sm font-bold ${
                      isResultStale ? 'text-slate-800' : 'text-emerald-950'
                    }`}
                  >
                    {batchResult.items.length} 件のPDFを個別処理しZIPを生成しました
                  </h3>
                  <p className="text-xs text-emerald-900 font-mono break-all mt-0.5">
                    {batchResult.zipFileName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerDownloadFeedback(onDownloadZip)}
                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                  isResultStale
                    ? 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 focus-visible:ring-blue-600'
                    : 'bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white focus-visible:ring-emerald-600'
                }`}
              >
                {justDownloaded ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    ZIP保存を開始しました
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    {isResultStale ? '変更前のZIPを保存する' : 'このZIPファイルを保存する'}
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200 bg-white text-left">
              <div className="p-3">
                <p className="text-xs text-slate-600">ZIPサイズ</p>
                <p className="text-xs font-bold text-slate-900 mt-1 tabular-nums">
                  {formatBytes(batchResult.zipBytes.length)}
                </p>
                <p
                  className={`text-xs font-semibold mt-0.5 tabular-nums ${
                    batchResult.reductionPercent >= 0 ? 'text-emerald-700' : 'text-slate-600'
                  }`}
                >
                  {batchResult.reductionPercent >= 0
                    ? `-${batchResult.reductionPercent.toFixed(1)}%`
                    : `+${Math.abs(batchResult.reductionPercent).toFixed(1)}%`}
                </p>
              </div>
              <div className="p-3">
                <p className="text-xs text-slate-600">処理件数</p>
                <p className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
                  {batchResult.items.length} 件
                </p>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  元 {formatBytes(batchResult.totalOriginalBytes)}
                </p>
              </div>
              <div className="p-3">
                <p className="text-xs text-slate-600">処理時間</p>
                <p className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
                  {batchResult.durationMs < 1000
                    ? `${batchResult.durationMs} ms`
                    : `${(batchResult.durationMs / 1000).toFixed(2)} 秒`}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">端末内処理</p>
              </div>
            </div>

            <div className="p-4 bg-white space-y-2">
              <p className="text-xs font-semibold text-slate-800">ZIP収録ファイル一覧</p>
              <ul className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto text-xs">
                {batchResult.items.map((item, idx) => (
                  <li key={`${item.outputFileName}_${idx}`} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono font-medium text-slate-900 truncate" title={item.outputFileName}>
                        {item.outputFileName}
                      </p>
                      <p className="text-slate-500 truncate">元: {item.sourceName}</p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums text-slate-600">
                      <p className="font-semibold text-slate-800">{formatBytes(item.outputBytes)}</p>
                      <p>{item.pageCount} ページ</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* 単一結合PDFの結果表示 */}
        {result && !batchResult && !isRunning && (
          <div aria-live="polite" className="divide-y divide-slate-200">
            {isResultStale && (
              <div
                role="status"
                className="px-4 py-3 bg-amber-50 flex items-start gap-2.5 text-xs text-amber-950"
              >
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold">ファイルまたは設定が変更されました</p>
                  <p className="text-amber-900">
                    下のプレビューは変更前の結果です。最新の状態を保存するには上の「変更を反映して再実行」を押してください。
                  </p>
                </div>
              </div>
            )}

            <div className={`p-4 space-y-3 ${isResultStale ? 'bg-slate-50/80' : 'bg-emerald-50/60'}`}>
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    isResultStale ? 'text-slate-500' : 'text-emerald-700'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h3
                    className={`text-sm font-bold ${
                      isResultStale ? 'text-slate-800' : 'text-emerald-950'
                    }`}
                  >
                    {isResultStale ? '前回の生成結果（更新前）' : '仕上がりPDFを生成しました'}
                  </h3>
                  <p
                    className={`text-xs font-mono break-all mt-0.5 ${
                      isResultStale ? 'text-slate-600' : 'text-emerald-900'
                    }`}
                  >
                    {result.outputFileName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerDownloadFeedback(onDownloadPdf)}
                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                  isResultStale
                    ? 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 focus-visible:ring-blue-600'
                    : 'bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white focus-visible:ring-emerald-600'
                }`}
              >
                {justDownloaded ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    保存を開始しました
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    {isResultStale ? '変更前のPDFを保存する' : 'このPDFを保存する'}
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200 bg-white text-left">
              <div className="p-3">
                <p className="text-xs text-slate-600">サイズ変化</p>
                <p className="text-xs font-bold text-slate-900 mt-1 tabular-nums">
                  {formatBytes(result.outputBytes)}
                </p>
                <p
                  className={`text-xs font-semibold mt-0.5 tabular-nums ${
                    result.reductionPercent >= 0 ? 'text-emerald-700' : 'text-slate-600'
                  }`}
                >
                  {result.reductionPercent >= 0
                    ? `-${result.reductionPercent.toFixed(1)}%`
                    : `+${Math.abs(result.reductionPercent).toFixed(1)}%`}
                </p>
              </div>

              <div className="p-3">
                <p className="text-xs text-slate-600">ページ数</p>
                <p className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
                  {result.finalPageCount} ページ
                </p>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  元 {formatBytes(result.originalTotalBytes)}
                </p>
              </div>

              <div className="p-3">
                <p className="text-xs text-slate-600">処理時間</p>
                <p className="text-sm font-bold text-slate-900 mt-1 tabular-nums">
                  {result.durationMs < 1000
                    ? `${result.durationMs} ms`
                    : `${(result.durationMs / 1000).toFixed(2)} 秒`}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">端末内処理</p>
              </div>
            </div>

            {previewBlobUrl && (
              <div className="p-4 space-y-2.5 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-800">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    仕上がりプレビュー
                  </span>
                  <a
                    href={previewBlobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-blue-700 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <span>別タブで開く</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                <p className="text-xs text-slate-600 sm:hidden">
                  ※ スマホでは上の「別タブで開く」から全ページを確実に確認できます。
                </p>
                <iframe
                  src={previewBlobUrl}
                  title="Zero Send PDF 仕上がりプレビュー"
                  className="w-full h-[360px] lg:h-[420px] rounded-lg border border-slate-200 bg-slate-100"
                />
              </div>
            )}

            {result.logs.length > 0 && (
              <div className="p-4 bg-slate-50/70 space-y-1 text-xs text-slate-700">
                <p className="font-semibold text-slate-800 mb-1">実行ログ</p>
                {result.logs.map((line, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <Check
                      className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="break-words min-w-0">{line}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {hasAnyResult && !isRunning && <AffiliateCard />}
    </div>
  );
};