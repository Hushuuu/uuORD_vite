import { resolve } from 'path';
import { defineConfig } from 'vite';
import { clearHistoryAssets } from './scripts/clear-history-assets.js';
import { renderSeoHtml } from './scripts/seo-html.js';

export default defineConfig({
  base: '/',
  plugins: [
    clearHistoryAssets(),
    { name: 'static-seo-content', transformIndexHtml: renderSeoHtml },
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        lookup: resolve(__dirname, 'lookup.html'),
        tree: resolve(__dirname, 'tree.html'),
        comp: resolve(__dirname, 'comp.html'),
        comp_tree: resolve(__dirname, 'comp_tree.html'),
        clear_histories: resolve(__dirname, 'clear-histories.html'),
        recommend: resolve(__dirname, 'recommend.html'),
        maintenance: resolve(__dirname, 'maintenance.html'),
        patch_notes: resolve(__dirname, 'patch-notes.html'),
        navigation: resolve(__dirname, 'navigation.html'),
        tips: resolve(__dirname, 'tips.html'),
        downloads: resolve(__dirname, 'downloads.html'),
        disclaimer: resolve(__dirname, 'disclaimer.html'),
      },
    },
  },
  define: {
    //__TMO_API_ENDPOINT__: JSON.stringify('http://127.0.0.1:25625/datas')
    __TMO_API_ENDPOINT__: JSON.stringify('http://127.0.0.1:25626/datas')
  }
});
