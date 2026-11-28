// Servidor do ABAP Tycoon em produção: site estático + API do ranking. Uso: node serve.mjs <pasta>
// O ranking fica em RANKING_FILE ou, por padrão, em ranking.json ao lado da pasta servida (sobrevive aos deploys).
// As estatísticas ficam em analytics.json, no mesmo lugar. /api/stats só responde se STATS_KEY estiver definida.
// Os escritórios compartilhados ficam em offices.json, também ao lado da pasta servida.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { Ranking, rankingHandler } from './ranking.mjs';
import { Analytics, analyticsHandler } from './analytics.mjs';

const root = resolve(process.argv[2] ?? 'site');
const port = Number(process.env.PORT ?? 4174);
const api = rankingHandler(new Ranking(process.env.RANKING_FILE ?? resolve(root, '..', 'ranking.json')));
const analytics = new Analytics(process.env.ANALYTICS_FILE ?? resolve(root, '..', 'analytics.json'));
const stats = analyticsHandler(analytics, process.env.STATS_KEY);
// O escritório é opcional: se office.mjs não estiver ao lado (deploy antigo), o resto do site segue no ar.
let office = async () => false;
try {
  const { Offices, officeHandler } = await import('./office.mjs');
  office = officeHandler(new Offices(process.env.OFFICES_FILE ?? resolve(root, '..', 'offices.json')));
} catch (e) { console.error('Escritório compartilhado desligado:', e.message); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  if (await api(req, res) || await stats(req, res) || await office(req, res)) return;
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

// Grava as estatísticas pendentes antes de sair (o deploy reinicia o serviço).
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { analytics.flush().finally(() => process.exit(0)); });
