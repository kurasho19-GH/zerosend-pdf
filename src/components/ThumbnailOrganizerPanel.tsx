import React, { useEffect, useRef, useState } from 'react';
import { Check, EyeOff, Loader2 } from 'lucide-react';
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
        if (thumbMap[file.id] || inFlightIdsRef.current.has(file.id)) {
          continue;
        }
        inFlightIdsRef.current.add(file.id);
        setLoadingIds((prev) => ({ ...prev, [file.id]: true }));

        try {
          const urls = await renderFileThumbnails(file, 220);
          if (!unmountedRef.current) {
            setThumbMap((prev) => ({ ...prev, [file.id]: urls }));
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
  }, [inputFiles, thumbMap]);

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

  const handleTogglePage = (pageNum: number) => {
    const nextKept = new Set(keptPageNumbers);
    if (nextKept.has(pageNum)) {
      nextKept.delete(pageNum);
    } else {
      nextKept.add(pageNum);
    }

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

  if (totalPages === 0) {
    return (
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center text-xs text-slate-500">
        ステップ1でPDFまたは画像を追加すると、ここで全ページの縮小サムネイルを確認しながらクリックで除外・抽出できます。
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">
          サムネイルをクリックして「採用 / 除外」を切り替え（上のページ番号欄と自動同期します）
        </span>
        <span className="text-slate-500">
          採用 <strong className="text-blue-700">{keptPageNumbers.size}</strong> / 全 {totalPages} ページ
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto p-1">
        {flatPages.map((card) => {
          const isKept = keptPageNumbers.has(card.globalPageNumber);
          const effectiveRotation = addRotations(card.file.rotation, config.rotation);
          const isLoading = loadingIds[card.file.id] && !card.thumbnailUrl;

          return (
            <button
              key={`${card.file.id}_${card.localPageIndex}`}
              type="button"
              onClick={() => handleTogglePage(card.globalPageNumber)}
              className={`group relative rounded-xl border p-2 text-left transition-all flex flex-col ${
                isKept
                  ? 'bg-white border-blue-400 ring-2 ring-blue-100 shadow-sm hover:border-blue-500'
                  : 'bg-slate-100/90 border-slate-300 opacity-65 hover:opacity-90'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5 w-full">
                <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                  通し p.{card.globalPageNumber}
                </span>
                {isKept ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-600 text-white">
                    <Check className="w-3 h-3" />
                    採用
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-600 text-white">
                    <EyeOff className="w-3 h-3" />
                    除外
                  </span>
                )}
              </div>

              <div className="relative w-full aspect-[1/1.35] bg-slate-200/70 rounded-lg overflow-hidden flex items-center justify-center">
                {isLoading ? (
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                ) : card.thumbnailUrl ? (
                  <img
                    src={card.thumbnailUrl}
                    alt={`ページ ${card.globalPageNumber}`}
                    style={{ transform: `rotate(${effectiveRotation}deg)` }}
                    className={`max-w-full max-h-full object-contain transition-transform duration-200 ${
                      !isKept ? 'grayscale' : ''
                    }`}
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">プレビュー読込中</span>
                )}

                {!isKept && (
                  <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center">
                    <span className="px-2 py-1 rounded bg-rose-600/95 text-white text-xs font-bold shadow">
                      出力から除外
                    </span>
                  </div>
                )}
              </div>

              <p
                className="mt-1.5 text-[11px] text-slate-600 truncate w-full"
                title={card.file.name}
              >
                {card.file.name}
              </p>
              <span className="text-[10px] text-slate-400">
                ファイル内 {card.localPageIndex + 1}/{card.file.pageCount}
                {effectiveRotation !== 0 ? ` • 回転 ${effectiveRotation}°` : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};