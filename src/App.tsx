import React, { useEffect, useState } from 'react';
import { ArrowDown, ExternalLink, HelpCircle, ShieldCheck } from 'lucide-react';
import {
  addRotations,
  createDefaultBlocks,
  createNamedPreset,
  inspectInputFile,
  loadBlocksFromLocalStorage,
  loadNamedPresetsFromLocalStorage,
  MAX_FREE_PRESETS,
  type MergeBlockConfig,
  type NamedPipelinePreset,
  type OptimizeBlockConfig,
  type PipelineBlockItem,
  type PipelineProgress,
  type PipelineResult,
  PipelineUserError,
  type RenameBlockConfig,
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
import { generateSampleFiles } from './sampleData';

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
  const [lastResult, setLastResult] = useState<PipelineResult | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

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
    } finally {
      setIsInspecting(false);
    }
  };

  const handleRotateFile = (id: string) => {
    setInputFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, rotation: addRotations(f.rotation, 90) } : f))
    );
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
  };

  const handleRemoveFile = (id: string) => {
    setInputFiles((prev) => prev.filter((f) => f.id !== id));
    setErrorMessage(null);
  };

  const handleClearAll = () => {
    setInputFiles([]);
    setLastResult(null);
    setErrorMessage(null);
  };

  const handleRemoveErrorFiles = () => {
    setInputFiles((prev) => prev.filter((f) => !f.error));
    setErrorMessage(null);
  };

  const handleSavePreset = (name: string) => {
    if (presets.length >= MAX_FREE_PRESETS) return;
    const newPreset = createNamedPreset(name, blocks);
    setPresets((prev) => [...prev, newPreset]);
    setActivePresetId(newPreset.id);
  };

  const handleApplyPreset = (preset: NamedPipelinePreset) => {
    const cloned = JSON.parse(JSON.stringify(preset.blocks)) as PipelineBlockItem[];
    setBlocks(cloned);
    setActivePresetId(preset.id);
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
    if (activePresetId === id) {
      setActivePresetId(null);
    }
  };

  const handleToggleBlock = (id: string) => {
    setActivePresetId(null);
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)));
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
  };

  const handleUpdateMergeConfig = (id: string, patch: Partial<MergeBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'merge' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
  };

  const handleUpdateOptimizeConfig = (id: string, patch: Partial<OptimizeBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'optimize' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
  };

  const handleUpdateWatermarkConfig = (id: string, patch: Partial<WatermarkBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'watermark' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
  };

  const handleUpdateRenameConfig = (id: string, patch: Partial<RenameBlockConfig>) => {
    setActivePresetId(null);
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === id && b.type === 'rename' ? { ...b, config: { ...b.config, ...patch } } : b
      )
    );
  };

  const handleResetBlocks = () => {
    setActivePresetId(null);
    setBlocks(createDefaultBlocks());
  };

  const handleRunPipeline = async () => {
    setIsRunning(true);
    setErrorMessage(null);
    setLastResult(null);

    try {
      const result = await runPipeline(blocks, inputFiles, (prog) => {
        setProgress(prog);
      });
      setLastResult(result);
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
  };

  const handleDownloadPdf = () => {
    if (lastResult) {
      triggerPdfDownload(lastResult.pdfBytes, lastResult.outputFileName);
    }
  };

  const enabledBlockCount = blocks.filter((b) => b.enabled).length;
  const canExecute = inputFiles.length > 0 && enabledBlockCount > 0 && !isInspecting;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                    Zero Send PDF
                  </h1>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                    サーバー送信ゼロ
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  結合・ページ整理・強圧縮・文字透かし・ルールリネームを1画面で一括完了
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-blue-700 bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
              <span>？ 使い方</span>
            </button>
          </div>

          <div className="inline-flex items-center px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] sm:text-xs font-semibold leading-snug">
            🔒 完全オフライン処理：ファイルはブラウザ内でのみ処理され、外部サーバーには一切送信されません（Wi-Fiを切った機内モードのままでも最後まで動作します）
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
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

        <div className="flex flex-col items-center py-2" aria-hidden="true">
          <div className="w-0.5 h-4 bg-slate-300" />
          <div className="w-7 h-7 rounded-full bg-white border border-slate-300 text-blue-600 flex items-center justify-center shadow-sm">
            <ArrowDown className="w-4 h-4" />
          </div>
          <div className="w-0.5 h-4 bg-slate-300" />
        </div>

        <PipelineBlocksSection
          blocks={blocks}
          inputFiles={inputFiles}
          lastResult={lastResult}
          presets={presets}
          activePresetId={activePresetId}
          onSavePreset={handleSavePreset}
          onApplyPreset={handleApplyPreset}
          onDeletePreset={handleDeletePreset}
          onToggleBlock={handleToggleBlock}
          onMoveBlock={handleMoveBlock}
          onUpdateMergeConfig={handleUpdateMergeConfig}
          onUpdateOptimizeConfig={handleUpdateOptimizeConfig}
          onUpdateWatermarkConfig={handleUpdateWatermarkConfig}
          onUpdateRenameConfig={handleUpdateRenameConfig}
          onResetBlocks={handleResetBlocks}
        />

        <div className="flex flex-col items-center py-2" aria-hidden="true">
          <div className="w-0.5 h-4 bg-slate-300" />
          <div className="w-7 h-7 rounded-full bg-white border border-slate-300 text-blue-600 flex items-center justify-center shadow-sm">
            <ArrowDown className="w-4 h-4" />
          </div>
          <div className="w-0.5 h-4 bg-slate-300" />
        </div>

        <ExecutionSection
          canExecute={canExecute}
          isRunning={isRunning}
          progress={progress}
          result={lastResult}
          previewBlobUrl={previewBlobUrl}
          errorMessage={errorMessage}
          enabledBlockCount={enabledBlockCount}
          fileCount={inputFiles.length}
          onRunPipeline={handleRunPipeline}
          onDownloadPdf={handleDownloadPdf}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 mt-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span className="text-center sm:text-left">
            🔒 完全オフライン処理：ファイルはブラウザ内でのみ処理され、外部サーバーには一切送信されません
          </span>
          <div className="flex flex-wrap items-center justify-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(true)}
              className="text-slate-500 hover:text-slate-800 underline underline-offset-2 transition-colors"
            >
              プライバシー・免責事項
            </button>
            <a
              href={CONTACT_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 underline underline-offset-2 transition-colors"
            >
              <span>お問い合わせ</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-400 font-semibold">Zero Send PDF</span>
          </div>
        </div>
      </footer>

      <QuickGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </div>
  );
};

export default App;