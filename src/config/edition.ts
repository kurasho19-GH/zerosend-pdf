/**
 * Zero Send PDF エディション設定
 * - 通常ビルド（npm run build）: 無料Web版（IS_PRO_EDITION = false）
 * - Proビルド（npm run build:pro）: 単一HTML・完全オフラインPro版（IS_PRO_EDITION = true）
 */
export const IS_PRO_EDITION = import.meta.env.VITE_EDITION === 'pro';

/** アプリ表示名 */
export const APP_NAME = IS_PRO_EDITION ? 'Zero Send PDF Pro' : 'Zero Send PDF';

/**
 * BOOTH 等の Pro版（単一HTML・買い切りパッケージ）販売ページURL
 * ※ 出品公開後に実際の商品ページURLへ差し替えてください（空文字の場合は「販売ページ準備中」表示になります）
 */
export const PRO_STORE_URL = 'https://kurasho-works.booth.pm/items/9320354';

/** 有効な販売URLが設定されているか判定 */
export function hasProStoreUrl(): boolean {
  return /^https?:\/\//i.test(PRO_STORE_URL.trim());
}