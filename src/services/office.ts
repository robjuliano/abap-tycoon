import { useSyncExternalStore } from 'react';
import { createStore } from '../store/create-store';
import type { GameState } from '../types';

/**
 * Escritório compartilhado (ver scripts/office.mjs). Cada colega joga a própria carreira; aqui só chegam
 * presença, mural e emotes. Fica fora do estado do jogo: nada disso entra no save além do código.
 */
export type FeedKind = 'delivered' | 'promoted' | 'certified' | 'achievement' | 'joined' | 'left';
export interface FeedItem { at: number; who: string; name: string; kind: FeedKind; ref?: string | number }
export interface Member {
  who: string; name: string; company: string; level: number;
  look: { skin: number; hair: number; hairStyle: number; shirt: number };
  online: boolean; status: { activity: string; at: number } | null;
}
export interface Emote { who: string; emote: string; at: number }
export const EMOTES: Record<string, string> = { wave: '👋', coffee: '☕', party: '🎉', help: '🆘', fire: '🔥', thumbs: '👍' };

export interface OfficeState {
  code: string | null;
  you: string | null;
  members: Member[];
  feed: FeedItem[];
  emotes: Emote[];
  connected: boolean;
}
const EMPTY: OfficeState = { code: null, you: null, members: [], feed: [], emotes: [], connected: false };
export const officeStore = createStore<OfficeState>(EMPTY);
export const useOffice = () => useSyncExternalStore(officeStore.subscribe, officeStore.get);

/** Aberto como arquivo local não há servidor: o escritório fica indisponível. */
export const officeAvailable = () => typeof location !== 'undefined' && location.protocol.startsWith('http');

const member = (g: GameState) => ({
  name: g.character.name, company: g.character.company, level: g.level,
  look: { skin: g.character.skin, hair: g.character.hair, hairStyle: g.character.hairStyle, shirt: g.character.shirt },
});

async function call<T>(body: Record<string, unknown>): Promise<T | string> {
  try {
    const res = await fetch('/api/office', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json()) as T & { error?: string };
    return res.ok ? data : data.error ?? `erro ${res.status}`;
  } catch { return 'sem conexão'; }
}

interface View { code: string; you: string; key: string; members: Member[]; feed: FeedItem[] }

let source: EventSource | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let heartbeat: ReturnType<typeof setInterval> | null = null;
let current: (() => GameState | null) | null = null;

function apply(v: View) {
  officeStore.set({ code: v.code, you: v.you, members: v.members, feed: v.feed });
}
function patchMember(who: string, patch: Partial<Member>) {
  officeStore.set({ members: officeStore.get().members.map((m) => (m.who === who ? { ...m, ...patch } : m)) });
}

/** Abre (ou reabre) a conexão com o escritório. `onGone` avisa quando a pessoa não está mais nele. */
export async function openOffice(getGame: () => GameState | null, onGone: () => void) {
  closeOffice();
  current = getGame;
  const g = getGame();
  if (!g?.office || !officeAvailable()) return;
  const v = await call<View>({ action: 'hello', id: g.runId, code: g.office, ...member(g) });
  if (current !== getGame) return; // trocou de jogo enquanto esperava
  if (typeof v === 'string') {
    if (v.includes('não está') || v.includes('não encontrado')) { officeStore.set(EMPTY); onGone(); }
    else retry = setTimeout(() => void openOffice(getGame, onGone), 15_000);
    return;
  }
  apply(v);
  source = new EventSource(`/api/office/stream?code=${v.code}&key=${v.key}`);
  source.addEventListener('open', () => { officeStore.set({ connected: true }); sendStatus(getGame()); });
  source.addEventListener('presence', (e) => {
    const p = JSON.parse((e as MessageEvent).data) as { who: string; online: boolean; status: Member['status']; level?: number };
    patchMember(p.who, { online: p.online, status: p.status, ...(p.level !== undefined ? { level: p.level } : {}) });
  });
  source.addEventListener('members', (e) => {
    const list = JSON.parse((e as MessageEvent).data) as Member[];
    if (!list.some((m) => m.who === officeStore.get().you)) { closeOffice(); officeStore.set(EMPTY); onGone(); return; }
    officeStore.set({ members: list });
  });
  source.addEventListener('feed', (e) => {
    officeStore.set({ feed: [JSON.parse((e as MessageEvent).data) as FeedItem, ...officeStore.get().feed].slice(0, 30) });
  });
  source.addEventListener('emote', (e) => {
    const em = JSON.parse((e as MessageEvent).data) as Emote;
    em.at = Date.now(); // relógio local: o balão some depois de alguns segundos
    officeStore.set({ emotes: [...officeStore.get().emotes.filter((x) => x.who !== em.who), em] });
    setTimeout(() => officeStore.set({ emotes: officeStore.get().emotes.filter((x) => x !== em) }), 5000);
  });
  // A chave do fluxo muda quando o servidor reinicia: se a conexão cair, pede uma chave nova.
  source.addEventListener('error', () => {
    officeStore.set({ connected: false });
    source?.close(); source = null;
    if (heartbeat) clearInterval(heartbeat);
    heartbeat = null;
    retry = setTimeout(() => void openOffice(getGame, onGone), 5000);
  });
  heartbeat = setInterval(() => sendStatus(getGame()), 60_000);
}

export function closeOffice() {
  source?.close(); source = null;
  if (retry) clearTimeout(retry);
  if (heartbeat) clearInterval(heartbeat);
  retry = null; heartbeat = null;
  officeStore.set({ connected: false });
}

export async function createOffice(g: GameState): Promise<View | string> {
  if (!officeAvailable()) return 'offline';
  return call<View>({ action: 'create', id: g.runId, ...member(g) });
}
export async function joinOffice(g: GameState, code: string): Promise<View | string> {
  if (!officeAvailable()) return 'offline';
  return call<View>({ action: 'join', id: g.runId, code: code.trim().toUpperCase(), ...member(g) });
}
export async function leaveOffice(g: GameState): Promise<void> {
  if (g.office) await call({ action: 'leave', id: g.runId, code: g.office });
  closeOffice();
  officeStore.set(EMPTY);
}

// O servidor aceita um aviso de mural por segundo e uma presença a cada 4 s: os envios fazem fila.
let lastStatus = '';
let statusTimer: ReturnType<typeof setTimeout> | null = null;
let lastStatusAt = 0;
export function sendStatus(g: GameState | null) {
  if (!g?.office || !officeStore.get().connected) return;
  if (statusTimer) return; // já há um envio marcado: ele lê o estado mais recente
  const wait = Math.max(0, lastStatusAt + 4500 - Date.now());
  statusTimer = setTimeout(() => {
    statusTimer = null;
    const now = current?.();
    if (!now?.office) return;
    const key = `${now.activity}:${now.level}:${Math.floor(Date.now() / 60_000)}`;
    if (key === lastStatus) return;
    lastStatus = key; lastStatusAt = Date.now();
    void call({ action: 'status', id: now.runId, code: now.office, activity: now.activity, level: now.level });
  }, wait);
}
export function sendEmote(g: GameState, emote: string) {
  if (g.office) void call({ action: 'emote', id: g.runId, code: g.office, emote });
}
const feedQueue: Record<string, unknown>[] = [];
let feeding = false;
function sendFeed(g: GameState, kind: FeedKind, ref: string | number) {
  if (!g.office || !officeStore.get().connected) return;
  feedQueue.push({ action: 'feed', id: g.runId, code: g.office, kind, ref });
  if (feeding) return;
  feeding = true;
  const next = () => {
    const body = feedQueue.shift();
    if (!body) { feeding = false; return; }
    void call(body).finally(() => setTimeout(next, 1100));
  };
  next();
}

/** Depois de cada mudança no jogo: avisa o mural do que aconteceu e atualiza a presença. */
export function officeAfterChange(before: GameState, after: GameState) {
  if (!after.office || before.runId !== after.runId) return;
  if (after.stats.completed > before.stats.completed && after.history[0]) sendFeed(after, 'delivered', after.history[0].templateId);
  if (after.level > before.level) sendFeed(after, 'promoted', after.level);
  for (const id of after.certifications) if (!before.certifications.includes(id)) sendFeed(after, 'certified', id);
  for (const id of after.achievements) if (!before.achievements.includes(id)) sendFeed(after, 'achievement', id);
  if (after.activity !== before.activity || after.level !== before.level) sendStatus(after);
}
