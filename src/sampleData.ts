import { PDFDocument } from 'pdf-lib';
import { releaseCanvas } from './engine/pdfjsService';

const JP_FONT =
  '"Hiragino Kaku Gothic ProN", "Hiragino Sans", "BIZ UDPGothic", "Meiryo", system-ui, sans-serif';

/** Canvasで自然な日本語書類ページを描画してPNGバイト列を返す（外部フォント不要） */
async function renderJapaneseDocPageToPng(
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  width = 1240,
  height = 1754
): Promise<Uint8Array> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    drawFn(ctx, width, height);
  }
  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b ?? new Blob()), 'image/png');
  });
  releaseCanvas(canvas);
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * テスト・初回体験用に自然な日本語文面の3ページ請求書PDFと高解像度領収書PNGをメモリ生成する
 */
export async function generateSampleFiles(): Promise<File[]> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('2026年11月度 御請求書一式');
  pdfDoc.setAuthor('Zero Send サンプル経理システム');
  pdfDoc.setSubject('月次請求書類');
  pdfDoc.setCreator('Legacy Scan Exporter');
  pdfDoc.setProducer('Unoptimized Office PDF');

  // 1ページ目：御請求書（鑑）
  const p1Bytes = await renderJapaneseDocPageToPng((ctx, w) => {
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(80, 90, w - 160, 110);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold 52px ${JP_FONT}`;
    ctx.fillText('御 請 求 書', 120, 163);
    ctx.font = `28px ${JP_FONT}`;
    ctx.fillText('請求番号：INV-202611-042  |  発行日：2026年11月27日', 500, 160);

    ctx.fillStyle = '#0F172A';
    ctx.font = `bold 40px ${JP_FONT}`;
    ctx.fillText('株式会社サンプル商事 御中', 90, 290);

    ctx.fillStyle = '#334155';
    ctx.font = `28px ${JP_FONT}`;
    ctx.fillText('下記の通りご請求申し上げます。', 90, 350);

    ctx.fillStyle = '#EFF6FF';
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 4;
    ctx.fillRect(90, 400, 720, 130);
    ctx.strokeRect(90, 400, 720, 130);
    ctx.fillStyle = '#1E3A8A';
    ctx.font = `bold 48px ${JP_FONT}`;
    ctx.fillText('ご請求金額： ¥ 165,000 -（税込）', 125, 482);

    // 明細サマリー表
    const rows = [
      ['品目・作業内容', '数量', '単価', '金額（税抜）'],
      ['Webシステム改修・UI設計業務（11月度）', '1 式', '¥120,000', '¥120,000'],
      ['保守運用およびドキュメント作成一式', '1 式', '¥30,000', '¥30,000'],
      ['消費税（10%）', '-', '-', '¥15,000'],
    ];
    rows.forEach((cols, idx) => {
      const y = 600 + idx * 86;
      ctx.fillStyle = idx === 0 ? '#E2E8F0' : idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillRect(90, y, w - 180, 86);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(90, y, w - 180, 86);
      ctx.fillStyle = '#1E293B';
      ctx.font = `${idx === 0 ? 'bold ' : ''}28px ${JP_FONT}`;
      ctx.fillText(cols[0], 115, y + 52);
      ctx.fillText(cols[1], 740, y + 52);
      ctx.fillText(cols[2], 860, y + 52);
      ctx.fillText(cols[3], 1010, y + 52);
    });

    ctx.fillStyle = '#64748B';
    ctx.font = `26px ${JP_FONT}`;
    ctx.fillText('お振込期限：2026年12月31日  /  1 / 3 ページ', 90, 1620);
  });

  // 2ページ目：不要な送付メモ・白紙想定ページ（サムネイル除外テスト用）
  const p2Bytes = await renderJapaneseDocPageToPng((ctx, w, h) => {
    ctx.strokeStyle = '#94A3B8';
    ctx.setLineDash([16, 12]);
    ctx.lineWidth = 4;
    ctx.strokeRect(110, 140, w - 220, h - 280);
    ctx.setLineDash([]);

    ctx.fillStyle = '#64748B';
    ctx.font = `bold 44px ${JP_FONT}`;
    ctx.fillText('【社内スキャン用 仕切りメモ（不要ページ）】', 190, 760);
    ctx.font = `32px ${JP_FONT}`;
    ctx.fillText('「PDF結合・ページ整理」のサムネイル整理を開いて、', 210, 840);
    ctx.fillText('この2ページ目をクリックして除外してみてください！', 240, 900);
    ctx.fillText('2 / 3 ページ', 540, 1550);
  });

  // 3ページ目：作業内訳明細書
  const p3Bytes = await renderJapaneseDocPageToPng((ctx, w) => {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(80, 90, w - 160, 95);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold 44px ${JP_FONT}`;
    ctx.fillText('作業内訳明細書（2026年11月度）', 120, 152);

    for (let i = 1; i <= 6; i++) {
      const y = 240 + (i - 1) * 150;
      ctx.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
      ctx.fillRect(90, y, w - 180, 125);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.strokeRect(90, y, w - 180, 125);

      ctx.fillStyle = '#1E293B';
      ctx.font = `bold 28px ${JP_FONT}`;
      ctx.fillText(`第${i}週 作業項目：画面設計・PDF処理モジュール検証・品質確認`, 115, y + 50);
      ctx.fillStyle = '#475569';
      ctx.font = `24px ${JP_FONT}`;
      ctx.fillText('稼働実績：8.0 時間  |  検収ステータス：完了', 115, y + 95);
    }

    ctx.fillStyle = '#64748B';
    ctx.font = `26px ${JP_FONT}`;
    ctx.fillText('以上、ご確認のほどよろしくお願いいたします。  /  3 / 3 ページ', 90, 1620);
  });

  for (const pagePng of [p1Bytes, p2Bytes, p3Bytes]) {
    const embedded = await pdfDoc.embedPng(pagePng);
    const page = pdfDoc.addPage([595.28, 841.89]);
    page.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }

  const pdfBytes = await pdfDoc.save({ useObjectStreams: false });
  const samplePdfFile = new File([pdfBytes], '取引先A_御請求書一式.pdf', {
    type: 'application/pdf',
  });

  // 2つ目のファイル：高解像度領収書スキャンPNG（2200x1500px）
  const receiptCanvas = document.createElement('canvas');
  receiptCanvas.width = 2200;
  receiptCanvas.height = 1500;
  const rCtx = receiptCanvas.getContext('2d');
  if (rCtx) {
    const grad = rCtx.createLinearGradient(0, 0, 2200, 1500);
    grad.addColorStop(0, '#F8FAFC');
    grad.addColorStop(1, '#E2E8F0');
    rCtx.fillStyle = grad;
    rCtx.fillRect(0, 0, 2200, 1500);

    rCtx.fillStyle = '#FFFFFF';
    rCtx.strokeStyle = '#94A3B8';
    rCtx.lineWidth = 6;
    rCtx.fillRect(140, 120, 1920, 1260);
    rCtx.strokeRect(140, 120, 1920, 1260);

    rCtx.fillStyle = '#1E3A8A';
    rCtx.fillRect(140, 120, 1920, 180);

    rCtx.fillStyle = '#FFFFFF';
    rCtx.font = `bold 64px ${JP_FONT}`;
    rCtx.fillText('領 収 書（立替経費スキャン画像サンプル）', 210, 232);

    rCtx.fillStyle = '#1E293B';
    rCtx.font = `bold 76px ${JP_FONT}`;
    rCtx.fillText('金額： ¥ 24,800 - （税込）', 220, 480);

    rCtx.fillStyle = '#475569';
    rCtx.font = `44px ${JP_FONT}`;
    rCtx.fillText('但し：打ち合わせ交通費・技術書籍代として（2200×1500px PNG）', 220, 600);
    rCtx.fillText('ファイルカードの「90°回転」や軽量化圧縮もお試しいただけます。', 220, 690);

    rCtx.strokeStyle = '#DC2626';
    rCtx.lineWidth = 8;
    rCtx.beginPath();
    rCtx.arc(1780, 520, 95, 0, Math.PI * 2);
    rCtx.stroke();
    rCtx.fillStyle = '#DC2626';
    rCtx.font = `bold 42px ${JP_FONT}`;
    rCtx.fillText('領収済', 1716, 535);

    for (let i = 0; i < 4500; i++) {
      const rx = (i * 487) % 2200;
      const ry = (i * 313) % 1500;
      rCtx.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.04)' : 'rgba(59,130,246,0.04)';
      rCtx.fillRect(rx, ry, 5, 5);
    }
  }

  const pngBlob = await new Promise<Blob>((resolve) => {
    receiptCanvas.toBlob((b) => resolve(b ?? new Blob()), 'image/png');
  });
  releaseCanvas(receiptCanvas);
  const sampleImageFile = new File([pngBlob], '立替経費_領収書スキャン.png', {
    type: 'image/png',
  });

  return [samplePdfFile, sampleImageFile];
}