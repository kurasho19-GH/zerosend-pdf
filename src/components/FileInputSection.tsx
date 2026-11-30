import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  FileImage,
  FileText,
  FolderOpen,
  GripVertical,
  RotateCw,
  Sparkles,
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
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold shadow-sm">
            1
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-800">入力ファイル（PDF・画像）</h2>
            <p className="text-xs text-slate-500">
              複数のPDFやJPG/PNG画像をまとめて追加し、順番の入れ替えやファイル単位の90°回転が可能です
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {files.length === 0 && (
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isInspecting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              日本語サンプル書類で試す
            </button>
          )}
          {files.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              一括クリア
            </button>
          )}
        </div>
      </div>

      <div className="p-6 space-y-4">
        <div
          onDragOver={handleDropzoneDragOver}
          onDragLeave={handleDropzoneDragLeave}
          onDrop={handleDropzoneDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`relative rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
            isDragOverDropzone
              ? 'border-blue-500 bg-blue-50/70 scale-[1.005]'
              : 'border-slate-300 hover:border-blue-400 bg-slate-50/50 hover:bg-blue-50/30'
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
            <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div className="text-sm font-semibold text-slate-700">
              ここにPDF・画像（JPG / PNG）をドラッグ＆ドロップ
            </div>
            <div className="text-xs text-slate-500 flex flex-wrap items-center justify-center gap-2">
              <span>または</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-700 font-medium shadow-sm">
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                ファイルを選択
              </span>
              <span>（複数選択可・回数無制限）</span>
            </div>
          </div>
        </div>

        {isInspecting && (
          <div className="text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2">
            <div className="w-3.5 h-3.5 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
            ファイルを解析・ページ数を取得しています...
          </div>
        )}

        {errorFiles.length > 0 && (
          <div
            role="alert"
            className="rounded-xl bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 space-y-1">
                <p className="font-bold text-sm">
                  処理できないファイルが {errorFiles.length} 件含まれています
                </p>
                <p>
                  パスワード保護されたPDFや破損ファイルが含まれているとパイプラインを実行できません。該当ファイルを除外するか、パスワード解除後に追加してください。
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRemoveErrorFiles}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
            >
              <XCircle className="w-3.5 h-3.5" />
              エラーファイルを除外
            </button>
          </div>
        )}

        {files.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 px-1">
              <span>
                登録ファイル：<strong className="text-slate-800">{validFiles.length} 件</strong>
                （合計 <strong className="text-slate-800">{totalPages} ページ</strong> /{' '}
                <strong className="text-slate-800">{formatBytes(totalBytes)}</strong>）
              </span>
              <span className="text-slate-400">ドラッグまたは ↑↓ で順番変更・個別回転も可能</span>
            </div>

            <ul className="space-y-2">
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
                    className={`group rounded-xl border px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center gap-3 transition-all ${
                      hasError
                        ? 'bg-red-50/70 border-red-300'
                        : isOverThis
                          ? 'bg-blue-50 border-blue-400 shadow-sm'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                    } ${isDraggingThis ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <div className="flex items-center gap-1.5 text-slate-400 cursor-grab active:cursor-grabbing shrink-0">
                      <GripVertical className="w-4 h-4" />
                      <span className="w-5 text-center text-xs font-bold text-slate-500">
                        {idx + 1}
                      </span>
                    </div>

                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        hasError
                          ? 'bg-red-100 text-red-600'
                          : item.kind === 'pdf'
                            ? 'bg-rose-50 text-rose-600 border border-rose-100'
                            : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                      }`}
                    >
                      {hasError ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : item.kind === 'pdf' ? (
                        <FileText className="w-4 h-4" />
                      ) : (
                        <FileImage className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium truncate ${
                          hasError ? 'text-red-900' : 'text-slate-800'
                        }`}
                        title={item.name}
                      >
                        {item.name}
                      </p>

                      {hasError && item.error ? (
                        <p className="text-xs text-red-600 font-medium mt-0.5">
                          {item.error.message}
                        </p>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded font-semibold text-[11px] ${
                              item.kind === 'pdf'
                                ? 'bg-rose-100/80 text-rose-700'
                                : 'bg-indigo-100/80 text-indigo-700'
                            }`}
                          >
                            {item.kind === 'pdf' ? 'PDF' : '画像'}
                          </span>
                          <span>{formatBytes(item.size)}</span>
                          <span>•</span>
                          <span className="font-medium text-slate-700">{item.pageCount} ページ</span>
                          {pageRanges[idx] && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[11px]">
                              通し {pageRanges[idx]}
                            </span>
                          )}
                          {item.rotation !== 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[11px]">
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            item.rotation !== 0
                              ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          90°回転
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onMoveFile(idx, 'up')}
                        disabled={idx === 0}
                        title="上へ移動"
                        aria-label={`${item.name} を上へ移動`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveFile(idx, 'down')}
                        disabled={idx === files.length - 1}
                        title="下へ移動"
                        aria-label={`${item.name} を下へ移動`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFile(item.id)}
                        title="削除"
                        aria-label={`${item.name} を削除`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
};