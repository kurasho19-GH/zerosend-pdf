import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { strToU8, zipSync } from 'fflate';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const pkgJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkgJson.version || '1.0.0';

const proHtmlPath = path.join(rootDir, 'dist-pro', 'ZeroSendPDF-Pro.html');
if (!fs.existsSync(proHtmlPath)) {
  console.error('エラー: dist-pro/ZeroSendPDF-Pro.html が見つかりません。先に npm run build:pro を実行してください。');
  process.exit(1);
}

const proHtmlBytes = new Uint8Array(fs.readFileSync(proHtmlPath));

/** 同梱ドキュメント①：ブラウザで読めてPDF印刷もできる使い方マニュアルHTML */
const manualHtml = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Zero Send PDF Pro v${version}｜はじめに（使い方マニュアル）</title>
  <style>
    :root {
      --ink: #0f172a;
      --muted: #475569;
      --line: #cbd5e1;
      --surface: #f8fafc;
      --accent: #1d4ed8;
      --ok: #047857;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Hiragino Kaku Gothic ProN", "Hiragino Sans", "BIZ UDPGothic", "Meiryo", system-ui, sans-serif;
      color: var(--ink);
      background: var(--surface);
      line-height: 1.75;
      font-size: 14px;
    }
    .page {
      max-width: 820px;
      margin: 32px auto;
      background: #ffffff;
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 40px 44px;
    }
    header {
      border-bottom: 2px solid var(--ink);
      padding-bottom: 18px;
      margin-bottom: 28px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      flex-wrap: wrap;
    }
    h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
    .meta { font-size: 12px; color: var(--muted); }
    .print-btn {
      padding: 8px 14px;
      border-radius: 8px;
      border: 1px solid var(--line);
      background: #fff;
      color: var(--ink);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .print-btn:hover { background: var(--surface); }
    h2 {
      font-size: 16px;
      margin: 28px 0 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid var(--line);
      color: var(--ink);
    }
    h3 { font-size: 14px; margin: 16px 0 6px; color: var(--accent); }
    p { margin: 0 0 10px; }
    ul, ol { margin: 0 0 12px; padding-left: 22px; }
    li { margin-bottom: 6px; }
    .notice {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      border-radius: 8px;
      padding: 12px 16px;
      font-size: 13px;
      margin: 16px 0;
    }
    .flow {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin: 14px 0 20px;
    }
    .step {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 14px;
      background: var(--surface);
    }
    .step .step-num {
      display: inline-block;
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
      font-weight: 700;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 4px;
      margin-bottom: 6px;
    }
    .step strong { display: block; font-size: 13px; margin-bottom: 4px; }
    .step > span:not(.step-num) { display: block; font-size: 12px; color: var(--muted); }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0 16px;
      font-size: 13px;
    }
    th, td {
      border: 1px solid var(--line);
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    th { background: var(--surface); font-weight: 700; width: 28%; }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      background: #f1f5f9;
      padding: 2px 5px;
      border-radius: 4px;
      font-size: 12px;
    }
    footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
      font-size: 12px;
      color: var(--muted);
    }
    @media (max-width: 640px) {
      .page { margin: 0; border: none; border-radius: 0; padding: 24px 18px; }
      .flow { grid-template-columns: 1fr; }
    }
    @media print {
      body { background: #fff; }
      .page { margin: 0; border: none; padding: 0; max-width: none; }
      .print-btn { display: none; }
    }
  </style>
</head>
<body>
  <div class="page">
    <header>
      <div>
        <h1>Zero Send PDF Pro — はじめに（使い方マニュアル）</h1>
        <div class="meta">Version ${version} ｜ 完全オフライン・単一HTMLローカルパッケージ</div>
      </div>
      <button type="button" class="print-btn" onclick="window.print()">PDF保存 / 印刷</button>
    </header>

    <p>このたびは <strong>Zero Send PDF Pro</strong> をお買い上げいただき誠にありがとうございます。本製品は外部サーバーとの通信を一切行わず、お使いのパソコンのブラウザ内だけで完結する業務向けPDF一括処理ツールです。</p>

    <div class="notice">
      <strong>完全オフライン動作保証：</strong> インストール作業は不要です。解凍したフォルダ内の <code>ZeroSendPDF-Pro.html</code> をダブルクリックするだけで起動し、Wi-Fiを切った機内モードや社内ネット制限環境でも全機能が動作します。
    </div>

    <h2>1. 起動と基本の3ステップ</h2>
    <div class="flow">
      <div class="step">
        <span class="step-num">STEP 1</span>
        <strong>ファイルを投入</strong>
        <span>処理したいPDFやJPG/PNG画像をドラッグ＆ドロップ。順番変更やファイル単位の90°回転も可能です。</span>
      </div>
      <div class="step">
        <span class="step-num">STEP 2</span>
        <strong>パイプラインを設定</strong>
        <span>結合・整理・軽量化・文字透かし・画像スタンプ・リネームから必要な処理だけONにして調整します。</span>
      </div>
      <div class="step">
        <span class="step-num">STEP 3</span>
        <strong>実行・確認・保存</strong>
        <span>右ペインの「実行」（<code>Ctrl+Enter</code>）で生成し、プレビューや一覧を確認してからローカルへ保存します。</span>
      </div>
    </div>

    <h2>2. Pro版限定機能の使い方</h2>

    <h3>① 画像スタンプ（社印・角印・電子印鑑）の押印</h3>
    <ol>
      <li>左ペイン「2. パイプライン設定」の <strong>「画像スタンプ（電子印鑑・社印）」</strong> をONにします。</li>
      <li>透過PNG または JPG の印影画像を選択します（背景が透明なPNGがおすすめです）。</li>
      <li>配置プリセット（右下・右上・左下・左上・中央）、対象ページ（1ページ目のみ／最終ページのみ／全ページ）、幅（mm）・不透明度・XY微調整を設定します。</li>
      <li>目安：一般的な認印は <code>10〜12mm</code>、法人の角印は <code>21〜24mm</code> 程度が自然です。</li>
    </ol>

    <h3>② 複数PDFの個別一括処理 ＆ ZIPまとめて保存</h3>
    <ol>
      <li>複数のPDFファイルを投入し、共通で適用したい処理（例：社印スタンプ＋軽量化＋日付リネーム）をONにします。</li>
      <li>右ペイン「3. 実行 ＆ プレビュー・保存」の上部で出力モードを <strong>「個別一括ZIP」</strong> に切り替えます。</li>
      <li>「個別一括処理を実行（ZIP生成）」を押すと、結合せずに1ファイルずつ処理されたPDFが1つのZIPにまとまり、ワンクリックで保存できます。</li>
    </ol>

    <h3>③ マイプリセット無制限保存 ＆ JSONチーム共有</h3>
    <ul>
      <li>よく使う処理手順（例：「月末請求書送付用」「契約書控えスタンプ用」）を上限なしで保存し、1クリックで呼び出せます。</li>
      <li><strong>「JSON書き出し」</strong> で設定ファイルを保存すれば、別PCへの移行やチームメンバーへの設定配布（<strong>「JSON読み込み」</strong>）も簡単です。</li>
    </ul>

    <h2>3. 推奨動作環境・よくある質問</h2>
    <table>
      <tr>
        <th>対応OS / ブラウザ</th>
        <td>Windows 10 / 11、macOS（Google Chrome / Microsoft Edge / Safari / Firefox 最新版）</td>
      </tr>
      <tr>
        <th>プリセットの保存場所</th>
        <td>ブラウザのローカル領域（<code>localStorage</code>）に保存されます。HTMLファイルの保存場所を移動した場合は、事前に「JSON書き出し」でバックアップしておくと確実に引き継げます。</td>
      </tr>
      <tr>
        <th>パスワード付きPDF</th>
        <td>暗号化・パスワード保護されたPDFは仕様上読み込めません。事前にパスワード解除を行ってから投入してください。</td>
      </tr>
      <tr>
        <th>処理後の誤操作防止</th>
        <td>「一括クリア」「初期設定に戻す」「プリセット削除」は右下の通知からすぐに <strong>「元に戻す（Undo）」</strong> が可能です。</td>
      </tr>
    </table>

    <footer>
      Zero Send PDF Pro v${version} ｜ 詳細は同梱の <code>利用規約・ライセンス.txt</code> をご確認ください。
    </footer>
  </div>
</body>
</html>
`;

/** 同梱ドキュメント②：利用規約・ライセンス.txt */
const licenseTxt = `================================================================
Zero Send PDF Pro (v${version}) 利用規約・ライセンス
================================================================

このたびは Zero Send PDF Pro をお買い上げいただき誠にありがとうございます。
本パッケージ（ZeroSendPDF-Pro.html および同梱ドキュメント一式）をご利用いただく前に、
以下の利用規約・ライセンス条件をご確認ください。

----------------------------------------------------------------
1. 利用許諾（商用利用・法人利用について）
----------------------------------------------------------------
・個人利用および法人・事業者の商用業務（請求書・契約書・社内資料等の処理）において、
  追加費用なしで永続的にご利用いただけます。
・購入者ご本人が管理する複数のPC（自宅PC・職場PC等）へコピーして利用することが可能です。
・法人・チームでの複数名利用の場合は、利用人数分のライセンスをご購入ください。

----------------------------------------------------------------
2. 禁止事項
----------------------------------------------------------------
・本パッケージおよび収録ファイル（ZeroSendPDF-Pro.html 等）の全部または一部を、
  第三者へ再配布・転売・貸与・譲渡・公開（社内イントラネットやWeb上での不特定多数への
  公開配布を含む）する行為を禁止します。
・著作権表示やライセンス表記を意図的に削除・改変して再配布する行為を禁止します。

----------------------------------------------------------------
3. プライバシーおよび完全オフライン動作について
----------------------------------------------------------------
・本アプリはすべてのPDF・画像処理をユーザーのブラウザメモリ内（ローカル環境）のみで
  実行します。ファイル内容や入力情報が外部サーバーへ送信されることはありません。
・インターネット接続を遮断したオフライン環境（機内モード等）でも動作します。

----------------------------------------------------------------
4. 免責事項
----------------------------------------------------------------
・本アプリは現状有姿で提供されます。生成されたPDFファイルは必ずプレビュー等で
  内容（ページ順・回転・透かし・スタンプ位置・文字視認性等）をご確認のうえ、
  取引先への提出や保管を行ってください。
・本アプリの利用または利用不能により生じた直接的・間接的な損害（データ損失、
  誤送信、業務遅延等）について、制作者は一切の責任を負いかねます。
・原本PDFファイルは必ずバックアップを残した状態で処理を行ってください。

----------------------------------------------------------------
5. 推奨動作環境
----------------------------------------------------------------
・OS：Windows 10 / 11、macOS
・ブラウザ：Google Chrome / Microsoft Edge / Safari / Firefox の各最新版
  ※ ブラウザのプライベートモードや設定により localStorage が無効な場合、
     プリセット保存機能が制限されることがあります。

================================================================
Zero Send PDF Pro v${version}
================================================================
`;

const folderName = `ZeroSendPDF-Pro_v${version}`;
const zipEntries = {
  [`${folderName}/ZeroSendPDF-Pro.html`]: proHtmlBytes,
  [`${folderName}/はじめに（使い方マニュアル）.html`]: strToU8(manualHtml),
  [`${folderName}/利用規約・ライセンス.txt`]: strToU8(licenseTxt),
};

const zipBytes = zipSync(zipEntries, { level: 6 });

const outDir = path.join(rootDir, 'dist-package');
fs.mkdirSync(outDir, { recursive: true });
const outZipPath = path.join(outDir, `${folderName}.zip`);
fs.writeFileSync(outZipPath, zipBytes);

const sizeKb = (zipBytes.length / 1024).toFixed(1);
console.log(`BOOTH販売用パッケージを生成しました:`);
console.log(`  出力先: ${outZipPath}`);
console.log(`  サイズ: ${sizeKb} KB (${zipBytes.length.toLocaleString()} bytes)`);
console.log(`  収録数: ${Object.keys(zipEntries).length} ファイル`);
for (const entryName of Object.keys(zipEntries)) {
  console.log(`    - ${entryName}`);
}