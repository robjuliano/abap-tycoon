// Servidor do ABAP Tycoon em produção: site estático + API do ranking. Uso: node serve.mjs <pasta>
// O ranking fica em RANKING_FILE ou, por padrão, em ranking.json ao lado da pasta servida (sobrevive aos deploys).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { Ranking, rankingHandler } from './ranking.mjs';

const root = resolve(process.argv[2] ?? 'site');
const port = Number(process.env.PORT ?? 4174);
const api = rankingHandler(new Ranking(process.env.RANKING_FILE ?? resolve(root, '..', 'ranking.json')));
const TYPES = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  if (await api(req, res)) return;
  let path;
  try { path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])); } catch { res.writeHead(400).end(); return; }
  if (path === '/') path = '/index.html';
  if (path === '/favicon.ico') { res.writeHead(204).end(); return; }
  const file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('404'); }
}).listen(port, '127.0.0.1', () => console.log(`ABAP Tycoon em http://127.0.0.1:${port}`));
