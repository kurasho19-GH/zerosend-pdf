/**
 * アフィリエイトPR枠全体の表示フラグ
 * ※ 後日 A8.net / もしもアフィリエイト等の審査通過URLへ差し替えた際に true へ戻してください
 */
export const AFFILIATE_SECTION_ENABLED = false;

export type AffiliateIconType = 'scanner' | 'accounting' | 'security';

export interface AffiliateItem {
  id: string;
  /** 個別アイテムの有効/無効フラグ（本番提携URLを設定したものだけ true にする） */
  enabled: boolean;
  category: string;
  title: string;
  description: string;
  ctaLabel: string;
  /** 審査通過後に差し替えるアフィリエイトURL */
  url: string;
  iconType: AffiliateIconType;
}

/** 仮URL（example.com等）のまま誤公開されないための判定ヘルパー */
export function isSafeProductionAffiliateUrl(url: string): boolean {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  return !/^https?:\/\/(www\.)?example\.(com|org|net)(\/|$)/i.test(url);
}

/**
 * 事務担当者・フリーランス向けの関連ツール紹介データ
 * ※ 現在は仮URLのためすべて enabled: false（一時非表示）としています
 */
export const AFFILIATE_ITEMS: AffiliateItem[] = [
  {
    id: 'aff-scanner',
    enabled: false,
    category: '書類デジタル化・高速スキャナー',
    title: '領収書・請求書の束をワンプッシュで両面PDF化「高速ドキュメントスキャナー」',
    description:
      '毎月の紙の領収書や契約書をまとめて高速スキャン。Zero Send PDFの強圧縮・一括リネームと組み合わせることで月末の書類整理が数分で完了します。',
    ctaLabel: '詳細を見る',
    url: 'https://example.com/scanner',
    iconType: 'scanner',
  },
  {
    id: 'aff-accounting',
    enabled: false,
    category: 'クラウド請求書・確定申告効率化',
    title: 'インボイス制度・電子帳簿保存法に対応「クラウド請求書・会計ソフト」',
    description:
      '請求書の作成から入金消込、確定申告・月次決算までを一元管理。PDF出力した証憑の保管・検索もスムーズに行えます。',
    ctaLabel: '無料で試してみる',
    url: 'https://example.com/accounting',
    iconType: 'accounting',
  },
  {
    id: 'aff-security',
    enabled: false,
    category: 'ローカル保管・セキュリティ対策',
    title: '重要書類のオフライン保管に「ハードウェア暗号化対応ポータブルSSD」',
    description:
      'クラウドに上げたくない契約書原本や税務控えPDFを、パスワードロック付き高速SSDで安全にローカルバックアップできます。',
    ctaLabel: '製品ページを見る',
    url: 'https://example.com/security-ssd',
    iconType: 'security',
  },
];