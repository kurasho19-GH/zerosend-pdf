import React, { useId, useRef, useState } from 'react';
import { AlertTriangle, ImagePlus, LayoutGrid, RotateCw, Trash2 } from 'lucide-react';
import {
  evaluatePageSelection,
  formatBytes,
  generateOutputFileName,
  type ImageStampBlockConfig,
  type InputFileItem,
  type MergeBlockConfig,
  type OptimizeBlockConfig,
  type PipelineResult,
  type RenameBlockConfig,
  type RotationAngle,
  type StampAnchor,
  type StampTargetPages,
  type StrongCompressDpi,
  type WatermarkBlockConfig,
  type WatermarkColor,
} from '../engine';
import { ThumbnailOrganizerPanel } from './ThumbnailOrganizerPanel';

const ROTATION_OPTIONS: { value: RotationAngle; label: string }[] = [
  { value: 0, label: '0°（回転なし）' },
  { value: 90, label: '90°（右回転）' },
  { value: 180, label: '180°（上下反転）' },
  { value: 270, label: '270°（左回転）' },
];

const MAX_WIDTH_OPTIONS: { value: number; label: string }[] = [
  { value: 1000, label: '1000 px（メール添付・最小）' },
  { value: 1400, label: '1400 px（Web閲覧・軽量）' },
  { value: 1600, label: '1600 px（事務書類・標準推奨）' },
  { value: 2000, label: '2000 px（印刷向け・高精細）' },
  { value: 2400, label: '2400 px（大判・最高画質）' },
];

const DPI_OPTIONS: { value: StrongCompressDpi; label: string }[] = [
  { value: 100, label: '100 dpi相当（最大圧縮・容量重視）' },
  { value: 150, label: '150 dpi相当（標準推奨・文字も鮮明）' },
  { value: 200, label: '200 dpi相当（高画質・細かい表向け）' },
];

const WATERMARK_PRESETS = ['社外秘', '控え', 'COPY', 'CONFIDENTIAL'];

const WATERMARK_COLORS: { value: WatermarkColor; label: string; dotClass: string }[] = [
  { value: 'red', label: '赤', dotClass: 'bg-red-600' },
  { value: 'gray', label: 'グレー', dotClass: 'bg-slate-600' },
  { value: 'blue', label: '青', dotClass: 'bg-blue-700' },
];

export const MergeBlockBody: React.FC<{
  config: MergeBlockConfig;
  inputFiles: InputFileItem[];
  totalInputPages: number;
  onChange: (patch: Partial<MergeBlockConfig>) => void;
}> = ({ config, inputFiles, totalInputPages, onChange }) => {
  const [showThumbnails, setShowThumbnails] = useState(false);
  const pageNumbersId = useId();
  const radioName = useId();
  const evaluated = evaluatePageSelection(config.filterMode, config.pageNumbers, totalInputPages);

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="radio"
                name={radioName}
                checked={config.filterMode === 'exclude'}
                onChange={() => onChange({ filterMode: 'exclude' })}
                className="text-blue-700 focus:ring-blue-600"
              />
              指定ページを除外
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="radio"
                name={radioName}
                checked={config.filterMode === 'extract'}
                onChange={() => onChange({ filterMode: 'extract' })}
                className="text-blue-700 focus:ring-blue-600"
              />
              指定ページだけ抽出
            </label>
          </div>

          <div className="space-y-1">
            <label htmlFor={pageNumbersId} className="block text-xs font-medium text-slate-600">
              対象ページ番号（結合後の通し番号）
            </label>
            <input
              id={pageNumbersId}
              type="text"
              value={config.pageNumbers}
              onChange={(e) => onChange({ pageNumbers: e.target.value })}
              placeholder={
                config.filterMode === 'exclude'
                  ? '例: 1, 3-5（不要ページを除外）'
                  : '例: 1, 3-5（必要ページのみ抽出）'
              }
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                evaluated.error
                  ? 'border-red-300 focus:ring-red-200 bg-red-50/40'
                  : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
              }`}
            />
          </div>

          {evaluated.error ? (
            <p className="text-xs text-red-700 font-medium">{evaluated.error}</p>
          ) : totalInputPages > 0 && config.pageNumbers.trim() ? (
            <p className="text-xs text-blue-800 tabular-nums">
              全 {totalInputPages} ページ中 →{' '}
              <strong>{evaluated.keptPageNumbers.size} ページを採用</strong>
              （除外 {totalInputPages - evaluated.keptPageNumbers.size} ページ）
            </p>
          ) : (
            <p className="text-xs text-slate-600">
              空欄の場合は全ページ（{totalInputPages > 0 ? `${totalInputPages} ページ` : '順番通り'}）を出力します
            </p>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <RotateCw className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            全体の一括回転（個別回転に追加適用）
          </p>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="全体の一括回転">
            {ROTATION_OPTIONS.map((opt) => {
              const active = config.rotation === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ rotation: opt.value })}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-600">
            1ファイルだけ向きを直したい場合は上のファイル一覧で「90°回転」を使えます
          </p>
        </div>
      </div>

      <div className="pt-1">
        <button
          type="button"
          aria-expanded={showThumbnails}
          onClick={() => setShowThumbnails((prev) => !prev)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-blue-800 bg-white hover:bg-blue-50 border border-blue-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <LayoutGrid className="w-4 h-4" aria-hidden="true" />
          {showThumbnails
            ? 'サムネイル整理パネルを閉じる'
            : `全ページサムネイルでクリック整理${totalInputPages > 0 ? `（全 ${totalInputPages} ページ）` : ''}`}
        </button>
      </div>

      {showThumbnails && (
        <ThumbnailOrganizerPanel
          inputFiles={inputFiles}
          config={config}
          onChangePageNumbers={(nextPageNumbers) => onChange({ pageNumbers: nextPageNumbers })}
        />
      )}
    </div>
  );
};

export const OptimizeBlockBody: React.FC<{
  config: OptimizeBlockConfig;
  imageCount: number;
  lastResult: PipelineResult | null;
  onChange: (patch: Partial<OptimizeBlockConfig>) => void;
}> = ({ config, imageCount, lastResult, onChange }) => {
  const dpiId = useId();
  const maxWidthId = useId();
  const qualityId = useId();

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={config.clearMetadata}
            onChange={(e) => onChange({ clearMetadata: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
          />
          <div>
            <span className="block text-xs font-semibold text-slate-900">不要メタデータの削除</span>
            <span className="block text-xs text-slate-600 mt-0.5">
              作成者・使用ソフト名などの内部情報を消去します
            </span>
          </div>
        </label>

        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={config.useObjectStreams}
            onChange={(e) => onChange({ useObjectStreams: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
          />
          <div>
            <span className="block text-xs font-semibold text-slate-900">PDF内部構造の圧縮</span>
            <span className="block text-xs text-slate-600 mt-0.5">
              文字選択を維持したままファイル構造を軽量化します
            </span>
          </div>
        </label>
      </div>

      <div className="border-t border-slate-200 pt-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.strongCompress}
              onChange={(e) => onChange({ strongCompress: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-amber-700 focus:ring-amber-600"
            />
            <span className="text-xs font-bold text-slate-900">
              スキャン書類向け・強圧縮モード（全ページを再画像化して大幅圧縮）
            </span>
          </label>
        </div>

        {config.strongCompress && (
          <div className="space-y-3 pl-6">
            <div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 flex items-start gap-2 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                ページを画像化して再圧縮するため、出力PDFの文字選択・テキスト検索はできなくなります（スキャン書類・領収書向け）
              </span>
            </div>

            <div className="space-y-1 max-w-sm">
              <label htmlFor={dpiId} className="block text-xs font-medium text-slate-700">
                強圧縮の解像度
              </label>
              <select
                id={dpiId}
                value={config.strongCompressDpi}
                onChange={(e) =>
                  onChange({ strongCompressDpi: Number(e.target.value) as StrongCompressDpi })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                {DPI_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 pt-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.compressImages}
              onChange={(e) => onChange({ compressImages: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span className="text-xs font-semibold text-slate-900">
              画像リサイズ＆画質圧縮（追加画像および強圧縮モード共通）
            </span>
          </label>
          <span className="text-xs text-slate-600 tabular-nums">追加画像：{imageCount} 枚</span>
        </div>

        {(config.compressImages || config.strongCompress) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-6">
            <div className="space-y-1">
              <label htmlFor={maxWidthId} className="block text-xs font-medium text-slate-700">
                追加画像の最大幅（縦横比維持）
              </label>
              <select
                id={maxWidthId}
                value={config.maxImageWidth}
                disabled={!config.compressImages}
                onChange={(e) => onChange({ maxImageWidth: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
              >
                {MAX_WIDTH_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={qualityId} className="font-medium text-slate-700">
                  JPEG画質
                </label>
                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  {Math.round(config.jpegQuality * 100)}%
                </span>
              </div>
              <input
                id={qualityId}
                type="range"
                min={0.5}
                max={0.95}
                step={0.05}
                value={config.jpegQuality}
                onChange={(e) => onChange({ jpegQuality: Number(e.target.value) })}
                className="w-full accent-blue-700 cursor-pointer"
              />
              <div className="flex justify-between text-xs text-slate-500">
                <span>50%（軽量）</span>
                <span>95%（高画質）</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {lastResult && (
        <div className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 tabular-nums">
          <span className="font-semibold">直近のサイズ変化：</span>
          <span className="font-mono font-semibold text-emerald-800">
            {formatBytes(lastResult.originalTotalBytes)} → {formatBytes(lastResult.outputBytes)}（
            {lastResult.reductionPercent >= 0
              ? `削減率 ${lastResult.reductionPercent.toFixed(1)}%`
              : `+${Math.abs(lastResult.reductionPercent).toFixed(1)}%`}
            ）
          </span>
        </div>
      )}
    </div>
  );
};

export const WatermarkBlockBody: React.FC<{
  config: WatermarkBlockConfig;
  onChange: (patch: Partial<WatermarkBlockConfig>) => void;
}> = ({ config, onChange }) => {
  const textId = useId();
  const opacityId = useId();

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="space-y-2">
        <label htmlFor={textId} className="block text-xs font-semibold text-slate-800">
          透かし文字（定型選択 または 自由入力）
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {WATERMARK_PRESETS.map((word) => {
            const active = config.text === word;
            return (
              <button
                key={word}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ text: word })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {word}
              </button>
            );
          })}
          <input
            id={textId}
            type="text"
            value={config.text}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="任意の文字（例: 見積用・複製禁止）"
            maxLength={30}
            className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-800">配置位置</p>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="透かしの配置位置">
            <button
              type="button"
              aria-pressed={config.placement === 'center-diagonal'}
              onClick={() => onChange({ placement: 'center-diagonal' })}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                config.placement === 'center-diagonal'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              中央斜め45°
            </button>
            <button
              type="button"
              aria-pressed={config.placement === 'top-right'}
              onClick={() => onChange({ placement: 'top-right' })}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                config.placement === 'top-right'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              右上スタンプ
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-800">スタンプ色</p>
          <div className="flex items-center gap-1.5" role="group" aria-label="透かしのスタンプ色">
            {WATERMARK_COLORS.map((c) => {
              const active = config.color === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ color: c.value })}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${c.dotClass}`} aria-hidden="true" />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor={opacityId} className="font-semibold text-slate-800">
              濃さ（不透明度）
            </label>
            <span className="font-mono font-semibold text-slate-800 tabular-nums">
              {Math.round(config.opacity * 100)}%
            </span>
          </div>
          <input
            id={opacityId}
            type="range"
            min={0.1}
            max={0.5}
            step={0.05}
            value={config.opacity}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            className="w-full accent-blue-700 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>10%（薄め）</span>
            <span>50%（濃いめ）</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RenameBlockBody: React.FC<{
  config: RenameBlockConfig;
  fallbackBaseName: string;
  onChange: (patch: Partial<RenameBlockConfig>) => void;
}> = ({ config, fallbackBaseName, onChange }) => {
  const prefixId = useId();
  const baseNameId = useId();
  const suffixId = useId();
  const livePreview = generateOutputFileName(config, fallbackBaseName, new Date());

  return (
    <div className="p-4 space-y-4 text-sm">
      <label className="inline-flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={config.addDatePrefix}
          onChange={(e) => onChange({ addDatePrefix: e.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
        />
        <span className="text-xs font-semibold text-slate-900">
          今日の日付（YYYYMMDD_）を先頭に自動付与する
        </span>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label htmlFor={prefixId} className="block text-xs font-medium text-slate-700">
            接頭辞（任意）
          </label>
          <input
            id={prefixId}
            type="text"
            value={config.prefix}
            onChange={(e) => onChange({ prefix: e.target.value })}
            placeholder="例: 株式会社サンプル"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor={baseNameId} className="block text-xs font-medium text-slate-700">
            ベース名（空欄で先頭ファイル名）
          </label>
          <input
            id={baseNameId}
            type="text"
            value={config.baseName}
            onChange={(e) => onChange({ baseName: e.target.value })}
            placeholder={`空欄時: ${fallbackBaseName}`}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor={suffixId} className="block text-xs font-medium text-slate-700">
            接尾辞（任意）
          </label>
          <input
            id={suffixId}
            type="text"
            value={config.suffix}
            onChange={(e) => onChange({ suffix: e.target.value })}
            placeholder="例: 提出用"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <div className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">出力ファイル名プレビュー</span>
        <code className="text-xs font-semibold text-slate-900 bg-white px-2.5 py-1 rounded border border-slate-200 break-all">
          {livePreview}
        </code>
      </div>
    </div>
  );
};

const STAMP_ANCHORS: { value: StampAnchor; label: string }[] = [
  { value: 'bottom-right', label: '右下' },
  { value: 'top-right', label: '右上' },
  { value: 'bottom-left', label: '左下' },
  { value: 'top-left', label: '左上' },
  { value: 'center', label: '中央' },
];

const STAMP_TARGETS: { value: StampTargetPages; label: string }[] = [
  { value: 'first', label: '1ページ目のみ' },
  { value: 'last', label: '最終ページのみ' },
  { value: 'all', label: '全ページ' },
];

/**
 * スタンプ用画像を読み込み、大きすぎる場合は透過を保ったまま長辺600px以内へ最適化してDataURL化する
 */
async function loadNormalizedStampImage(file: File): Promise<string> {
  const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
  const rawUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
      el.src = rawUrl;
    });

    const maxSide = 600;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas初期化に失敗しました');
    }
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9);
    canvas.width = 0;
    canvas.height = 0;
    return dataUrl;
  } finally {
    URL.revokeObjectURL(rawUrl);
  }
}

export const ImageStampBlockBody: React.FC<{
  config: ImageStampBlockConfig;
  onChange: (patch: Partial<ImageStampBlockConfig>) => void;
}> = ({ config, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const widthId = useId();
  const opacityId = useId();
  const offsetXId = useId();
  const offsetYId = useId();

  const handleSelectImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImageError(null);
    try {
      const dataUrl = await loadNormalizedStampImage(file);
      onChange({
        imageDataUrl: dataUrl,
        imageFileName: file.name,
      });
    } catch {
      setImageError('画像の読み込みに失敗しました。PNGまたはJPG形式のファイルを選択してください。');
    }
  };

  return (
    <div className="p-4 space-y-4 text-sm">
      {/* スタンプ画像選択＆プレビュー */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-800">
          スタンプ画像（透過PNG / JPG — 社印・角印・電子印鑑・ロゴ等）
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,.png,.jpg,.jpeg"
          onChange={handleSelectImage}
          className="hidden"
        />

        <div className="flex flex-wrap items-center gap-3">
          {config.imageDataUrl ? (
            <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white border border-slate-200">
              <div className="w-12 h-12 rounded bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                <img
                  src={config.imageDataUrl}
                  alt={config.imageFileName || '選択済みスタンプ画像'}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate max-w-[200px]">
                  {config.imageFileName || 'スタンプ画像'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-semibold text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    画像を変更
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ imageDataUrl: '', imageFileName: '' })}
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-600 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    クリア
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold text-blue-800 bg-white hover:bg-blue-50 border border-dashed border-blue-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              PNG / JPG スタンプ画像を選択
            </button>
          )}
        </div>

        {imageError && <p className="text-xs text-red-700 font-medium">{imageError}</p>}
      </div>

      {/* 配置プリセット＆対象ページ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200 pt-3.5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-800">配置プリセット</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="画像スタンプの配置位置">
            {STAMP_ANCHORS.map((opt) => {
              const active = config.anchor === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ anchor: opt.value })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-800">押印対象ページ</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="画像スタンプの押印対象ページ">
            {STAMP_TARGETS.map((opt) => {
              const active = config.targetPages === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ targetPages: opt.value })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* サイズ・不透明度・XY微調整 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-3.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor={widthId} className="font-semibold text-slate-800">
              スタンプ幅（mm）
            </label>
            <span className="font-mono font-semibold text-slate-800 tabular-nums">
              {config.widthMm} mm
            </span>
          </div>
          <input
            id={widthId}
            type="range"
            min={10}
            max={80}
            step={2}
            value={config.widthMm}
            onChange={(e) => onChange({ widthMm: Number(e.target.value) })}
            className="w-full accent-blue-700 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>10mm（認印）</span>
            <span>24mm（角印目安）</span>
            <span>80mm</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor={opacityId} className="font-semibold text-slate-800">
              不透明度（濃さ）
            </label>
            <span className="font-mono font-semibold text-slate-800 tabular-nums">
              {Math.round(config.opacity * 100)}%
            </span>
          </div>
          <input
            id={opacityId}
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={config.opacity}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            className="w-full accent-blue-700 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>10%（透かし風）</span>
            <span>100%（くっきり）</span>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor={offsetXId} className="block text-xs font-medium text-slate-700">
            横位置の微調整（mm：＋で右 / −で左）
          </label>
          <input
            id={offsetXId}
            type="number"
            min={-80}
            max={80}
            step={1}
            value={config.offsetXMm}
            onChange={(e) => onChange({ offsetXMm: Number(e.target.value) || 0 })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor={offsetYId} className="block text-xs font-medium text-slate-700">
            縦位置の微調整（mm：＋で上 / −で下）
          </label>
          <input
            id={offsetYId}
            type="number"
            min={-80}
            max={80}
            step={1}
            value={config.offsetYMm}
            onChange={(e) => onChange({ offsetYMm: Number(e.target.value) || 0 })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>
    </div>
  );
};
