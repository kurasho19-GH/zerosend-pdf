import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Pro単一HTMLビルド用プラグイン：
 * - ビルド前処理（order: 'pre'）で外部URL参照（canonical / OGP / Twitter Card / favicon外部パス）を除去しタイトルをPro版へ更新
 * - 出力された dist-pro/index.html を dist-pro/ZeroSendPDF-Pro.html へリネーム
 */
function proSingleHtmlPlugin(): Plugin {
  return {
    name: 'zerosend-pro-single-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace(
            /<title>.*?<\/title>/s,
            '<title>Zero Send PDF Pro｜完全オフライン・ローカルPDF一括処理ツール</title>'
          )
          .replace(/<link rel="icon"[^>]*>\s*/g, '')
          .replace(/<link rel="canonical"[^>]*>\s*/g, '')
          .replace(/<!-- Open Graph \/ OGP -->\s*/g, '')
          .replace(/<!-- X \(Twitter\) Card -->\s*/g, '')
          .replace(/<meta\s+property="og:[^"]*"[\s\S]*?\/>\s*/g, '')
          .replace(/<meta\s+name="twitter:[^"]*"[\s\S]*?\/>\s*/g, '');
      },
    },
    closeBundle() {
      const outDir = path.resolve(__dirname, 'dist-pro');
      const srcHtml = path.join(outDir, 'index.html');
      const destHtml = path.join(outDir, 'ZeroSendPDF-Pro.html');
      if (fs.existsSync(srcHtml)) {
        fs.renameSync(srcHtml, destHtml);
      }
    },
  };
}

// Cloudflare Workers（無料Web版）と単一HTMLパッケージ（Pro版）を --mode pro で出し分け
export default defineConfig(({ mode }) => {
  const isPro = mode === 'pro' || process.env.VITE_EDITION === 'pro';

  return {
    base: './',
    define: {
      'import.meta.env.VITE_EDITION': JSON.stringify(isPro ? 'pro' : 'free'),
    },
    resolve: isPro
      ? {
          alias: {
            './pdfWorkerSrc': path.resolve(__dirname, 'src/engine/pdfWorkerSrc.pro.ts'),
          },
        }
      : undefined,
    plugins: isPro
      ? [react(), proSingleHtmlPlugin(), viteSingleFile()]
      : [react()],
    build: {
      target: 'es2022',
      outDir: isPro ? 'dist-pro' : 'dist',
      copyPublicDir: !isPro,
      emptyOutDir: true,
    },
    optimizeDeps: {
      esbuildOptions: {
        target: 'es2022',
      },
    },
    server: {
      port: 5200,
      strictPort: true,
    },
    preview: {
      port: 5201,
      strictPort: true,
    },
  };
});