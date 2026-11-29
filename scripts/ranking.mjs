// Ranking geral: uma entrada por carreira (runId), gravada em um arquivo JSON ao lado do site.
// O runId funciona como chave secreta da carreira: nunca sai do servidor nas respostas.
import { readFile, rename, writeFile } from 'node:fs/promises';

export const KEEP = 2000;   // quantas carreiras ficam guardadas
export const TOP = 20;      // quantas a tela mostra
export const MAX_LEVEL = 9; // Consultor independente, último cargo jogável
/** Dia mínimo de carreira para cada cargo (espelha `req.days` de src/data/career.ts; um teste confere). */
export const MIN_DAYS = [1, 8, 13, 19, 26, 33, 42, 54, 66, 80];
const DIFFICULTIES = ['relaxed', 'normal', 'hard'];

const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Devolve a entrada limpa, ou uma string com o motivo da recusa. */
export function validateEntry(body) {
  if (!body || typeof body !== 'object') return 'corpo inválido';
  const { id, level, day, difficulty } = body;
  if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return 'id inválido';
  const name = clean(body.name, 20);
  if (!name) return 'nome inválido';
  const company = clean(body.company, 28);
  if (!DIFFICULTIES.includes(difficulty)) return 'dificuldade inválida';
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL) return 'cargo inválido';
  if (!Number.isInteger(day) || day < MIN_DAYS[level] || day > 100_000) return 'dia inválido';
  // Dias de carreira até agora (continua contando depois de chegar ao cargo). Saves antigos não mandam: vale o próprio dia.
  const played = body.played ?? day;
  if (!Number.isInteger(played) || played < day || played > 100_000) return 'dias de carreira inválidos';
  return { id, name, company, difficulty, level, day, played };
}

/** Cargo mais alto primeiro; empate: quem chegou em menos dias, depois quem chegou antes. */
export function compare(a, b) {
  return b.level - a.level || a.day - b.day || a.at.localeCompare(b.at);
}

const pub = ({ id, ...rest }) => rest;

export class Ranking {
  constructor(file) { this.file = file; this.entries = null; this.queue = Promise.resolve(); }

  async load() {
    if (this.entries) return this.entries;
    try {
      const saved = JSON.parse(await readFile(this.file, 'utf8'));
      this.entries = Array.isArray(saved) ? saved : [];
      // Migração: entradas gravadas antes de `played` existir ficam com os dias em que chegaram ao cargo.
      for (const e of this.entries) if (!Number.isInteger(e.played)) e.played = e.day;
    } catch { this.entries = []; }
    return this.entries;
  }

  /** Top N sem os ids, mais a posição da carreira `id` (se informada e presente). */
  async view(id, limit = TOP) {
    const entries = await this.load();
    const index = id ? entries.findIndex((e) => e.id === id) : -1;
    return { total: entries.length, top: entries.slice(0, limit).map(pub), me: index >= 0 ? { position: index + 1, ...pub(entries[index]) } : null };
  }

  /**
   * Cria ou atualiza a entrada da carreira. Só troca a marca se o cargo subiu, ou se no mesmo cargo
   * o dia é menor (não deixa uma carreira piorar a própria marca). `played` (dias de carreira) sempre
   * acompanha o jogo e não entra na ordem. Devolve a posição (1 = primeiro).
   */
  submit(entry, now = new Date()) {
    const run = this.queue.then(async () => {
      const entries = await this.load();
      let record = entries.find((e) => e.id === entry.id);
      const better = !record || entry.level > record.level || (entry.level === record.level && entry.day < record.day);
      if (!record) { record = { ...entry, at: now.toISOString() }; entries.push(record); }
      else if (better) Object.assign(record, entry, { at: now.toISOString() });
      else Object.assign(record, { name: entry.name, company: entry.company });
      // Os dias de carreira só aumentam, mesmo quando a marca (cargo e dia) não muda.
      record.played = Math.max(record.played ?? record.day, entry.played ?? entry.day);
      entries.sort(compare);
      entries.length = Math.min(entries.length, KEEP);
      const position = entries.indexOf(record) + 1 || null;
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, JSON.stringify(entries));
      await rename(tmp, this.file);
      return position;
    });
    this.queue = run.catch(() => {});
    return run;
  }
}

/** Limita envios por chave (um a cada `seconds`). */
export function rateLimiter(seconds) {
  const last = new Map();
  return (key, nowMs = Date.now()) => {
    const prev = last.get(key) ?? -Infinity;
    if (nowMs - prev < seconds * 1000) return false;
    last.set(key, nowMs);
    if (last.size > 5000) last.clear();
    return true;
  };
}

const json = (res, status, data) =>
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(data));

function readJson(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 2048) { fail(new Error('grande demais')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { fail(e); } });
    req.on('error', fail);
  });
}

/** Atende /api/ranking (GET ?id=… e POST). Devolve false se a URL não for do ranking. */
export function rankingHandler(ranking) {
  const allow = rateLimiter(3);
  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname !== '/api/ranking') return false;
    try {
      if (req.method === 'GET') { json(res, 200, await ranking.view(url.searchParams.get('id'))); return true; }
      if (req.method !== 'POST') { json(res, 405, { error: 'método não permitido' }); return true; }
      const ip = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? '');
      if (!allow(ip)) { json(res, 429, { error: 'calma, espere uns segundos' }); return true; }
      const entry = validateEntry(await readJson(req));
      if (typeof entry === 'string') { json(res, 400, { error: entry }); return true; }
      const position = await ranking.submit(entry);
      json(res, 200, { position, ...(await ranking.view(entry.id)) });
    } catch { json(res, 400, { error: 'pedido inválido' }); }
    return true;
  };
}
