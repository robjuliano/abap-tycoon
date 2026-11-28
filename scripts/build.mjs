// Build estático: esbuild (TS/React) + compilador do Tailwind. Gera dist/index.html autossuficiente.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');
const { compile } = require('tailwindcss');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

async function styles() {
  const candidates = new Set(walk(src).filter((f) => f.endsWith('.tsx')).flatMap((f) => readFileSync(f, 'utf8').split(/[\s"'`{}<>=;,()]+/)));
  const compiler = await compile(readFileSync(join(src, 'styles.css'), 'utf8'), {
    base: src,
    loadStylesheet: async (id) => {
      const path = require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  const fonts = [['Medium', 500], ['Bold', 700]].map(([name, weight]) =>
    `@font-face{font-family:Poppins;font-weight:${weight};font-display:swap;src:url(data:font/ttf;base64,${readFileSync(join(src, `assets/fonts/Poppins-${name}.ttf`)).toString('base64')})}`).join('');
  const { code } = await esbuild.transform(compiler.build([...candidates]), { loader: 'css', minify: true });
  return fonts + code;
}

async function build() {
  const result = await esbuild.build({
    entryPoints: [join(src, 'main.tsx')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none',
    nodePaths: (process.env.NODE_PATH ?? '').split(':').filter(Boolean),
  });
  const js = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const css = await styles();
  const icon = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'><rect width='8' height='8' fill='%23241c45'/><path d='M1 2h2v1H2v2h1v1H1zM5 2h2v4H5V5h1V3H5z' fill='%23ffd166'/></svg>";
  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ABAP Tycoon — From Dev to CEO</title><link rel="icon" href="${icon}"><style>${css}</style></head>
<body><div id="root"></div><script>${js}</script></body></html>`;
  mkdirSync(join(root, 'dist'), { recursive: true });
  writeFileSync(join(root, 'dist/index.html'), html);
  console.log(`dist/index.html (${(html.length / 1024).toFixed(0)} KB)`);
}

await build();
if (process.argv.includes('--serve')) {
  const { Ranking, rankingHandler } = await import('./ranking.mjs');
  const api = rankingHandler(new Ranking(join(root, '.dev-ranking.json')));
  const { Analytics, analyticsHandler } = await import('./analytics.mjs');
  const stats = analyticsHandler(new Analytics(join(root, '.dev-analytics.json')), 'dev');
  const { Offices, officeHandler } = await import('./office.mjs');
  const office = officeHandler(new Offices(join(root, '.dev-offices.json')));
  createServer(async (req, res) => {
    if (await api(req, res) || await stats(req, res) || await office(req, res)) return;
    try { await build(); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(readFileSync(join(root, 'dist/index.html'))); }
    catch (e) { res.writeHead(500); res.end(String(e)); }
  }).listen(5173, '127.0.0.1', () => console.log('http://localhost:5173 (recompila a cada recarga)'));
}
