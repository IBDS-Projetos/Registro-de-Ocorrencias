import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

const port = parseInt(process.env.PORT ?? '5175', 10);
const basePath = process.env.BASE_PATH ?? '/';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, resolve(__dirname, '../..'), 'VITE_');

  const define: Record<string, string> = {};
  for (const [key, val] of Object.entries(env)) {
    if (key.startsWith('VITE_')) {
      define[`import.meta.env.${key}`] = JSON.stringify(val);
    }
  }

  return {
    base: basePath,
    define,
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
  };
});
