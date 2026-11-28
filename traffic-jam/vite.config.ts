import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Относительные пути: сборка кладётся в архив Яндекс Игр как есть,
// index.html и ассеты должны находиться рядом, без абсолютных путей.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5174,
    open: false,
  },
  build: {
    target: 'es2019',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
});
