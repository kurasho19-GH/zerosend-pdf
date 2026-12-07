import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, HelpCircle, Package, RotateCcw, ShieldCheck, X } from 'lucide-react';
import {
  addRotations,
  createDefaultBlocks,
  createNamedPreset,
  exportPresetsBundle,
  importPresetsBundle,
  inspectInputFile,
  loadBlocksFromLocalStorage,
  loadNamedPresetsFromLocalStorage,
  MAX_FREE_PRESETS,
  type BatchOutputMode,
  type BatchPipelineResult,
  type ImageStampBlockConfig,
  type MergeBlockConfig,
  type NamedPipelinePreset,
  type OptimizeBlockConfig,
  type PipelineBlockItem,
  type PipelineProgress,
  type PipelineResult,
  PipelineUserError,
  type RenameBlockConfig,
  runBatchIndividualPipeline,
  runPipeline,
  saveBlocksToLocalStorage,
  saveNamedPresetsToLocalStorage,
  type InputFileItem,
  type WatermarkBlockConfig,
} from './engine';
import { FileInputSection } from './components/FileInputSection';
import { PipelineBlocksSection } from './components/PipelineBlocksSection';
import { ExecutionSection } from './components/ExecutionSection';
import { CONTACT_FORM_URL, PrivacyModal } from './components/PrivacyModal';
import { QuickGuideModal } from './components/QuickGuideModal';
import { ProUpgradeModal } from './components/ProUpgradeModal';
import { APP_NAME, IS_PRO_EDITION } from './config/edition';
import { generateSampleFiles } from './sampleData';

interface ToastState {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

function triggerBinaryDownload(bytes: Uint8Array, fileName: string, mimeType: string): void {
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function triggerPdfDownload(pdfBytes: Uint8Array, fileName: string): void {
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const App: React.FC = () => {
  const [inputFiles, setInputFiles] = useState<InputFileItem[]>([]);
  const [isInspecting, setIsInspecting] = useState(false);

  const [blocks, setBlocks] = useState<PipelineBlockItem[]>(() => loadBlocksFromLocalStorage());
  const [presets, setPresets] = useState<NamedPipelinePreset[]>(() =>
    loadNamedPresetsFromLocalStorage()
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<PipelineProgress | null>(null);
  const [outputMode, setOutputMode] = useState<BatchOutputMode>('merge');
  const [lastResult, setLastResult] = useState<PipelineResult | null>(null);
  const [batchResult, setBatchResult] = useState<BatchPipelineResult | null>(null);
  const [isResultStale, setIsResultStale] = useState(false);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [proModalFeature, setProModalFeature] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const markResultStaleIfPresent = () => {
    setLastResult((curr) => {
      if (curr) setIsResultStale(true);
      return curr;
    });
    setBatchResult((curr) => {
      if (curr) setIsResultStale(true);
      return curr;
    });
  };

  const showToast = (message: string, undo?: { label: string; action: () => void }) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({
      id,
      message,
      undoLabel: undo?.label,
      onUndo: undo?.action,
    });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
      toastTimerRef.current = null;
    }, 6000);
  };

  const dismissToast = () => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (IS_PRO_EDITION) {
      document.title = 'Zero Send PDF Pro｜完全オフライン・ローカルPDF一括処理ツール';
    }
  }, []);

  useEffect(() => {
    saveBlocksToLocalStorage(blocks);
  }, [blocks]);

  useEffect(() => {
    saveNamedPresetsToLocalStorage(presets);
  }, [presets]);

  useEffect(() => {
    if (!lastResult) {
      setPreviewBlobUrl(null);
      return;
    }
    const blob = new Blob([lastResult.pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    setPreviewBlobUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [lastResult]);

  const handleAddFiles = async (rawFiles: File[]) => {
    setIsInspecting(true);
    setErrorMessage(null);
    try {
      const inspected = await Promise.all(rawFiles.map((file) => inspectInputFile(file)));
      setInputFiles((prev) => [...prev, ...inspected]);
      markResultStaleIfPresent();
    } finally {
      setIsInspecting(false);
    }
  };

  const handleLoadSample = async () => {
    setIsInspecting(true);
    setErrorMessage(null);
    try {
      const samples = await generateSampleFiles();
      const inspected = await Promise.all(samples.map((f) => inspectInputFile(f)));
      setInputFiles(inspected);
      markResultStaleIfPresent();
      showToast('日本語サンプル書類（2件）を読み込みました');
    } finally {
      setIsInspecting(false);
    }
  };

  const handleRotateFile = (id: string) => {
    setInputFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, rotation: addRotations(f.rotation, 90) } : f))
    );
    markResultStaleIfPresent();
  };

  const handleMoveFile = (index: number, direction: 'up' | 'down') => {
    setInputFiles((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    markResultStaleIfPresent();
  };

  const handleReorderFile = (fromIndex: number, toIndex: number) => {
    setInputFiles((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
    markResultStaleIfPresent();
  };

  const handleRemoveFile = (id: string) => {
    setInputFiles((prev) => prev.filter((f) => f.id !== id));
    setErrorMessage(null);
    markResultStaleIfPresent();
  };

  const handleClearAll = () => {
    if (inputFiles.length === 0) return;
    const prevFiles = inputFiles;
    const prevResult = lastResult;
    const prevBatchResult = batchResult;
    const prevStale = isResultStale;
    setInputFiles([]);
    setLastResult(null);
    setBatchResult(null);
    setIsResultStale(false);
    setErrorMessage(null);
    showToast(`${prevFiles.length} 件のファイルをクリアしました`, {
      label: '元に戻す',
      action: () => {
        setInputFiles(prevFiles);
        setLastResult(prevResult);
        setBatchResult(prevBatchResult);
        setIsResultStale(prevStale);
        dismissToast();
      },
    });
  };

  const handleRemoveErrorFiles = () => {
    setInputFiles((prev) => prev.filter((f) => !f.error));
    setErrorMessage(null);
    markResultStaleIfPresent();
  };

  const handleSavePreset = (name: string) => {
    if (!IS_PRO_EDITION && presets.length >= MAX_FREE_PRESETS) {
      setProModalFeature('プリセット無制限保存・JSON共有');
      return;
    }
    const newPreset = createNamedPreset(name, blocks);
    setPresets((prev) => [...prev, newPreset]);
    setActivePresetId(newPreset.id);
    showToast(`プリセット「${newPreset.name}」を保存しました`);
  };

  const handleApplyPreset = (preset: NamedPipelinePreset) => {
    const cloned = JSON.parse(JSON.stringify(preset.blocks)) as PipelineBlockItem[];
    setBlocks(cloned);
    setActivePresetId(preset.id);
    markResultStaleIfPresent();
    showToast(`プリセット「${preset.name}」を適用しました`);
  };

  const handleDeletePreset = (id: string) => {
    const target = presets.find((p) => p.id === id);
    if (!target) return;
    const prevPresets = presets;
    const prevActiveId = activePresetId;
    setPresets((prev) => prev.filter((p) => p.id !== id));
    if (activePresetId === id) {
      setActivePresetId(null);
    }
    showToast(`プリセット「${target.name}」を削除しました`, {
      label: '元に戻す',
      action: () => {
        setPresets(prevPresets);
        setActivePresetId(prevActiveId);
        dismissToast();
      },
    });
  };

  const handleExportPresets = () => {
    if (presets.length === 0) return;
    const json = exportPresetsBundle(presets);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    anchor.href = url;
    anchor.download = `zerosend-pdf-presets_${ymd}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast(`プリセット ${presets.length} 件をJSONファイルに書き出しました`);
  };

  const handleImportPresets = async (file: File) => {
    try {
      const raw = await file.text();
      const imported = importPresetsBundle(raw);
      if (!imported || imported.length === 0) {
        showToast('有効なプリセットJSONではありませんでした');
        return;
      }
      const prevPresets = presets;
      setPresets((prev) => [...prev, ...imported]);
      showToast(`プリセット ${imported.length} 件を読み込みました`, {
        label: '元に戻す',
        action: () => {
          setPresets(prevPresets);
          dismissToast();
        },
      });
    } catch {
      showToast('JSONファイルの読み込みに失敗しました');
    }
  };

  const handleToggleBlock = (id: string) => {
    setActivePresetId(null);
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)));
    markResultStaleIfPresent();
  };

  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    setActivePresetId(null);
    setBlocks((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    markResultStaleIfPresent();
  };

  const handleUpdateMergeConfig = (id: string, patch: Partial<MergeBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'merge' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
    markResultStaleIfPresent();
  };

  const handleUpdateOptimizeConfig = (id: string, patch: Partial<OptimizeBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'optimize' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
    markResultStaleIfPresent();
  };

  const handleUpdateWatermarkConfig = (id: string, patch: Partial<WatermarkBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'watermark' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
    markResultStaleIfPresent();
  };

  const handleUpdateImageStampConfig = (id: string, patch: Partial<ImageStampBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'imageStamp' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
    markResultStaleIfPresent();
  };

  const handleUpdateRenameConfig = (id: string, patch: Partial<RenameBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'rename' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
    markResultStaleIfPresent();
  };

  const handleResetBlocks = () => {
    const prevBlocks = blocks;
    const prevActiveId = activePresetId;
    setActivePresetId(null);
    setBlocks(createDefaultBlocks());
    markResultStaleIfPresent();
    showToast('パイプライン設定を初期状態に戻しました', {
      label: '元に戻す',
      action: () => {
        setBlocks(prevBlocks);
        setActivePresetId(prevActiveId);
        dismissToast();
      },
    });
  };

  const enabledBlockCount = blocks.filter((b) => b.enabled && (IS_PRO_EDITION || b.type !== 'imageStamp')).length;
  const hasErrorFiles = inputFiles.some((f) => Boolean(f.error));
  const canExecute =
    inputFiles.length > 0 && !hasErrorFiles && enabledBlockCount > 0 && !isInspecting;

  const handleRunPipeline = useCallback(async () => {
    setIsRunning(true);
    setErrorMessage(null);
    setLastResult(null);
    setBatchResult(null);
    setIsResultStale(false);

    try {
      if (IS_PRO_EDITION && outputMode === 'individual-zip') {
        const result = await runBatchIndividualPipeline(blocks, inputFiles, (prog) => {
          setProgress(prog);
        });
        setBatchResult(result);
      } else {
        const result = await runPipeline(blocks, inputFiles, (prog) => {
          setProgress(prog);
        });
        setLastResult(result);
      }
      setIsResultStale(false);
    } catch (err) {
      if (err instanceof PipelineUserError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'PDF処理中に予期しないエラーが発生しました。ファイルが破損していないかご確認のうえ、再度お試しください。'
        );
      }
    } finally {
      setIsRunning(false);
      setProgress(null);
    }
  }, [blocks, inputFiles, outputMode]);

  // Ctrl+Enter / Cmd+Enter でパイプラインを即実行
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (canExecute && !isRunning && !isGuideOpen && !isPrivacyOpen && proModalFeature === null) {
          e.preventDefault();
          void handleRunPipeline();
        }
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [canExecute, isRunning, isGuideOpen, isPrivacyOpen, proModalFeature, handleRunPipeline]);

  const handleDownloadZip = () => {
    if (batchResult) {
      triggerBinaryDownload(batchResult.zipBytes, batchResult.zipFileName, 'application/zip');
      showToast(`「${batchResult.zipFileName}」のダウンロードを開始しました`);
    }
  };

  const handleChangeOutputMode = (mode: BatchOutputMode) => {
    setOutputMode(mode);
    markResultStaleIfPresent();
  };

  const handleDownloadPdf = () => {
    if (lastResult) {
      triggerPdfDownload(lastResult.pdfBytes, lastResult.outputFileName);
      showToast(`「${lastResult.outputFileName}」のダウンロードを開始しました`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* 1行スリムヘッダー（高さ56px） */}
      <header className="sticky top-0 z-20 h-14 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1360px] h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight whitespace-nowrap flex items-center gap-1.5">
                <span>{APP_NAME}</span>
                {IS_PRO_EDITION && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-xs font-semibold">
                    OFFLINE
                  </span>
                )}
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-md whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                端末内処理・サーバー送信ゼロ
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!IS_PRO_EDITION && (
              <button
                type="button"
                onClick={() => setProModalFeature('')}
                className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                <Package className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                <span>
                  Pro版<span className="hidden md:inline font-normal text-blue-700">（オフライン）</span>
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              <HelpCircle className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>使い方</span>
            </button>
          </div>
        </div>
      </header>

      {/* PC: 2ペイン・ワークベンチ / モバイル: 縦積み */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* 左ペイン：入力ファイル ＋ 折りたたみ式パイプライン */}
          <div className="lg:col-span-7 space-y-8 min-w-0">
            <FileInputSection
              files={inputFiles}
              isInspecting={isInspecting}
              onAddFiles={handleAddFiles}
              onRotateFile={handleRotateFile}
              onMoveFile={handleMoveFile}
              onReorderFile={handleReorderFile}
              onRemoveFile={handleRemoveFile}
              onClearAll={handleClearAll}
              onRemoveErrorFiles={handleRemoveErrorFiles}
              onLoadSample={handleLoadSample}
            />

            <div className="border-t border-slate-200 pt-7">
              <PipelineBlocksSection
                blocks={blocks}
                inputFiles={inputFiles}
                lastResult={lastResult}
                presets={presets}
                activePresetId={activePresetId}
                onSavePreset={handleSavePreset}
                onApplyPreset={handleApplyPreset}
                onDeletePreset={handleDeletePreset}
                onExportPresets={handleExportPresets}
                onImportPresets={handleImportPresets}
                onOpenProModal={(feature) => setProModalFeature(feature)}
                onToggleBlock={handleToggleBlock}
                onMoveBlock={handleMoveBlock}
                onUpdateMergeConfig={handleUpdateMergeConfig}
                onUpdateOptimizeConfig={handleUpdateOptimizeConfig}
                onUpdateWatermarkConfig={handleUpdateWatermarkConfig}
                onUpdateImageStampConfig={handleUpdateImageStampConfig}
                onUpdateRenameConfig={handleUpdateRenameConfig}
                onResetBlocks={handleResetBlocks}
              />
            </div>
          </div>

          {/* 右ペイン：常時表示の実行・プレビュー・保存ペイン */}
          <div className="lg:col-span-5 lg:sticky lg:top-[76px] min-w-0">
            <ExecutionSection
              outputMode={outputMode}
              canExecute={canExecute}
              hasErrorFiles={hasErrorFiles}
              isRunning={isRunning}
              isResultStale={isResultStale}
              progress={progress}
              result={lastResult}
              batchResult={batchResult}
              previewBlobUrl={previewBlobUrl}
              errorMessage={errorMessage}
              enabledBlockCount={enabledBlockCount}
              fileCount={inputFiles.length}
              onChangeOutputMode={handleChangeOutputMode}
              onRunPipeline={handleRunPipeline}
              onDownloadPdf={handleDownloadPdf}
              onDownloadZip={handleDownloadZip}
              onOpenProModal={(feature) => setProModalFeature(feature)}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 mt-8">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <span className="text-center sm:text-left">
            完全オフライン処理：ファイルはブラウザ内でのみ処理され、外部サーバーには一切送信されません（機内モードでも動作）
          </span>
          <div className="flex flex-wrap items-center justify-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(true)}
              className="py-1 text-slate-600 hover:text-slate-900 underline underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            >
              プライバシー・免責事項
            </button>
            {!IS_PRO_EDITION && (
            <a
              href={CONTACT_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 underline underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
            >
              <span>お問い合わせ</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            )}
            <span className="text-slate-500 font-semibold">{APP_NAME}</span>
          </div>
        </div>
      </footer>

      {/* 操作フィードバック・Undoトースト（aria-live対応） */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-40 max-w-md pointer-events-none"
      >
        {toast && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-slate-900 text-white px-4 py-3 text-xs font-medium shadow-lg border border-slate-700">
            <span className="leading-snug">{toast.message}</span>
            {toast.onUndo && toast.undoLabel && (
              <button
                type="button"
                onClick={toast.onUndo}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white/15 hover:bg-white/25 text-white font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {toast.undoLabel}
              </button>
            )}
            <button
              type="button"
              onClick={dismissToast}
              aria-label="通知を閉じる"
              className="shrink-0 p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <QuickGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
      {!IS_PRO_EDITION && (
        <ProUpgradeModal
          isOpen={proModalFeature !== null}
          triggerFeature={proModalFeature ?? undefined}
          onClose={() => setProModalFeature(null)}
        />
      )}
    </div>
  );
};

export default App;