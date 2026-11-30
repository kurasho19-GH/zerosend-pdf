import React, { useState } from 'react';
import { AlertTriangle, LayoutGrid, RotateCw } from 'lucide-react';
import {
  evaluatePageSelection,
  formatBytes,
  generateOutputFileName,
  type InputFileItem,
  type MergeBlockConfig,
  type OptimizeBlockConfig,
  type PipelineResult,
  type RenameBlockConfig,
  type RotationAngle,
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
  const evaluated = evaluatePageSelection(config.filterMode, config.pageNumbers, totalInputPages);

  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="page-filter-mode"
                checked={config.filterMode === 'exclude'}
                onChange={() => onChange({ filterMode: 'exclude' })}
                className="text-blue-600 focus:ring-blue-500"
              />
              指定ページを除外する
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="page-filter-mode"
                checked={config.filterMode === 'extract'}
                onChange={() => onChange({ filterMode: 'extract' })}
                className="text-blue-600 focus:ring-blue-500"
              />
              指定ページだけ残す（抽出）
            </label>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-slate-500">
              対象ページ番号（カンマ・ハイフン区切り{' '}
              <span className="text-slate-700 font-semibold">※ 結合後の通し番号</span>）
            </label>
            <input
              type="text"
              value={config.pageNumbers}
              onChange={(e) => onChange({ pageNumbers: e.target.value })}
              placeholder={
                config.filterMode === 'exclude'
                  ? '例: 1, 3-5（不要なページを除外）'
                  : '例: 1, 3-5（必要なページだけ抽出）'
              }
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                evaluated.error
                  ? 'border-red-300 focus:ring-red-200 bg-red-50/40'
                  : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
              }`}
            />
          </div>

          {evaluated.error ? (
            <p className="text-xs text-red-600 font-medium">{evaluated.error}</p>
          ) : totalInputPages > 0 && config.pageNumbers.trim() ? (
            <p className="text-xs text-blue-700">
              全 {totalInputPages} ページ中 →{' '}
              <strong>{evaluated.keptPageNumbers.size} ページを採用して出力</strong>
              （除外 {totalInputPages - evaluated.keptPageNumbers.size} ページ）
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              空欄の場合は全ページ（{totalInputPages > 0 ? `${totalInputPages} ページ` : '順番通り'}）を出力します
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <RotateCw className="w-3.5 h-3.5 text-slate-500" />
            全体の一括回転（個別回転に追加適用）
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {ROTATION_OPTIONS.map((opt) => {
              const active = config.rotation === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ rotation: opt.value })}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-500">
            1ファイルだけ向きを直したい場合はステップ1の各ファイルの「90°回転」を使えます
          </p>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setShowThumbnails((prev) => !prev)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
        >
          <LayoutGrid className="w-4 h-4" />
          {showThumbnails
            ? '全ページサムネイル整理パネルを閉じる'
            : `全ページサムネイルを開いてクリックで整理する${totalInputPages > 0 ? `（全 ${totalInputPages} ページ）` : ''}`}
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
  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/60 cursor-pointer hover:bg-slate-50">
          <input
            type="checkbox"
            checked={config.clearMetadata}
            onChange={(e) => onChange({ clearMetadata: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <div>
            <span className="block text-xs font-semibold text-slate-800">不要メタデータの削除</span>
            <span className="block text-[11px] text-slate-500 mt-0.5">
              Title / Author / Subject / Creator / Producer 等の作成者情報を消去
            </span>
          </div>
        </label>

        <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 bg-slate-50/60 cursor-pointer hover:bg-slate-50">
          <input
            type="checkbox"
            checked={config.useObjectStreams}
            onChange={(e) => onChange({ useObjectStreams: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <div>
            <span className="block text-xs font-semibold text-slate-800">オブジェクトストリーム圧縮</span>
            <span className="block text-[11px] text-slate-500 mt-0.5">
              PDF内部構造を圧縮保存（テキスト選択を維持したまま軽量化）
            </span>
          </div>
        </label>
      </div>

      <div
        className={`rounded-xl border p-3.5 space-y-3 transition-colors ${
          config.strongCompress
            ? 'bg-amber-50/60 border-amber-300'
            : 'bg-slate-50/50 border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.strongCompress}
              onChange={(e) => onChange({ strongCompress: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            <span className="text-xs font-bold text-slate-900">
              スキャン書類向け・強圧縮モード（既存PDFページを再画像化して大幅圧縮）
            </span>
          </label>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
            重いスキャンPDFに有効
          </span>
        </div>

        {config.strongCompress && (
          <div className="space-y-3">
            <div className="rounded-lg bg-amber-100/80 border border-amber-300 px-3 py-2 flex items-start gap-2 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                ※ ページを画像化して再圧縮するため、出力PDFのテキスト選択・検索ができなくなります（スキャン書類・領収書向け）
              </span>
            </div>

            <div className="space-y-1 max-w-sm">
              <label className="block text-xs font-medium text-slate-700">
                強圧縮のレンダリング解像度
              </label>
              <select
                value={config.strongCompressDpi}
                onChange={(e) =>
                  onChange({ strongCompressDpi: Number(e.target.value) as StrongCompressDpi })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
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

      <div className="rounded-lg border border-slate-200 p-3.5 space-y-3 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.compressImages}
              onChange={(e) => onChange({ compressImages: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs font-semibold text-slate-800">
              追加画像のリサイズ＆JPEG圧縮品質（JPG / PNGおよび強圧縮モード共通）
            </span>
          </label>
          <span className="text-[11px] text-slate-500">現在の追加画像：{imageCount} 枚</span>
        </div>

        {(config.compressImages || config.strongCompress) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600">
                追加画像の最大幅リサイズ（アスペクト比維持）
              </label>
              <select
                value={config.maxImageWidth}
                disabled={!config.compressImages}
                onChange={(e) => onChange({ maxImageWidth: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-50"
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
                <span className="font-medium text-slate-600">JPEG圧縮品質</span>
                <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                  {config.jpegQuality.toFixed(2)} ({Math.round(config.jpegQuality * 100)}%)
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={0.95}
                step={0.05}
                value={config.jpegQuality}
                onChange={(e) => onChange({ jpegQuality: Number(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>0.50（高圧縮・軽量）</span>
                <span>0.95（高画質）</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {lastResult && (
        <div className="rounded-lg bg-emerald-50/80 border border-emerald-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-emerald-900">直近のファイルサイズ変化：</span>
          <span className="font-mono font-semibold text-emerald-800">
            {formatBytes(lastResult.originalTotalBytes)} → {formatBytes(lastResult.outputBytes)}（
            {lastResult.reductionPercent >= 0
              ? `削減率 ${lastResult.reductionPercent.toFixed(1)}%`
              : `変化 +${Math.abs(lastResult.reductionPercent).toFixed(1)}%`}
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
  return (
    <div className="p-4 space-y-4 text-sm">
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          透かし文字（定型ワンクリック選択 または 自由入力）
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {WATERMARK_PRESETS.map((word) => {
            const active = config.text === word;
            return (
              <button
                key={word}
                type="button"
                onClick={() => onChange({ text: word })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {word}
              </button>
            );
          })}
          <input
            type="text"
            value={config.text}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="任意の透かし文字を入力（例: 見積用・複製禁止）"
            maxLength={30}
            className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">配置位置</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ placement: 'center-diagonal' })}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                config.placement === 'center-diagonal'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              中央斜め45°
            </button>
            <button
              type="button"
              onClick={() => onChange({ placement: 'top-right' })}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                config.placement === 'top-right'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              右上スタンプ
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">スタンプ色</label>
          <div className="flex items-center gap-1.5">
            {WATERMARK_COLORS.map((c) => {
              const active = config.color === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => onChange({ color: c.value })}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${c.dotClass}`} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">透明度（濃さ）</span>
            <span className="font-mono font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
              {Math.round(config.opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={0.5}
            step={0.05}
            value={config.opacity}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
            className="w-full accent-rose-600 cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>10%（薄め）</span>
            <span>50%（濃いめ）</span>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        ※ フォント直接埋め込みではなくCanvas透過PNGの1オブジェクト共有方式のため、日本語透かしでも増加容量は十数KB程度に抑えられます。
      </p>
    </div>
  );
};

export const RenameBlockBody: React.FC<{
  config: RenameBlockConfig;
  fallbackBaseName: string;
  onChange: (patch: Partial<RenameBlockConfig>) => void;
}> = ({ config, fallbackBaseName, onChange }) => {
  const livePreview = generateOutputFileName(config, fallbackBaseName, new Date());

  return (
    <div className="p-4 space-y-4 text-sm">
      <label className="inline-flex items-center gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={config.addDatePrefix}
          onChange={(e) => onChange({ addDatePrefix: e.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        <span className="text-xs font-semibold text-slate-800">
          今日の日付プレフィックス（YYYYMMDD_）を先頭に自動付与する
        </span>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600">接頭辞（プレフィックス・任意）</label>
          <input
            type="text"
            value={config.prefix}
            onChange={(e) => onChange({ prefix: e.target.value })}
            placeholder="例: 株式会社サンプル"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600">ベース名（書類タイトル）</label>
          <input
            type="text"
            value={config.baseName}
            onChange={(e) => onChange({ baseName: e.target.value })}
            placeholder={`空欄時: ${fallbackBaseName}`}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-600">接尾辞（サフィックス・任意）</label>
          <input
            type="text"
            value={config.suffix}
            onChange={(e) => onChange({ suffix: e.target.value })}
            placeholder="例: 提出用"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-indigo-900">出力ファイル名プレビュー</span>
        <code className="text-sm font-bold text-indigo-700 bg-white px-3 py-1 rounded-lg border border-indigo-100 break-all">
          {livePreview}
        </code>
      </div>
    </div>
  );
};