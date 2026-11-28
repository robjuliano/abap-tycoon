// Escritório compartilhado (multiplayer B1): até 4 colegas, cada um com a sua carreira, veem uns aos
// outros, um mural do que cada um entregou e emotes. Cada jogador roda o próprio relógio; o servidor só
// repassa presença e avisos. Membros e mural ficam em offices.json; quem está online fica só na memória.
//
// Identidade: o runId da carreira é a chave secreta. O servidor guarda e mostra só um hash dele (`who`).
// O fluxo de eventos (SSE) não pode levar o runId na URL, então usa uma chave HMAC que só serve para
// aquele escritório e aquele jogador, e que muda quando o servidor reinicia.
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';

export const MAX_MEMBERS = 4;
export const FEED_KEEP = 30;
export const MAX_OFFICES = 5000;
export const MAX_LEVEL = 8;
export const ACTIVITIES = ['idle', 'work', 'study', 'rest', 'sleep', 'leisure'];
export const EMOTES = ['wave', 'coffee', 'party', 'help', 'fire', 'thumbs'];
/** O texto do mural é montado pelo jogo a partir de `kind` + `ref`; ninguém digita texto livre. */
export const FEED_KINDS = ['delivered', 'promoted', 'certified', 'achievement', 'joined', 'left', 'project', 'projectdone', 'projectfailed'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I, para ditar o código sem erro
export const HEARTBEAT_MS = 25_000;

// Projetos em equipe (B2): quatro fases em fila (análise, desenvolvimento, testes, transporte). Todas
// recebem horas ao mesmo tempo, mas uma fase nunca passa à frente da anterior (em proporção).
export const PROJECT_SIZES = { m: 120, l: 200, xl: 320 };
export const PHASE_SHARES = [0.15, 0.5, 0.25, 0.1];
export const PROJECT_HOURS = 48; // prazo em horas reais
export const MAX_OPEN_PROJECTS = 2;
export const KEEP_CLOSED_DAYS = 7;
/** Teto de plausibilidade: horas de jogo por segundo real (8x e produtividade alta) e folga por envio. */
export const MAX_HOURS_PER_SECOND = 8;
export const BURST_HOURS = 6;

const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
export const whoOf = (runId) => createHash('sha256').update(runId).digest('hex').slice(0, 16);
export const validCode = (code) => typeof code === 'string' && code.length === 6 && [...code].every((ch) => CODE_CHARS.includes(ch));
const validRunId = (id) => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);

/** Dados públicos de um membro vindos do cliente. Devolve o membro limpo ou o motivo da recusa. */
export function validateMember(body) {
  const name = clean(body?.name, 20);
  if (!name) return 'nome inválido';
  const company = clean(body?.company, 28);
  const look = body?.look ?? {};
  if (!int(look.skin, 0, 9) || !int(look.hair, 0, 9) || !int(look.hairStyle, 0, 9) || !int(look.shirt, 0, 9)) return 'aparência inválida';
  if (!int(body?.level, 0, MAX_LEVEL)) return 'cargo inválido';
  return { name, company, look: { skin: look.skin, hair: look.hair, hairStyle: look.hairStyle, shirt: look.shirt }, level: body.level };
}

/** Item do mural vindo do cliente: tipo conhecido e referência curta (id de chamado, cargo, certificação...). */
export function validateFeed(body) {
  if (!['delivered', 'promoted', 'certified', 'achievement'].includes(body?.kind)) return 'tipo inválido';
  const ref = body.ref;
  if (body.kind === 'promoted' ? !int(ref, 1, MAX_LEVEL) : typeof ref !== 'string' || !/^[a-z0-9]{1,24}$/.test(ref)) return 'referência inválida';
  return { kind: body.kind, ref };
}

export class Offices {
  constructor(file, secret = randomBytes(32)) {
    this.file = file;
    this.secret = secret;
    this.data = null;
    this.queue = Promise.resolve();
    /** code → Map(who → { res, status }) de quem está com o fluxo aberto. */
    this.live = new Map();
  }

  async load() {
    if (this.data) return this.data;
    try {
      const saved = JSON.parse(await readFile(this.file, 'utf8'));
      this.data = saved && typeof saved === 'object' && saved.offices ? saved : { offices: {} };
    } catch { this.data = { offices: {} }; }
    return this.data;
  }

  persist() {
    const run = this.queue.then(async () => {
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, JSON.stringify(this.data));
      await rename(tmp, this.file);
    });
    this.queue = run.catch(() => {});
    return run;
  }

  /** Escritório onde `who` está, se estiver em algum. */
  findCode(who) {
    return Object.keys(this.data.offices).find((code) => this.data.offices[code].members[who]) ?? null;
  }

  key(code, who) { return createHmac('sha256', this.secret).update(`${code}:${who}`).digest('hex').slice(0, 32); }

  /** Quem é o dono da chave do fluxo (ou null). */
  whoByKey(code, key) {
    const office = this.data?.offices[code];
    if (!office || typeof key !== 'string' || key.length !== 32) return null;
    return Object.keys(office.members).find((who) => timingSafeEqual(Buffer.from(this.key(code, who)), Buffer.from(key))) ?? null;
  }

  /** Visão pública do escritório para quem é membro. */
  view(code, who) {
    const office = this.data.offices[code];
    const live = this.live.get(code);
    const members = Object.entries(office.members).map(([id, m]) => ({
      who: id, name: m.name, company: m.company, look: m.look, level: m.level,
      online: !!live?.has(id), status: live?.get(id)?.status ?? null,
    }));
    return { code, you: who, key: this.key(code, who), members, feed: office.feed, projects: this.projects(code) };
  }

  /** Projetos abertos e os encerrados há menos de uma semana (para cada um receber a sua parte). */
  projects(code, now = Date.now()) {
    const office = this.data.offices[code];
    this.expire(code, now);
    return (office.projects ?? []).filter((p) => p.status === 'open' || now - p.closedAt < KEEP_CLOSED_DAYS * 86_400_000);
  }

  /** Marca como falhos os projetos com prazo vencido. */
  expire(code, now = Date.now()) {
    const office = this.data.offices[code];
    let changed = false;
    for (const p of office.projects ?? []) {
      if (p.status === 'open' && now > p.deadline) {
        p.status = 'failed'; p.closedAt = now; changed = true;
        this.pushFeed(code, { who: p.by, name: '', kind: 'projectfailed', ref: p.template }, now);
        this.broadcast(code, 'project', p);
      }
    }
    office.projects = (office.projects ?? []).filter((p) => p.status === 'open' || now - p.closedAt < KEEP_CLOSED_DAYS * 86_400_000);
    return changed;
  }

  async propose(runId, code, template, size, now = Date.now()) {
    await this.load();
    const who = whoOf(runId);
    const office = this.data.offices[code];
    if (!office?.members[who]) return 'você não está neste escritório';
    if (typeof template !== 'string' || !/^[a-z0-9]{1,24}$/.test(template)) return 'projeto inválido';
    if (!Object.hasOwn(PROJECT_SIZES, size)) return 'tamanho inválido';
    this.expire(code, now);
    const open = (office.projects ?? []).filter((p) => p.status === 'open');
    if (open.length >= MAX_OPEN_PROJECTS) return 'já há projetos demais em andamento';
    if (open.some((p) => p.template === template)) return 'esse projeto já está em andamento';
    const total = PROJECT_SIZES[size];
    const project = {
      id: randomBytes(4).toString('hex'), template, size, by: who, created: now, deadline: now + PROJECT_HOURS * 3_600_000,
      phases: PHASE_SHARES.map((share) => ({ need: Math.round(total * share), done: {} })), status: 'open', closedAt: 0,
    };
    office.projects = [project, ...(office.projects ?? [])];
    this.pushFeed(code, { who, name: office.members[who].name, kind: 'project', ref: template }, now);
    this.broadcast(code, 'project', project);
    await this.persist();
    return project;
  }

  /**
   * Soma horas de trabalho de `who` numa fase. Devolve quantas horas foram aceitas: o envio é cortado pelo
   * teto de plausibilidade (tempo real desde o último envio) e por não poder passar da fase anterior.
   */
  async work(runId, code, projectId, phase, hours, now = Date.now()) {
    await this.load();
    const who = whoOf(runId);
    const office = this.data.offices[code];
    if (!office?.members[who]) return 'você não está neste escritório';
    if (!Number.isInteger(phase) || phase < 0 || phase > 3) return 'fase inválida';
    if (typeof hours !== 'number' || !Number.isFinite(hours) || hours <= 0 || hours > 100) return 'horas inválidas';
    this.expire(code, now);
    const project = (office.projects ?? []).find((p) => p.id === projectId);
    if (!project) return 'projeto não encontrado';
    if (project.status !== 'open') return { accepted: 0, project };
    project.last ??= {};
    const since = project.last[who] ?? project.created;
    const plausible = ((now - since) / 1000) * MAX_HOURS_PER_SECOND + BURST_HOURS;
    const sum = (ph) => Object.values(ph.done).reduce((a, b) => a + b, 0);
    const ratio = (i) => Math.min(1, sum(project.phases[i]) / project.phases[i].need);
    const ph = project.phases[phase];
    const cap = phase === 0 ? ph.need : ratio(phase - 1) * ph.need;
    const accepted = Math.max(0, Math.min(hours, plausible, cap - sum(ph)));
    project.last[who] = now;
    if (accepted > 0) {
      ph.done[who] = Math.round(((ph.done[who] ?? 0) + accepted) * 100) / 100;
      if (project.phases.every((p) => sum(p) >= p.need - 1e-6)) {
        project.status = 'done'; project.closedAt = now;
        this.pushFeed(code, { who, name: office.members[who].name, kind: 'projectdone', ref: project.template }, now);
      }
      this.broadcast(code, 'project', project);
      await this.persist();
    }
    return { accepted: Math.round(accepted * 100) / 100, project };
  }

  pushFeed(code, item, now = Date.now()) {
    const office = this.data.offices[code];
    const entry = { at: now, ...item };
    office.feed = [entry, ...office.feed].slice(0, FEED_KEEP);
    this.broadcast(code, 'feed', entry);
  }

  async create(runId, member, now = Date.now()) {
    await this.load();
    if (Object.keys(this.data.offices).length >= MAX_OFFICES) return 'limite de escritórios atingido';
    const who = whoOf(runId);
    this.removeMember(who, now);
    let code;
    do code = Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
    while (this.data.offices[code]);
    this.data.offices[code] = { created: now, members: { [who]: { ...member, joined: now } }, feed: [] };
    this.pushFeed(code, { who, kind: 'joined', name: member.name }, now);
    await this.persist();
    return this.view(code, who);
  }

  async join(runId, code, member, now = Date.now()) {
    await this.load();
    const office = this.data.offices[code];
    if (!office) return 'escritório não encontrado';
    const who = whoOf(runId);
    if (!office.members[who]) {
      if (Object.keys(office.members).length >= MAX_MEMBERS) return 'escritório cheio';
      this.removeMember(who, now);
      office.members[who] = { ...member, joined: now };
      this.pushFeed(code, { who, kind: 'joined', name: member.name }, now);
      this.broadcast(code, 'members', this.view(code, who).members);
      await this.persist();
    }
    return this.view(code, who);
  }

  /** Reconexão: atualiza nome, cargo e aparência e devolve a visão com a chave do fluxo. */
  async hello(runId, code, member) {
    await this.load();
    const who = whoOf(runId);
    const office = this.data.offices[code];
    if (!office?.members[who]) return 'você não está neste escritório';
    const before = JSON.stringify(office.members[who]);
    Object.assign(office.members[who], member);
    if (JSON.stringify(office.members[who]) !== before) {
      this.broadcast(code, 'members', this.view(code, who).members);
      await this.persist();
    }
    return this.view(code, who);
  }

  async leave(runId, code, now = Date.now()) {
    await this.load();
    const who = whoOf(runId);
    if (!this.data.offices[code]?.members[who]) return 'você não está neste escritório';
    this.removeMember(who, now);
    await this.persist();
    return { ok: true };
  }

  /** Tira `who` do escritório em que estiver; apaga o escritório que ficar vazio. */
  removeMember(who, now = Date.now()) {
    const code = this.findCode(who);
    if (!code) return;
    const office = this.data.offices[code];
    const name = office.members[who].name;
    delete office.members[who];
    const conn = this.live.get(code)?.get(who);
    if (conn) { conn.res.end(); this.live.get(code).delete(who); }
    if (!Object.keys(office.members).length) { delete this.data.offices[code]; this.live.delete(code); return; }
    this.pushFeed(code, { who, kind: 'left', name }, now);
    this.broadcast(code, 'members', this.view(code, Object.keys(office.members)[0]).members);
  }

  async feed(runId, code, item, now = Date.now()) {
    await this.load();
    const who = whoOf(runId);
    if (!this.data.offices[code]?.members[who]) return 'você não está neste escritório';
    this.pushFeed(code, { who, name: this.data.offices[code].members[who].name, ...item }, now);
    await this.persist();
    return { ok: true };
  }

  /** Presença (o que a pessoa está fazendo agora) e emotes não ficam gravados: só são repassados. */
  async status(runId, code, activity, level) {
    await this.load();
    const who = whoOf(runId);
    const office = this.data.offices[code];
    if (!office?.members[who]) return 'você não está neste escritório';
    if (!ACTIVITIES.includes(activity)) return 'atividade inválida';
    const status = { activity, at: Date.now() };
    const conn = this.live.get(code)?.get(who);
    if (conn) conn.status = status;
    if (int(level, 0, MAX_LEVEL) && office.members[who].level !== level) { office.members[who].level = level; await this.persist(); }
    this.broadcast(code, 'presence', { who, online: !!conn, status, level: office.members[who].level });
    return { ok: true };
  }

  async emote(runId, code, emote) {
    await this.load();
    const who = whoOf(runId);
    if (!this.data.offices[code]?.members[who]) return 'você não está neste escritório';
    if (!EMOTES.includes(emote)) return 'emote inválido';
    this.broadcast(code, 'emote', { who, emote, at: Date.now() });
    return { ok: true };
  }

  /** Abre o fluxo de eventos de um membro (substitui um fluxo anterior do mesmo membro). */
  connect(code, who, res) {
    if (!this.live.has(code)) this.live.set(code, new Map());
    const live = this.live.get(code);
    const previous = live.get(who);
    if (previous && previous.res !== res) previous.res.end();
    live.set(who, { res, status: previous?.status ?? null });
    this.broadcast(code, 'presence', { who, online: true, status: live.get(who).status, level: this.data.offices[code].members[who]?.level });
  }

  disconnect(code, who, res) {
    const live = this.live.get(code);
    if (live?.get(who)?.res !== res) return;
    live.delete(who);
    if (!live.size) this.live.delete(code);
    this.broadcast(code, 'presence', { who, online: false, status: null });
  }

  broadcast(code, event, data) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const { res } of this.live.get(code)?.values() ?? []) res.write(payload);
  }

  ping() {
    for (const code of this.live.keys()) if (this.data?.offices[code] && this.expire(code)) void this.persist();
    for (const live of this.live.values()) for (const { res } of live.values()) res.write(': ping\n\n');
  }
}

/** Limita chamadas por chave (uma a cada `seconds`). */
function limiter(seconds) {
  const last = new Map();
  return (key, nowMs = Date.now()) => {
    if (nowMs - (last.get(key) ?? -Infinity) < seconds * 1000) return false;
    last.set(key, nowMs);
    if (last.size > 20_000) last.clear();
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

/** Atende /api/office (POST com `action`) e /api/office/stream (SSE). Devolve false para outras URLs. */
export function officeHandler(offices) {
  const limits = { create: limiter(5), join: limiter(2), hello: limiter(2), leave: limiter(2), status: limiter(4), feed: limiter(1), emote: limiter(2), propose: limiter(5), work: limiter(3) };
  const timer = setInterval(() => offices.ping(), HEARTBEAT_MS);
  timer.unref?.();
  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    if (url.pathname === '/api/office/stream') {
      await offices.load();
      const code = url.searchParams.get('code');
      const who = validCode(code) ? offices.whoByKey(code, url.searchParams.get('key')) : null;
      if (!who) { json(res, 403, { error: 'chave inválida' }); return true; }
      // X-Accel-Buffering: o nginx repassa cada evento na hora, sem mudar a configuração dele.
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' });
      res.write('retry: 5000\n\n');
      offices.connect(code, who, res);
      req.on('close', () => offices.disconnect(code, who, res));
      return true;
    }
    if (url.pathname !== '/api/office') return false;
    if (req.method !== 'POST') { json(res, 405, { error: 'método não permitido' }); return true; }
    try {
      const body = await readJson(req);
      const { action, id, code } = body ?? {};
      if (!Object.hasOwn(limits, action)) { json(res, 400, { error: 'ação inválida' }); return true; }
      if (!validRunId(id)) { json(res, 400, { error: 'id inválido' }); return true; }
      if (action !== 'create' && !validCode(code)) { json(res, 400, { error: 'código inválido' }); return true; }
      const ip = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress ?? '');
      if (!limits[action](action === 'create' ? ip : `${ip}:${id}`)) { json(res, 429, { error: 'calma, espere uns segundos' }); return true; }
      let result;
      if (action === 'create' || action === 'join' || action === 'hello') {
        const member = validateMember(body);
        if (typeof member === 'string') { json(res, 400, { error: member }); return true; }
        result = action === 'create' ? await offices.create(id, member) : action === 'join' ? await offices.join(id, code, member) : await offices.hello(id, code, member);
      } else if (action === 'leave') result = await offices.leave(id, code);
      else if (action === 'status') result = await offices.status(id, code, body.activity, body.level);
      else if (action === 'emote') result = await offices.emote(id, code, body.emote);
      else if (action === 'propose') result = await offices.propose(id, code, body.template, body.size);
      else if (action === 'work') result = await offices.work(id, code, body.project, body.phase, body.hours);
      else {
        const item = validateFeed(body);
        result = typeof item === 'string' ? item : await offices.feed(id, code, item);
      }
      if (typeof result === 'string') json(res, 400, { error: result });
      else json(res, 200, result);
    } catch { json(res, 400, { error: 'pedido inválido' }); }
    return true;
  };
}
