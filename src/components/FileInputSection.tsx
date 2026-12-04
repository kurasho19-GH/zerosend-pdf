import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  FileImage,
  FileText,
  FolderOpen,
  GripVertical,
  Lock,
  RotateCw,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { formatBytes, type InputFileItem } from '../engine';

interface FileInputSectionProps {
  files: InputFileItem[];
  isInspecting: boolean;
  onAddFiles: (rawFiles: File[]) => Promise<void>;
  onRotateFile: (id: string) => void;
  onMoveFile: (index: number, direction: 'up' | 'down') => void;
  onReorderFile: (fromIndex: number, toIndex: number) => void;
  onRemoveFile: (id: string) => void;
  onClearAll: () => void;
  onRemoveErrorFiles: () => void;
  onLoadSample: () => Promise<void>;
}

export const FileInputSection: React.FC<FileInputSectionProps> = ({
  files,
  isInspecting,
  onAddFiles,
  onRotateFile,
  onMoveFile,
  onReorderFile,
  onRemoveFile,
  onClearAll,
  onRemoveErrorFiles,
  onLoadSample,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOverDropzone, setIsDragOverDropzone] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDropzoneDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (draggedIndex !== null) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverDropzone(true);
  };

  const handleDropzoneDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (draggedIndex !== null) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverDropzone(false);
  };

  const handleDropzoneDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    if (draggedIndex !== null) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverDropzone(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      await onAddFiles(droppedFiles);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length > 0) {
      await onAddFiles(selected);
    }
    e.target.value = '';
  };

  let runningPageCursor = 1;
  const pageRanges = files.map((f) => {
    if (f.error || f.pageCount <= 0) return null;
    const start = runningPageCursor;
    const end = runningPageCursor + f.pageCount - 1;
    runningPageCursor = end + 1;
    return start === end ? `p.${start}` : `p.${start}–${end}`;
  });

  const validFiles = files.filter((f) => !f.error);
  const errorFiles = files.filter((f) => Boolean(f.error));
  const totalPages = validFiles.reduce((sum, f) => sum + f.pageCount, 0);
  const totalBytes = validFiles.reduce((sum, f) => sum + f.size, 0);

  return (
    <section aria-labelledby="section-input-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="section-input-title" className="text-base font-bold text-slate-900">
            1. 入力ファイル（PDF・画像）
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            複数のPDFやJPG/PNG画像を追加し、並び替えやファイル単位の90°回転を行えます
          </p>
        </div>

        <div className="flex items-center gap-2">
          {files.length === 0 && (
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isInspecting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              サンプル書類で試す
            </button>
          )}
          {files.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-red-700 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              一括クリア
            </button>
          )}
        </div>
      </div>

      {/* ドロップゾーン */}
      <div
        onDragOver={handleDropzoneDragOver}
        onDragLeave={handleDropzoneDragLeave}
        onDrop={handleDropzoneDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="PDFやJPG/PNG画像をドラッグ＆ドロップ、またはクリックしてファイルを選択"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`relative rounded-xl border-2 border-dashed px-5 py-6 text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
          isDragOverDropzone
            ? 'border-blue-600 bg-blue-50/70'
            : 'border-slate-300 hover:border-blue-500 bg-white hover:bg-slate-50/70'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-blue-700 flex items-center justify-center">
            <UploadCloud className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="text-sm font-semibold text-slate-800">
            PDF・画像（JPG / PNG）をここにドロップ
          </div>
          <div className="text-xs text-slate-600 flex flex-wrap items-center justify-center gap-2">
            <span>または</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-300 text-slate-800 font-medium">
              <FolderOpen className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              ファイルを選択
            </span>
            <span>（複数選択可）</span>
          </div>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
            <Lock className="w-3 h-3 text-emerald-700 shrink-0" aria-hidden="true" />
            ファイルは外部サーバーに送信されず、お使いのブラウザ内のみで処理されます
          </p>
        </div>
      </div>

      {isInspecting && (
        <div
          role="status"
          aria-live="polite"
          className="text-xs text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2"
        >
          <div className="w-3.5 h-3.5 rounded-full border-2 border-blue-700 border-t-transparent animate-spin motion-reduce:animate-none" />
          ファイルを解析・ページ数を取得しています...
        </div>
      )}

      {errorFiles.length > 0 && (
        <div
          role="alert"
          className="rounded-xl bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-amber-950 space-y-1">
              <p className="font-bold text-sm">
                処理できないファイルが {errorFiles.length} 件含まれています
              </p>
              <p>
                パスワード保護されたPDFや破損ファイルが含まれていると実行できません。該当ファイルを除外するか、パスワード解除後に追加してください。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRemoveErrorFiles}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-1"
          >
            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
            エラーファイルを除外
          </button>
        </div>
      )}

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-0.5">
            <span className="tabular-nums">
              登録ファイル：<strong className="text-slate-900">{validFiles.length} 件</strong>
              （合計 <strong className="text-slate-900">{totalPages} ページ</strong> /{' '}
              <strong className="text-slate-900">{formatBytes(totalBytes)}</strong>）
            </span>
            <span className="text-slate-500">ドラッグまたは ↑↓ で順序変更</span>
          </div>

          <ul className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-y-auto max-h-[380px]">
            {files.map((item, idx) => {
              const hasError = Boolean(item.error);
              const isDraggingThis = draggedIndex === idx;
              const isOverThis = dragOverIndex === idx && draggedIndex !== idx;

              return (
                <li
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggedIndex(idx);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (draggedIndex !== null && draggedIndex !== idx) {
                      setDragOverIndex(idx);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (draggedIndex !== null && draggedIndex !== idx) {
                      onReorderFile(draggedIndex, idx);
                    }
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`px-3.5 py-3 flex flex-wrap sm:flex-nowrap items-center gap-3 transition-colors ${
                    hasError
                      ? 'bg-red-50/70'
                      : isOverThis
                      ? 'bg-blue-50/60'
                      : 'bg-white hover:bg-slate-50/70'
                  } ${isDraggingThis ? 'opacity-50' : ''}`}
                >
                  <div
                    className="text-slate-500 hover:text-slate-700 cursor-grab active:cursor-grabbing shrink-0"
                    title="ドラッグして順番を入れ替え"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-4 h-4" />
                  </div>

                  <div className="w-6 h-6 rounded bg-slate-100 text-slate-700 text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                    {idx + 1}
                  </div>

                  <div className="shrink-0 text-slate-500" aria-hidden="true">
                    {item.kind === 'pdf' ? (
                      <FileText className="w-4 h-4" />
                    ) : (
                      <FileImage className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        hasError ? 'text-red-900' : 'text-slate-900'
                      }`}
                      title={item.name}
                    >
                      {item.name}
                    </p>

                    {hasError && item.error ? (
                      <p className="text-xs text-red-700 font-medium mt-0.5">
                        {item.error.message}
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5 text-xs text-slate-600 tabular-nums">
                        <span className="font-semibold text-slate-700">
                          {item.kind === 'pdf' ? 'PDF' : '画像'}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">/</span>
                        <span>{formatBytes(item.size)}</span>
                        <span className="text-slate-300" aria-hidden="true">/</span>
                        <span className="font-medium text-slate-800">{item.pageCount} ページ</span>
                        {pageRanges[idx] && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-xs">
                            通し {pageRanges[idx]}
                          </span>
                        )}
                        {item.rotation !== 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold text-xs">
                            個別回転 +{item.rotation}°
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0 ml-auto">
                    {!hasError && (
                      <button
                        type="button"
                        onClick={() => onRotateFile(item.id)}
                        title="このファイルだけ時計回りに90°回転"
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          item.rotation !== 0
                            ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                        90°回転
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onMoveFile(idx, 'up')}
                      disabled={idx === 0}
                      title="上へ移動"
                      aria-label={`${item.name} を上へ移動`}
                      className="p-2.5 sm:p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <ArrowUp className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveFile(idx, 'down')}
                      disabled={idx === files.length - 1}
                      title="下へ移動"
                      aria-label={`${item.name} を下へ移動`}
                      className="p-2.5 sm:p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <ArrowDown className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFile(item.id)}
                      title="削除"
                      aria-label={`${item.name} を削除`}
                      className="p-2.5 sm:p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
};