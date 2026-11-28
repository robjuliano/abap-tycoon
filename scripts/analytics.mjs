// Estatísticas de uso sem cookies e sem terceiros: o servidor só guarda contagens por dia (fuso de Brasília).
// Visitantes únicos = hash(sal do dia + IP + navegador). O sal fica só na memória e muda todo dia, então
// nenhum IP ou identificador é gravado e não dá para seguir uma pessoa de um dia para o outro.
import { createHash, randomBytes } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';

export const KINDS = ['open', 'new', 'level', 'play', 'support'];
export const KEEP_DAYS = 400;
export const PLAY_MINUTES = 5;
const DIFFICULTIES = ['relaxed', 'normal', 'hard'];
const MAX_LEVEL = 12;

export const dayOf = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

const emptyDay = () => ({
  visits: 0, visitors: 0, players: 0, playMinutes: 0, mobile: 0, en: 0, support: 0,
  newGames: { relaxed: 0, normal: 0, hard: 0 }, tutorial: 0, levels: {},
});

/** Valida o evento enviado pelo jogo. Devolve o evento limpo ou uma mensagem de erro. */
export function validateEvent(body) {
  if (!body || typeof body !== 'object') return 'evento inválido';
  const { kind } = body;
  if (!KINDS.includes(kind)) return 'tipo desconhecido';
  if (kind === 'open') return { kind, mobile: body.mobile === true, en: body.lang === 'en' };
  if (kind === 'new') {
    if (!DIFFICULTIES.includes(body.difficulty)) return 'dificuldade inválida';
    return { kind, difficulty: body.difficulty, tutorial: body.tutorial === true };
  }
  if (kind === 'level') {
    if (!Number.isInteger(body.level) || body.level < 1 || body.level > MAX_LEVEL) return 'cargo inválido';
    return { kind, level: body.level };
  }
  return { kind };
}

export class Analytics {
  constructor(file) {
    this.file = file;
    this.data = null;
    this.dirty = false;
    this.salt = { day: '', value: '' };
    this.seen = { visit: new Set(), play: new Set() };
  }

  async load() {
    if (this.data) return this.data;
    try {
      const raw = JSON.parse(await readFile(this.file, 'utf8'));
      this.data = raw && typeof raw.days === 'object' ? raw : { version: 1, days: {} };
    } catch { this.data = { version: 1, days: {} }; }
    return this.data;
  }

  visitor(ip, agent, now) {
    const day = dayOf(now);
    if (this.salt.day !== day) {
      this.salt = { day, value: randomBytes(16).toString('hex') };
      this.seen = { visit: new Set(), play: new Set() };
    }
    return createHash('sha256').update(`${this.salt.value}|${ip}|${agent}`).digest('hex').slice(0, 16);
  }

  /** Conta um evento já validado. */
  async record(event, ip = '', agent = '', now = new Date()) {
    const data = await this.load();
    const day = dayOf(now);
    const who = this.visitor(ip, agent, now);
    const d = (data.days[day] ??= emptyDay());
    if (event.kind === 'open') {
      d.visits++;
      if (event.mobile) d.mobile++;
      if (event.en) d.en++;
      if (!this.seen.visit.has(who)) { this.seen.visit.add(who); d.visitors++; }
    } else if (event.kind === 'new') {
      d.newGames[event.difficulty]++;
      if (event.tutorial) d.tutorial++;
    } else if (event.kind === 'level') {
      d.levels[event.level] = (d.levels[event.level] ?? 0) + 1;
    } else if (event.kind === 'support') {
      d.support = (d.support ?? 0) + 1;
    } else {
      d.playMinutes += PLAY_MINUTES;
      if (!this.seen.play.has(who)) { this.seen.play.add(who); d.players++; }
    }
    this.prune(now);
    this.dirty = true;
  }

  prune(now) {
    const oldest = dayOf(new Date(now.getTime() - KEEP_DAYS * 86400000));
    for (const day of Object.keys(this.data.days)) if (day < oldest) delete this.data.days[day];
  }

  /** Grava em disco se houve mudança (escrita atômica). */
  async flush() {
    if (!this.dirty || !this.data) return;
    this.dirty = false;
    const tmp = `${this.file}.tmp`;
    await writeFile(tmp, JSON.stringify(this.data));
    await rename(tmp, this.file);
  }

  /** Resumo dos últimos `days` dias, do mais recente ao mais antigo. */
  async summary(days = 30, now = new Date()) {
    const data = await this.load();
    const rows = [];
    for (let i = 0; i < days; i++) {
      const day = dayOf(new Date(now.getTime() - i * 86400000));
      rows.push({ day, ...emptyDay(), ...data.days[day] });
    }
    const total = (k) => rows.reduce((a, r) => a + r[k], 0);
    const newGames = rows.reduce((a, r) => a + r.newGames.relaxed + r.newGames.normal + r.newGames.hard, 0);
    const levels = {};
    for (const r of rows) for (const [k, v] of Object.entries(r.levels)) levels[k] = (levels[k] ?? 0) + v;
    return { days, totals: { support: total('support'), visits: total('visits'), visitors: total('visitors'), players: total('players'), playMinutes: total('playMinutes'), newGames, levels }, rows };
  }
}

export function textReport(s) {
  const lines = [`Últimos ${s.days} dias: ${s.totals.visits} visitas, ${s.totals.visitors} visitantes/dia somados, ${s.totals.newGames} carreiras novas, ${Math.round(s.totals.playMinutes / 60)} h jogadas, ${s.totals.support} cliques em Apoie o jogo`];
  lines.push(`Promoções por cargo: ${Object.entries(s.totals.levels).map(([k, v]) => `${k}:${v}`).join('  ') || 'nenhuma'}`);
  lines.push('', 'dia         visitas  visit.  jogad.  min  novas  celular  en');
  for (const r of s.rows) {
    if (!r.visits && !r.playMinutes) continue;
    const n = r.newGames.relaxed + r.newGames.normal + r.newGames.hard;
    lines.push(`${r.day}  ${String(r.visits).padStart(7)} ${String(r.visitors).padStart(7)} ${String(r.players).padStart(7)} ${String(r.playMinutes).padStart(4)} ${String(n).padStart(6)} ${String(r.mobile).padStart(8)} ${String(r.en).padStart(3)}`);
  }
  return lines.join('\n') + '\n';
}

/** No máximo `max` eventos por chave a cada minuto. */
export function minuteLimiter(max) {
  const hits = new Map();
  return (key, nowMs = Date.now()) => {
    const minute = Math.floor(nowMs / 60000);
    const h = hits.get(key);
    if (!h || h.minute !== minute) { if (hits.size > 5000) hits.clear(); hits.set(key, { minute, n: 1 }); return true; }
    return ++h.n <= max;
  };
}

function readBody(req, limit) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { fail(new Error('grande demais')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { fail(e); } });
    req.on('error', fail);
  });
}

/**
 * POST /api/event conta um evento (sempre responde 204, sem corpo).
 * GET /api/stats?key=… devolve o resumo; só existe se `key` estiver definida (STATS_KEY).
 */
export function analyticsHandler(analytics, key) {
  const allow = minuteLimiter(30);
  const timer = setInterval(() => { void analytics.flush().catch(() => {}); }, 30000);
  timer.unref();
  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname === '/api/event') {
      if (req.method !== 'POST') { res.writeHead(405).end(); return true; }
      const ip = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? '');
      try {
        const event = validateEvent(await readBody(req, 512));
        if (typeof event !== 'string' && allow(ip)) await analytics.record(event, ip, String(req.headers['user-agent'] ?? ''));
      } catch { /* evento malformado: ignora */ }
      res.writeHead(204, { 'cache-control': 'no-store' }).end();
      return true;
    }
    if (url.pathname === '/api/stats' && key) {
      if (url.searchParams.get('key') !== key) { res.writeHead(404).end('404'); return true; }
      const s = await analytics.summary(Math.min(Math.max(Number(url.searchParams.get('days')) || 30, 1), KEEP_DAYS));
      if (url.searchParams.get('format') === 'json') res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(s));
      else res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end(textReport(s));
      return true;
    }
    return false;
  };
}
