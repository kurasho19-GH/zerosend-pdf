/**
 * PDF連続処理パイプライン用 テストファイル一式（計7ファイル）自動生成スクリプト
 *
 * 生成先: <プロジェクトルート>/test-samples/
 * 実行方法: node scripts/generate-test-pdfs.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PDFDocument, PageSizes, StandardFonts, rgb } from 'pdf-lib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const outputDir = path.join(projectRoot, 'test-samples');

/**
 * ページ中央に大きくテキストを描画するヘルパー関数
 * @param {import('pdf-lib').PDFPage} page
 * @param {import('pdf-lib').PDFFont} font
 * @param {string} text
 * @param {number} fontSize
 */
function drawCenteredText(page, font, text, fontSize = 28) {
  const { width, height } = page.getSize();
  const textWidth = font.widthOfTextAtSize(text, fontSize);
  const textHeight = font.heightAtSize(fontSize);

  // 外枠を描画してページ境界や回転状態を視認しやすくする
  const margin = 36;
  page.drawRectangle({
    x: margin,
    y: margin,
    width: width - margin * 2,
    height: height - margin * 2,
    borderColor: rgb(0.75, 0.8, 0.88),
    borderWidth: 2,
  });

  page.drawText(text, {
    x: (width - textWidth) / 2,
    y: (height - textHeight) / 2,
    size: fontSize,
    font,
    color: rgb(0.12, 0.16, 0.24),
  });
}

/**
 * 1. 01_seikyusho_3pages.pdf（正常系・結合＆ページ除外テスト用）
 */
async function generateFile01() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  for (let i = 1; i <= 3; i++) {
    const page = pdfDoc.addPage(PageSizes.A4);
    drawCenteredText(page, font, `File 1 - Page ${i} / 3`, 32);
  }

  const bytes = await pdfDoc.save();
  fs.writeFileSync(path.join(outputDir, '01_seikyusho_3pages.pdf'), bytes);
}

/**
 * 2. 02_mixed_orientation_4pages.pdf（境界値・縦横混在＆回転テスト用）
 */
async function generateFile02() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const [a4Width, a4Height] = PageSizes.A4;

  const specs = [
    { label: 'File 2 - Page 1 (Portrait)', size: [a4Width, a4Height] },
    { label: 'File 2 - Page 2 (Landscape)', size: [a4Height, a4Width] },
    { label: 'File 2 - Page 3 (Portrait)', size: [a4Width, a4Height] },
    { label: 'File 2 - Page 4 (Landscape)', size: [a4Height, a4Width] },
  ];

  for (const spec of specs) {
    const page = pdfDoc.addPage(spec.size);
    drawCenteredText(page, font, spec.label, 28);
  }

  const bytes = await pdfDoc.save();
  fs.writeFileSync(path.join(outputDir, '02_mixed_orientation_4pages.pdf'), bytes);
}

/**
 * 3. 03_highres_photo.jpg（圧縮テスト用・高解像度JPEG 2400x3200, 1MB〜3MB）
 * 4. 04_transparent_logo.png（透過PNGテスト用・アルファチャンネル付き）
 * Python Pillow を利用して高品質なテスト画像を生成する
 */
function generateImageSamples() {
  const jpgPath = path.join(outputDir, '03_highres_photo.jpg');
  const pngPath = path.join(outputDir, '04_transparent_logo.png');

  const pythonScript = `
import os
import random
from PIL import Image, ImageDraw

# --- 03_highres_photo.jpg (2400 x 3200, グラデーション + ノイズ) ---
width, height = 2400, 3200
rng = random.Random(42)
row_bytes = bytearray(width * height * 3)
idx = 0
for y in range(height):
    r_base = int(255 * y / height)
    g_base = int(180 * (1 - y / height))
    for x in range(width):
        r = max(0, min(255, r_base + int(60 * x / width) + rng.randint(-45, 45)))
        g = max(0, min(255, g_base + int(50 * ((x + y) % 256) / 255) + rng.randint(-45, 45)))
        b = max(0, min(255, int(200 * x / width) + rng.randint(-45, 45)))
        row_bytes[idx] = r
        row_bytes[idx + 1] = g
        row_bytes[idx + 2] = b
        idx += 3

img = Image.frombytes("RGB", (width, height), bytes(row_bytes))
jpg_path = r"""${jpgPath}"""

# サイズが 1MB〜3MB に収まるように品質を調整して保存
img.save(jpg_path, "JPEG", quality=92, subsampling=0)
size_bytes = os.path.getsize(jpg_path)
if size_bytes < 1_000_000:
    img.save(jpg_path, "JPEG", quality=98, subsampling=0)
elif size_bytes > 3_000_000:
    img.save(jpg_path, "JPEG", quality=75)

# --- 04_transparent_logo.png (透過背景 + 図形) ---
png_size = 800
logo = Image.new("RGBA", (png_size, png_size), (0, 0, 0, 0))
draw = ImageDraw.Draw(logo)

# 外側の青い円（不透明）
draw.ellipse((80, 80, 720, 720), fill=(37, 99, 235, 255), outline=(15, 23, 42, 255), width=16)
# 中央の白いひし形（不透明）
draw.polygon([(400, 160), (640, 400), (400, 640), (160, 400)], fill=(255, 255, 255, 255))
# 重なるオレンジ色の円（半透明）
draw.ellipse((250, 250, 550, 550), fill=(249, 115, 22, 200))

png_path = r"""${pngPath}"""
logo.save(png_path, "PNG")
`;

  execFileSync('python', ['-c', pythonScript], { stdio: 'inherit' });
}

/**
 * 5. 05_heavy_metadata.pdf（メタデータ削除テスト用）
 */
async function generateFile05() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage(PageSizes.A4);
  drawCenteredText(page, font, 'File 5 - Heavy Metadata Test', 26);

  const longDummy =
    'Confidential Internal Document Metadata Payload - '.repeat(12) +
    'End of Metadata.';

  pdfDoc.setTitle(`Heavy Metadata Title | ${longDummy}`);
  pdfDoc.setAuthor(`Test Author Organization Department | ${longDummy}`);
  pdfDoc.setSubject(`Metadata Stripping Verification Subject | ${longDummy}`);
  pdfDoc.setKeywords([
    'metadata',
    'privacy',
    'sanitization',
    'pdf-pipeline-test',
    'confidential-keyword-alpha',
    'confidential-keyword-beta',
    'long-keyword-payload-0123456789abcdef',
  ]);
  pdfDoc.setProducer(`Dummy Producer Suite v9.9.9 | ${longDummy}`);
  pdfDoc.setCreator(`Dummy Creator Toolset Enterprise | ${longDummy}`);

  const bytes = await pdfDoc.save();
  fs.writeFileSync(path.join(outputDir, '05_heavy_metadata.pdf'), bytes);
}

/**
 * 6. 06_encrypted_locked.pdf（異常系・暗号化エラー検証用）
 * pdf-lib の標準 PDFDocument.load() が暗号化エラーをスローするよう、
 * trailer に /Encrypt 辞書を正しく組み込んだサンプルPDFを生成する。
 */
async function generateFile06() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage(PageSizes.A4);
  drawCenteredText(page, font, 'File 6 - Encrypted Locked PDF', 26);

  const baseBytes = await pdfDoc.save({ useObjectStreams: false });
  const pdfText = Buffer.from(baseBytes).toString('latin1');

  const xrefIndex = pdfText.lastIndexOf('xref');
  const trailerMatch = pdfText.match(/trailer\s*<<([\s\S]*?)>>/);
  if (xrefIndex === -1 || !trailerMatch) {
    throw new Error('暗号化PDF生成用のベースPDF構造の解析に失敗しました');
  }

  const beforeXref = pdfText.slice(0, xrefIndex);
  const oldSizeMatch = trailerMatch[1].match(/\/Size\s+(\d+)/);
  const rootMatch = trailerMatch[1].match(/\/Root\s+(\d+\s+\d+\s+R)/);
  if (!oldSizeMatch || !rootMatch) {
    throw new Error('trailer 内の /Size または /Root が見つかりません');
  }

  const encryptObjNum = Number(oldSizeMatch[1]);
  const newSize = encryptObjNum + 1;

  const encryptObj =
    `${encryptObjNum} 0 obj\n` +
    `<<\n` +
    `/Filter /Standard\n` +
    `/V 2\n` +
    `/R 3\n` +
    `/Length 128\n` +
    `/P -3904\n` +
    `/O <0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF>\n` +
    `/U <FEDCBA9876543210FEDCBA9876543210FEDCBA9876543210FEDCBA9876543210>\n` +
    `>>\n` +
    `endobj\n`;

  const bodyWithEncrypt = beforeXref + encryptObj;
  const encryptOffset = beforeXref.length;

  const objOffsets = new Map();
  const objRegex = /(\d+)\s+0\s+obj\b/g;
  let match;
  while ((match = objRegex.exec(bodyWithEncrypt)) !== null) {
    objOffsets.set(Number(match[1]), match.index);
  }
  objOffsets.set(encryptObjNum, encryptOffset);

  const newXrefStart = bodyWithEncrypt.length;
  let xrefTable = `xref\n0 ${newSize}\n0000000000 65535 f \n`;
  for (let i = 1; i < newSize; i++) {
    const offset = objOffsets.get(i) ?? 0;
    const flag = objOffsets.has(i) ? 'n' : 'f';
    xrefTable += `${String(offset).padStart(10, '0')} 00000 ${flag} \n`;
  }

  const newTrailer =
    `trailer\n` +
    `<<\n` +
    `/Size ${newSize}\n` +
    `/Root ${rootMatch[1]}\n` +
    `/Encrypt ${encryptObjNum} 0 R\n` +
    `/ID [<0123456789ABCDEF0123456789ABCDEF> <0123456789ABCDEF0123456789ABCDEF>]\n` +
    `>>\n` +
    `startxref\n` +
    `${newXrefStart}\n` +
    `%%EOF\n`;

  const finalBytes = Buffer.from(bodyWithEncrypt + xrefTable + newTrailer, 'latin1');

  // pdf-lib の標準読み込みで暗号化エラーが発生することを自己検証
  let threwEncryptionError = false;
  try {
    await PDFDocument.load(finalBytes);
  } catch (err) {
    if (String(err?.message || err).toLowerCase().includes('encrypt')) {
      threwEncryptionError = true;
    }
  }
  if (!threwEncryptionError) {
    throw new Error('06_encrypted_locked.pdf が pdf-lib で暗号化エラーを発生させませんでした');
  }

  fs.writeFileSync(path.join(outputDir, '06_encrypted_locked.pdf'), finalBytes);
}

/**
 * 7. 07_corrupted_empty.pdf（異常系・破損ファイル検証用）
 */
function generateFile07() {
  fs.writeFileSync(
    path.join(outputDir, '07_corrupted_empty.pdf'),
    'NOT A VALID PDF - CORRUPTED TEST FILE\n',
    'utf-8'
  );
}

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });

  console.log('テストサンプルを生成中:', outputDir);
  await generateFile01();
  await generateFile02();
  generateImageSamples();
  await generateFile05();
  await generateFile06();
  generateFile07();

  console.log('\n生成完了:');
  const files = fs.readdirSync(outputDir).sort();
  for (const file of files) {
    const stat = fs.statSync(path.join(outputDir, file));
    const kb = (stat.size / 1024).toFixed(2);
    const mb = (stat.size / (1024 * 1024)).toFixed(2);
    console.log(`- ${file}: ${stat.size} bytes (${kb} KB / ${mb} MB)`);
  }
}

main().catch((err) => {
  console.error('生成中にエラーが発生しました:', err);
  process.exit(1);
});
