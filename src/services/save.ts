import { SAVE_VERSION, createGame, newRunId } from '../engine/game-engine';
import { ACHIEVEMENTS } from '../data/achievements';
import { EVENT } from '../data/events';
import { MAX_PLAYABLE } from '../data/career';
import { CERT, LEGACY_CERTS } from '../data/certifications';
import { GEAR } from '../data/equipment';
import { BOOSTS, CONSUMABLE, SUBSCRIPTION } from '../data/services';
import { SKILL } from '../data/skills';
import { CLIENT, TEMPLATE } from '../data/tickets';
import { INDEPENDENT } from '../config/balance';
import type { GameState } from '../types';

export const SAVE_KEY = 'abap-tycoon:save';
const GAME_ID = 'abap-tycoon';
type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Cada entrada leva um save da versão N para N+1. */
export const MIGRATIONS: Record<number, (s: Json) => Json> = {
  // v1 (pré-lançamento): sem rodízio de desafios/eventos e com "coffee" no lugar de coffeeToday.
  1: ({ coffee, ...s }) => ({ ...s, version: 2, coffeeToday: typeof coffee === 'number' ? coffee : 0, seenChallenges: [], recentEvents: [], salaryBonus: 0 }),
  // v2: sem ranking. O dia da última promoção não foi guardado; usa o dia atual (nunca melhora a marca real).
  2: (s) => ({ ...s, version: 3, runId: newRunId(), levelDay: typeof s.time === 'number' ? Math.floor(s.time / 1440) + 1 : 1 }),
  // v3: loja sem consumíveis nem assinaturas.
  3: (s) => ({ ...s, version: 4, subscriptions: [], cooldowns: {}, boosts: {} }),
  // v4: três certificações avulsas viram trilhas; ninguém perde o que conquistou.
  4: (s) => ({
    ...s, version: 5, examFails: {},
    certifications: Array.isArray(s.certifications) ? [...new Set(s.certifications.map((id: unknown) => LEGACY_CERTS[String(id)] ?? id))] : [],
  }),
  // v5: épicos entregues passam a contar. O histórico guarda as últimas entregas: é o ponto de partida.
  5: (s) => ({
    ...s, version: 6,
    stats: { ...(s.stats as object), epics: Array.isArray(s.history) ? s.history.filter((t: { complexity?: unknown }) => t?.complexity === 'epic').length : 0 },
  }),
  // v6: sem escritório compartilhado.
  6: (s) => ({ ...s, version: 7, office: null }),
  // v7: sem projetos em equipe.
  7: (s) => ({ ...s, version: 8, coopTask: null, coopPending: 0, coopClaimed: [], stats: { ...(s.stats as object), coop: 0 } }),
  // v8: ninguém era consultor independente ainda.
  8: (s) => ({ ...s, version: 9, clients: {}, monthBilled: 0, slowUntil: 0, negotiated: [] }),
};

export function serialize(state: GameState): string {
  return JSON.stringify({ game: GAME_ID, version: SAVE_VERSION, savedAt: new Date().toISOString(), state });
}

function sameShape(value: unknown, model: unknown, path: string) {
  if (typeof model === 'number') { if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(path); }
  else if (typeof model === 'string' || typeof model === 'boolean') { if (typeof value !== typeof model) throw new Error(path); }
  else if (Array.isArray(model)) { if (!Array.isArray(value)) throw new Error(path); }
  else if (isObject(model)) {
    if (!isObject(value)) throw new Error(path);
    for (const k of Object.keys(model)) sameShape(value[k], model[k], `${path}.${k}`);
  }
}
const strings = (v: unknown, known?: (id: string) => boolean) =>
  (v as unknown[]).filter((x): x is string => typeof x === 'string' && (!known || known(x)));
const STAGES = ['OPEN', 'ANALYSIS', 'DEVELOPMENT', 'UNIT_TEST', 'DEV_COMPLETE', 'QAS', 'UAT', 'PRD', 'COMPLETED'];
const COMPLEXITY = ['easy', 'medium', 'hard', 'advanced', 'epic'];
function validTicket(t: unknown, model: unknown): boolean {
  if (!isObject(t) || !isObject(model)) return false;
  for (const [k, v] of Object.entries(model)) {
    if (v === null || Array.isArray(v)) continue;
    if (typeof t[k] !== typeof v || (typeof v === 'number' && !Number.isFinite(t[k]))) return false;
  }
  return !!TEMPLATE[t.templateId as string] && STAGES.includes(t.stage as string) && COMPLEXITY.includes(t.complexity as string)
    && Array.isArray(t.variant) && t.variant.every((x) => typeof x === 'string') && ['rush', 'balanced', 'careful'].includes(t.approach as string);
}
const isText = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'string');

/** Lê, migra e valida um save. Lança Error com mensagem curta se for inválido. */
export function parseSave(text: string): GameState {
  if (text.length > 2_000_000) throw new Error('too-large');
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('json'); }
  if (!isObject(raw) || raw.game !== GAME_ID || !isObject(raw.state) || typeof raw.version !== 'number') throw new Error('format');
  let data = raw.state;
  let version = raw.version;
  if (version > SAVE_VERSION) throw new Error('newer');
  while (version < SAVE_VERSION) {
    const m = MIGRATIONS[version];
    if (!m) throw new Error('version');
    data = m(data);
    version += 1;
  }
  const model = createGame({ name: 'x', company: 'x', skin: 0, hair: 0, hairStyle: 0, shirt: 0 }, 'normal', 1);
  sameShape(data, model, 'state');
  const s = data as unknown as GameState;
  if (!['relaxed', 'normal', 'hard'].includes(s.difficulty)) throw new Error('state.difficulty');
  if (![0, 1, 2, 4, 8].includes(s.speed)) s.speed = 1;
  if (!Number.isInteger(s.level) || s.level < 0 || s.level > MAX_PLAYABLE) throw new Error('state.level');
  if (!['idle', 'work', 'study', 'rest', 'sleep', 'leisure'].includes(s.activity)) s.activity = 'idle';
  s.skills = strings(s.skills, (id) => !!SKILL[id]);
  s.courses = strings(s.courses, (id) => !!SKILL[id]);
  s.equipment = strings(s.equipment, (id) => !!GEAR[id]);
  s.subscriptions = strings(s.subscriptions, (id) => !!SUBSCRIPTION[id]);
  const times = (v: Record<string, number>, known: (id: string) => boolean) =>
    Object.fromEntries(Object.entries(v).filter(([id, t]) => known(id) && Number.isFinite(t)));
  s.cooldowns = times(s.cooldowns, (id) => !!CONSUMABLE[id]);
  s.boosts = times(s.boosts, (id) => !!BOOSTS[id]);
  s.certifications = strings(s.certifications, (id) => !!CERT[id]);
  if (s.office !== null && (typeof s.office !== 'string' || !/^[A-Z2-9]{6}$/.test(s.office))) s.office = null;
  const task = s.coopTask as unknown as { project?: unknown; phase?: unknown } | null;
  if (task !== null && (typeof task?.project !== 'string' || !/^[a-f0-9]{8}$/.test(task.project) || !Number.isInteger(task.phase) || (task.phase as number) < 0 || (task.phase as number) > 3)) s.coopTask = null;
  if (!Number.isFinite(s.coopPending) || s.coopPending < 0) s.coopPending = 0;
  s.coopClaimed = strings(s.coopClaimed).slice(0, 50);
  s.clients = Object.fromEntries(Object.entries(s.clients).filter(([name, v]) => !!CLIENT[name] && Number.isFinite(v)).map(([n, v]) => [n, Math.max(INDEPENDENT.clientRepMin, Math.min(INDEPENDENT.clientRepMax, v))]));
  if (!Number.isFinite(s.monthBilled) || s.monthBilled < 0) s.monthBilled = 0;
  if (!Number.isFinite(s.slowUntil)) s.slowUntil = 0;
  s.negotiated = strings(s.negotiated).slice(0, 20);
  s.examFails = Object.fromEntries(Object.entries(s.examFails).filter(([id, t]) => !!CERT[id] && Number.isFinite(t)));
  s.achievements = strings(s.achievements, (id) => ACHIEVEMENTS.some((a) => a.id === id));
  s.recentEvents = strings(s.recentEvents);
  s.study = Object.fromEntries(Object.entries(s.study).filter(([id, v]) => !!SKILL[id] && Number.isFinite(v)));
  s.seenChallenges = strings(s.seenChallenges);
  const ticketModel = model.offers[0];
  s.offers = s.offers.filter((t) => validTicket(t, ticketModel));
  s.history = s.history.filter((t) => validTicket(t, ticketModel));
  if (s.ticket !== null && !validTicket(s.ticket, ticketModel)) throw new Error('state.ticket');
  if (s.studying !== null && !SKILL[s.studying]) s.studying = null;
  if (s.pendingEvent && !EVENT[s.pendingEvent.id]) s.pendingEvent = null;
  if (s.eventResult && !(isText(s.eventResult.title) && isText(s.eventResult.text) && isObject(s.eventResult.effects))) s.eventResult = null;
  if (s.emote && typeof s.emote.until !== 'number') s.emote = null;
  s.ledger = s.ledger.filter((e) => isObject(e) && isText(e.label) && typeof e.amount === 'number');
  s.log = s.log.filter((e) => isObject(e) && isText(e.text));
  if (!/^[a-f0-9]{32}$/.test(s.runId)) s.runId = newRunId();
  if (!Number.isInteger(s.levelDay) || s.levelDay < 1) s.levelDay = Math.floor(s.time / 1440) + 1;
  s.notices = [];
  return s;
}

/** Armazenamento tolerante a navegadores que bloqueiam o LocalStorage. */
export const storage = {
  read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } },
  write(key: string, value: string): boolean { try { localStorage.setItem(key, value); return true; } catch { return false; } },
  remove(key: string) { try { localStorage.removeItem(key); } catch { /* indisponível */ } },
};
export function loadGame(): GameState | null {
  const text = storage.read(SAVE_KEY);
  if (!text) return null;
  try { return parseSave(text); } catch { return null; }
}
export const saveGame = (s: GameState) => storage.write(SAVE_KEY, serialize(s));
