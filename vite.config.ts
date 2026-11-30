import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Cloudflare Pages / GitHub Pages でそのまま静的配信できるよう相対パスを設定
// pdfjs-dist (ES2022 Top-level await) のビルド互換性を確保し、専用ポート 5200 を使用
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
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
});