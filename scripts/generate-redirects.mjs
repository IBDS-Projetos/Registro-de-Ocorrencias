import { execSync } from 'child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const loginDir = resolve(ROOT, 'apps/login');
const dashDir = resolve(ROOT, 'apps/dashboard');
const distDir = resolve(ROOT, 'dist');
const publicDir = resolve(ROOT, 'public');

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

console.log('▶ Building login with BASE_PATH=/login/');
execSync('pnpm run build', {
  cwd: loginDir,
  env: { ...process.env, BASE_PATH: '/login/' },
  stdio: 'inherit',
});

console.log('\n▶ Building dashboard with BASE_PATH=/dashboard/');
execSync('pnpm run build', {
  cwd: dashDir,
  env: { ...process.env, BASE_PATH: '/dashboard/' },
  stdio: 'inherit',
});

if (existsSync(publicDir)) {
  cpSync(publicDir, distDir, { recursive: true });
}

const redirects = `/login /login/index.html 200
/login/* /login/index.html 200
/dashboard /dashboard/index.html 200
/dashboard/* /dashboard/index.html 200
/ /login/ 301
`;

writeFileSync(resolve(distDir, '_redirects'), redirects);
writeFileSync(
  resolve(distDir, 'index.html'),
  `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="refresh" content="0; url=/login/" />
    <script>window.location.replace('/login/');</script>
    <title>Registro de Ocorrências</title>
  </head>
  <body>
    <a href="/login/">Entrar no Registro de Ocorrências</a>
  </body>
</html>
`,
);
console.log('\n✓ _redirects gerado em dist/_redirects');
