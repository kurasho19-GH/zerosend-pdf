import type { PDFDocument } from 'pdf-lib';

/** 入力ファイルの種別 */
export type InputFileKind = 'pdf' | 'image';

/** 入力ファイルの読み込みエラー種別 */
export type InputFileErrorType = 'encrypted' | 'corrupted' | 'unsupported';

/** 回転角度（時計回り） */
export type RotationAngle = 0 | 90 | 180 | 270;

/** 入力ファイル1件分のデータ構造 */
export interface InputFileItem {
  id: string;
  name: string;
  size: number;
  kind: InputFileKind;
  mimeType: string;
  pageCount: number;
  bytes: Uint8Array;
  /** ファイル単位の個別回転角度（0 / 90 / 180 / 270） */
  rotation: RotationAngle;
  error?: {
    type: InputFileErrorType;
    message: string;
  };
}

/** ページ指定モード：除外するか、指定ページだけ残す（抽出）か */
export type PageFilterMode = 'exclude' | 'extract';

/** ブロックA：PDF結合＆ページ整理の設定 */
export interface MergeBlockConfig {
  /** 除外モード or 抽出モード */
  filterMode: PageFilterMode;
  /** カンマ・ハイフン区切りの対象ページ番号指定（結合後の通し番号 例: "1, 3-5"） */
  pageNumbers: string;
  /** 全ページへの追加一括回転角度 */
  rotation: RotationAngle;
}

/** スキャン強圧縮時の解像度（DPI相当） */
export type StrongCompressDpi = 100 | 150 | 200;

/** ブロックB：軽量化・最適化の設定 */
export interface OptimizeBlockConfig {
  /** Title, Author等の不要メタデータを削除するか */
  clearMetadata: boolean;
  /** オブジェクトストリーム圧縮を有効化するか */
  useObjectStreams: boolean;
  /** 入力画像のリサイズ＆JPEG品質圧縮を行うか */
  compressImages: boolean;
  /** 画像の最大幅（px） */
  maxImageWidth: number;
  /** JPEG品質（0.5〜0.95） */
  jpegQuality: number;
  /** スキャン書類向け・強圧縮モード（全ページCanvas画像化再圧縮） */
  strongCompress: boolean;
  /** 強圧縮時のレンダリング解像度（DPI相当） */
  strongCompressDpi: StrongCompressDpi;
}

/** 透かしの配置スタイル */
export type WatermarkPlacement = 'center-diagonal' | 'top-right';

/** 透かしのカラー */
export type WatermarkColor = 'red' | 'gray' | 'blue';

/** ブロックD：文字透かし挿入の設定 */
export interface WatermarkBlockConfig {
  /** 透かし文字列（例: 社外秘 / 控え / COPY / CONFIDENTIAL） */
  text: string;
  /** 配置（中央斜め45° / 右上スタンプ） */
  placement: WatermarkPlacement;
  /** 透明度（0.10〜0.50） */
  opacity: number;
  /** 色（赤 / グレー / 青） */
  color: WatermarkColor;
}

/** ブロックC：ルール一括リネームの設定 */
export interface RenameBlockConfig {
  /** YYYYMMDD_ の日付プレフィックスを自動付与するか */
  addDatePrefix: boolean;
  /** 任意の接頭辞（プレフィックス） */
  prefix: string;
  /** ベース名 */
  baseName: string;
  /** 任意の接尾辞（サフィックス） */
  suffix: string;
}

/** 画像スタンプの配置基準位置 */
export type StampAnchor = 'bottom-right' | 'top-right' | 'bottom-left' | 'top-left' | 'center';

/** 画像スタンプの押印対象ページ */
export type StampTargetPages = 'all' | 'first' | 'last';

/** Pro限定：画像スタンプ（社印・角印・電子印鑑）の設定 */
export interface ImageStampBlockConfig {
  /** 読み込んだPNG/JPG画像のデータURL */
  imageDataUrl: string;
  /** 表示用ファイル名 */
  imageFileName: string;
  /** 配置基準位置 */
  anchor: StampAnchor;
  /** 横位置微調整（mm、右方向がプラス） */
  offsetXMm: number;
  /** 縦位置微調整（mm、上方向がプラス） */
  offsetYMm: number;
  /** スタンプ幅（mm） */
  widthMm: number;
  /** 不透明度（0.10〜1.00） */
  opacity: number;
  /** 対象ページ（全ページ／1ページ目のみ／最終ページのみ） */
  targetPages: StampTargetPages;
}

/** 出力モード（1つに結合 / 個別処理してZIP一括保存） */
export type BatchOutputMode = 'merge' | 'individual-zip';

/** 個別一括処理の1ファイル分サマリー */
export interface BatchItemSummary {
  sourceName: string;
  outputFileName: string;
  originalBytes: number;
  outputBytes: number;
  pageCount: number;
}

/** 個別一括ZIP処理の完了結果 */
export interface BatchPipelineResult {
  zipBytes: Uint8Array;
  zipFileName: string;
  items: BatchItemSummary[];
  totalOriginalBytes: number;
  totalOutputBytes: number;
  reductionPercent: number;
  durationMs: number;
}

/** ブロック種別識別子 */
export type BlockType = 'merge' | 'optimize' | 'watermark' | 'imageStamp' | 'rename';

/** JSONシリアライズ可能なパイプライン・ブロック構成アイテム */
export type PipelineBlockItem =
  | { id: string; type: 'merge'; enabled: boolean; config: MergeBlockConfig }
  | { id: string; type: 'optimize'; enabled: boolean; config: OptimizeBlockConfig }
  | { id: string; type: 'watermark'; enabled: boolean; config: WatermarkBlockConfig }
  | { id: string; type: 'imageStamp'; enabled: boolean; config: ImageStampBlockConfig }
  | { id: string; type: 'rename'; enabled: boolean; config: RenameBlockConfig };

/** localStorage 用の現在状態プリセット構造 */
export interface PipelinePreset {
  version: 2;
  name?: string;
  updatedAt: string;
  blocks: PipelineBlockItem[];
}

/** 無料版で最大3枠保存できる名前付きプリセット */
export interface NamedPipelinePreset {
  id: string;
  name: string;
  updatedAt: string;
  blocks: PipelineBlockItem[];
}

/** 結合後の各ページの由来情報 */
export interface ResolvedPageDescriptor {
  sourceFileId: string;
  sourceKind: InputFileKind;
  sourcePageIndex: number;
  /** ファイル個別回転＋ブロックA一括回転の合算角度 */
  rotation: RotationAngle;
}

/** パイプライン実行時に各ブロック間で受け渡すコンテキスト */
export interface PipelineContext {
  inputFiles: InputFileItem[];
  workingImageBuffers: Map<string, { bytes: Uint8Array; mimeType: 'image/jpeg' | 'image/png' }>;
  pdfDoc: PDFDocument | null;
  resolvedPages: ResolvedPageDescriptor[] | null;
  outputFileName: string;
  saveOptions: {
    useObjectStreams: boolean;
  };
  clearMetadataRequested: boolean;
  /** ブロックBがブロックAより前に置かれていた場合の遅延強圧縮予約 */
  pendingStrongCompress: {
    dpi: StrongCompressDpi;
    jpegQuality: number;
  } | null;
  meta: {
    originalTotalBytes: number;
    outputBytes: number;
    finalPageCount: number;
    startedAt: number;
    durationMs: number;
    logs: string[];
  };
}

/** 進捗通知ペイロード */
export interface PipelineProgress {
  currentStep: number;
  totalSteps: number;
  stepLabel: string;
  percentage: number;
}

/** 各処理ブロックが実装する共通インターフェース */
export interface PipelineBlock<TConfig = unknown> {
  readonly type: BlockType;
  readonly stepLabel: string;
  execute(
    context: PipelineContext,
    config: TConfig,
    onSubProgress?: (detail: string) => void
  ): Promise<void>;
}

/** パイプライン完了結果 */
export interface PipelineResult {
  pdfBytes: Uint8Array;
  outputFileName: string;
  originalTotalBytes: number;
  outputBytes: number;
  reductionPercent: number;
  finalPageCount: number;
  durationMs: number;
  logs: string[];
}

/** ユーザー向けに日本語でそのまま表示可能なパイプラインエラー */
export class PipelineUserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PipelineUserError';
  }
}