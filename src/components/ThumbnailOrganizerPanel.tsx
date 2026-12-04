import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, EyeOff, Loader2, RefreshCw } from 'lucide-react';
import {
  addRotations,
  evaluatePageSelection,
  formatPageSetToRangeString,
  renderFileThumbnails,
  type InputFileItem,
  type MergeBlockConfig,
} from '../engine';

interface ThumbnailOrganizerPanelProps {
  inputFiles: InputFileItem[];
  config: MergeBlockConfig;
  onChangePageNumbers: (nextPageNumbers: string) => void;
}

interface FlatPageCard {
  globalPageNumber: number;
  file: InputFileItem;
  localPageIndex: number;
  thumbnailUrl?: string;
}

export const ThumbnailOrganizerPanel: React.FC<ThumbnailOrganizerPanelProps> = ({
  inputFiles,
  config,
  onChangePageNumbers,
}) => {
  const [thumbMap, setThumbMap] = useState<Record<string, string[]>>({});
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [retryTick, setRetryTick] = useState(0);
  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    const targets = inputFiles.filter((f) => !f.error && f.pageCount > 0);

    const loadMissing = async () => {
      for (const file of targets) {
        if (thumbMap[file.id] || failedIds[file.id] || inFlightIdsRef.current.has(file.id)) {
          continue;
        }
        inFlightIdsRef.current.add(file.id);
        setLoadingIds((prev) => ({ ...prev, [file.id]: true }));

        try {
          const urls = await renderFileThumbnails(file, 220);
          if (!unmountedRef.current) {
            setThumbMap((prev) => ({ ...prev, [file.id]: urls }));
            setFailedIds((prev) => {
              if (!prev[file.id]) return prev;
              const next = { ...prev };
              delete next[file.id];
              return next;
            });
          }
        } catch {
          if (!unmountedRef.current) {
            setFailedIds((prev) => ({ ...prev, [file.id]: true }));
          }
        } finally {
          inFlightIdsRef.current.delete(file.id);
          if (!unmountedRef.current) {
            setLoadingIds((prev) => ({ ...prev, [file.id]: false }));
          }
        }
      }
    };

    void loadMissing();
  }, [inputFiles, thumbMap, failedIds, retryTick]);

  const handleRetryFile = (fileId: string) => {
    setFailedIds((prev) => {
      const next = { ...prev };
      delete next[fileId];
      return next;
    });
    setRetryTick((n) => n + 1);
  };

  const validFiles = inputFiles.filter((f) => !f.error && f.pageCount > 0);
  const flatPages: FlatPageCard[] = [];
  let cursor = 1;
  for (const file of validFiles) {
    const fileThumbs = thumbMap[file.id] ?? [];
    for (let i = 0; i < file.pageCount; i++) {
      flatPages.push({
        globalPageNumber: cursor++,
        file,
        localPageIndex: i,
        thumbnailUrl: fileThumbs[i],
      });
    }
  }

  const totalPages = flatPages.length;
  const { keptPageNumbers } = evaluatePageSelection(
    config.filterMode,
    config.pageNumbers,
    totalPages
  );

  const applyKeptSet = (nextKept: Set<number>) => {
    if (config.filterMode === 'exclude') {
      const excluded = new Set<number>();
      for (let p = 1; p <= totalPages; p++) {
        if (!nextKept.has(p)) excluded.add(p);
      }
      onChangePageNumbers(formatPageSetToRangeString(excluded));
    } else {
      onChangePageNumbers(formatPageSetToRangeString(nextKept));
    }
  };

  const handleTogglePage = (pageNum: number) => {
    const nextKept = new Set(keptPageNumbers);
    if (nextKept.has(pageNum)) {
      nextKept.delete(pageNum);
    } else {
      nextKept.add(pageNum);
    }
    applyKeptSet(nextKept);
  };

  const handleKeepAll = () => {
    const all = new Set<number>();
    for (let p = 1; p <= totalPages; p++) all.add(p);
    applyKeptSet(all);
  };

  const handleExcludeAll = () => {
    applyKeptSet(new Set<number>());
  };

  const handleInvertSelection = () => {
    const inverted = new Set<number>();
    for (let p = 1; p <= totalPages; p++) {
      if (!keptPageNumbers.has(p)) inverted.add(p);
    }
    applyKeptSet(inverted);
  };

  if (totalPages === 0) {
    return (
      <div className="border-t border-slate-200 pt-3 text-center text-xs text-slate-600">
        ステップ1でPDFまたは画像を追加すると、ここで全ページの縮小サムネイルを確認しながらクリックで除外・抽出できます。
      </div>
    );
  }

  return (
    <div className="border-t border-slate-200 pt-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-800">
          サムネイルをクリックして「採用 / 除外」を切替
        </span>
        <span className="text-slate-600 tabular-nums">
          採用 <strong className="text-blue-700">{keptPageNumbers.size}</strong> / 全 {totalPages} ページ
        </span>
      </div>

      {/* 一括選択コントロール（F12） */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="ページ一括選択">
        <button
          type="button"
          onClick={handleKeepAll}
          disabled={keptPageNumbers.size === totalPages}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 disabled:opacity-40 disabled:hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          すべて採用
        </button>
        <button
          type="button"
          onClick={handleExcludeAll}
          disabled={keptPageNumbers.size === 0}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 disabled:opacity-40 disabled:hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          すべて除外
        </button>
        <button
          type="button"
          onClick={handleInvertSelection}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          選択を反転
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto p-0.5">
        {flatPages.map((card) => {
          const isKept = keptPageNumbers.has(card.globalPageNumber);
          const effectiveRotation = addRotations(card.file.rotation, config.rotation);
          const isLoading = loadingIds[card.file.id] && !card.thumbnailUrl;
          const isFailed = Boolean(failedIds[card.file.id]) && !card.thumbnailUrl;

          return (
            <div
              key={`${card.file.id}_${card.localPageIndex}`}
              className={`relative rounded-lg border p-2 transition-colors flex flex-col ${
                isKept
                  ? 'bg-white border-blue-600'
                  : 'bg-slate-100 border-slate-300 opacity-75'
              }`}
            >
              <button
                type="button"
                aria-pressed={isKept}
                onClick={() => handleTogglePage(card.globalPageNumber)}
                className="text-left flex flex-col w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
              >
                <div className="flex items-center justify-between gap-1 mb-1.5 w-full">
                  <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                    p.{card.globalPageNumber}
                  </span>
                  {isKept ? (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-blue-700">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      採用
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-600">
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      除外
                    </span>
                  )}
                </div>

                <div className="relative w-full aspect-[1/1.3] bg-slate-200/70 rounded overflow-hidden flex items-center justify-center">
                  {isLoading ? (
                    <Loader2
                      className="w-5 h-5 text-blue-700 animate-spin motion-reduce:animate-none"
                      aria-label="読込中"
                    />
                  ) : isFailed ? (
                    <div className="p-2 text-center space-y-1">
                      <AlertCircle className="w-4 h-4 text-amber-700 mx-auto" aria-hidden="true" />
                      <span className="block text-xs text-slate-700">生成失敗</span>
                    </div>
                  ) : card.thumbnailUrl ? (
                    <img
                      src={card.thumbnailUrl}
                      alt={`ページ ${card.globalPageNumber}`}
                      style={{ transform: `rotate(${effectiveRotation}deg)` }}
                      className={`max-w-full max-h-full object-contain transition-transform duration-200 motion-reduce:transition-none ${
                        !isKept ? 'grayscale' : ''
                      }`}
                    />
                  ) : (
                    <span className="text-xs text-slate-600">読込中</span>
                  )}

                  {!isKept && (
                    <div className="absolute inset-0 bg-slate-900/25 flex items-center justify-center">
                      <span className="px-2 py-0.5 rounded bg-slate-900/90 text-white text-xs font-semibold">
                        除外中
                      </span>
                    </div>
                  )}
                </div>

                <p
                  className="mt-1.5 text-xs text-slate-700 truncate w-full"
                  title={card.file.name}
                >
                  {card.file.name}
                </p>
                <span className="text-xs text-slate-600 tabular-nums">
                  {card.localPageIndex + 1}/{card.file.pageCount}
                  {effectiveRotation !== 0 ? ` • ${effectiveRotation}°` : ''}
                </span>
              </button>

              {isFailed && (
                <button
                  type="button"
                  onClick={() => handleRetryFile(card.file.id)}
                  className="mt-1.5 w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  再試行
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};