// Servidor estático do ABAP Tycoon (site publicado). Uso: node serve.mjs <pasta>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, resolve } from 'node:path';
const root = resolve(process.argv[2] ?? 'site');
const port = Number(process.env.PORT ?? 4174);
const TYPES = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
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
