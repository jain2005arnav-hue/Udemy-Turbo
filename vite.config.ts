import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist/chrome',
    emptyOutDir: false,
    modulePreload: false,
    target: ['chrome102', 'firefox140'],
    cssTarget: ['chrome102', 'firefox140'],
    sourcemap: false,
    rollupOptions: {
      input: {
        popup: 'popup.html'
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]',
        inlineDynamicImports: true
      }
    }
  }
});
