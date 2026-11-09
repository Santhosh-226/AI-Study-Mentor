import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // pdfjs-dist v6 has no "exports" map in package.json, so Vite's dev server
      // cannot resolve bare or deep imports. Map both paths to absolute file paths.
      'pdfjs-dist/build/pdf.worker.mjs': fileURLToPath(
        new URL('./node_modules/pdfjs-dist/build/pdf.worker.mjs', import.meta.url)
      ),
      'pdfjs-dist/build/pdf.mjs': fileURLToPath(
        new URL('./node_modules/pdfjs-dist/build/pdf.mjs', import.meta.url)
      ),
    },
  },
  optimizeDeps: {
    include: ['pdfjs-dist/build/pdf.mjs'],
  },
});
