import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const port     = parseInt(process.env.PORT     ?? '5175', 10);
const basePath = process.env.BASE_PATH         ?? '/ocorrencias/';

export default defineConfig({
  base: basePath,
  plugins: [tailwindcss()],
  server: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
