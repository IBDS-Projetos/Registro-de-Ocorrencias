import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

const port = parseInt(process.env.PORT ?? '5175', 10);
const basePath = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base: basePath,
  envDir: resolve(__dirname, '../..'),
  envPrefix: 'VITE_',
  plugins: [tailwindcss()],
  publicDir: resolve(__dirname, '../../public'),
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
    outDir: resolve(__dirname, '../../dist/dashboard'),
    emptyOutDir: true,
  },
});
