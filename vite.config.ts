import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Adresa na GitHub Pages: https://letomil.github.io/jesenny_zraz_2027/
export default defineConfig({
  plugins: [react()],
  base: '/jesenny_zraz_2027/',
  build: { chunkSizeWarningLimit: 1000 },
});
