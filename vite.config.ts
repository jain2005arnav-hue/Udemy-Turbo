import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';

  return {
    base: './',
    plugins: [react()],
    define: isBuild
      ? {
          'process.env.NODE_ENV': JSON.stringify('production'),
        }
      : undefined,
    build: {
      outDir: 'dist/chrome/assets',
      emptyOutDir: false,
      modulePreload: false,
      target: ['chrome102', 'firefox140'],
      cssTarget: ['chrome102', 'firefox140'],
      cssCodeSplit: false,
      sourcemap: false,
      lib: {
        entry: 'src/main.tsx',
        name: 'UdemyTurboPopup',
        formats: ['iife'],
        fileName: () => 'popup.js',
        cssFileName: 'popup',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  };
});
