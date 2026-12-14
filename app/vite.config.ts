import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds one self-contained index.html at the repo root, so GitHub Pages serves it as before
// and the page can still be saved and shared as a single file.
export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  base: './',
  plugins: [react(), viteSingleFile()],
  build: { outDir: '..', emptyOutDir: false, assetsInlineLimit: 100000000, target: 'es2019' },
});
