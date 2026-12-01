import { useSyncExternalStore } from 'react';
import { claimCoopReward, stopCoopTask, takeCoopHours } from '../engine/coop-engine';
import { createStore } from '../store/create-store';
import type { GameState } from '../types';

/**
 * Escritório compartilhado (ver scripts/office.mjs). Cada colega joga a própria carreira; aqui só chegam
 * presença, mural e emotes. Fica fora do estado do jogo: nada disso entra no save além do código.
 */
export type FeedKind = 'delivered' | 'promoted' | 'certified' | 'achievement' | 'joined' | 'left' | 'project' | 'projectdone' | 'projectfailed' | 'badge' | 'renamed';
/** Placar da equipe (pontos = horas de projeto em equipe + bônus por projeto concluído). */
export interface TeamStats { points: number; weekPoints: number; hours: number; projects: number; deliveries: number }
export interface OfficeRankRow { name: string; members: string[]; points: number; weekPoints: number; projects: number; hours: number; badges: number; mine: boolean }
export interface OfficeRanking { total: number; week: OfficeRankRow[]; all: OfficeRankRow[]; mine: (OfficeRankRow & { position: number | null; weekPosition: number | null }) | null }
const NO_STATS: TeamStats = { points: 0, weekPoints: 0, hours: 0, projects: 0, deliveries: 0 };
export interface Project {
  id: string; template: string; size: 'm' | 'l' | 'xl'; by: string; created: number; deadline: number;
  phases: { need: number; done: Record<string, number> }[]; status: 'open' | 'done' | 'failed'; closedAt: number;
}
export const phaseDone = (p: Project, i: number) => Object.values(p.phases[i]!.done).reduce((a, b) => a + b, 0);
export const phaseRatio = (p: Project, i: number) => Math.min(1, phaseDone(p, i) / p.phases[i]!.need);
/** A fase está travada esperando a anterior avançar. */
export const phaseBlocked = (p: Project, i: number) => i > 0 && phaseRatio(p, i) >= phaseRatio(p, i - 1) - 1e-6 && phaseRatio(p, i) < 1;
export const hoursOf = (p: Project, who: string) => p.phases.reduce((a, ph) => a + (ph.done[who] ?? 0), 0);
export const contributors = (p: Project) => new Set(p.phases.flatMap((ph) => Object.keys(ph.done).filter((w) => (ph.done[w] ?? 0) > 0))).size;
export interface FeedItem { at: number; who: string; name: string; kind: FeedKind; ref?: string | number }
export interface Member {
  who: string; name: string; company: string; level: number;
  look: { skin: number; hair: number; hairStyle: number; shirt: number };
  online: boolean; status: { activity: string; at: number; place?: Place } | null;
}
/** Onde você está: 'home' (home office, sozinho) ou 'office' (escritório da equipe, tipo coworking). */
export type Place = 'home' | 'office';
export interface Emote { who: string; emote: string; at: number }
export const EMOTES: Record<string, string> = { wave: '👋', coffee: '☕', party: '🎉', help: '🆘', fire: '🔥', thumbs: '👍' };

export interface OfficeState {
  code: string | null;
  you: string | null;
  members: Member[];
  feed: FeedItem[];
  emotes: Emote[];
  projects: Project[];
  connected: boolean;
  name: string;
  stats: TeamStats;
  badges: Record<string, number>;
  /** Só desta sessão: ao abrir o jogo você começa em casa. */
  place: Place;
}
const EMPTY: OfficeState = { code: null, you: null, members: [], feed: [], emotes: [], projects: [], connected: false, name: '', stats: NO_STATS, badges: {}, place: 'home' };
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

interface Team { name: string; stats: TeamStats; badges: Record<string, number> }
interface View extends Partial<Team> { code: string; you: string; key: string; members: Member[]; feed: FeedItem[]; projects: Project[] }

let source: EventSource | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let heartbeat: ReturnType<typeof setInterval> | null = null;
let current: (() => GameState | null) | null = null;
let coopTimer: ReturnType<typeof setInterval> | null = null;
/** Chave do fluxo (só identifica o seu escritório no ranking; muda quando o servidor reinicia). */
let streamKey: string | null = null;
/** Porta de escrita no jogo (o `act` da store), para o serviço não depender dela diretamente. */
export type Apply = <R>(fn: (s: GameState) => R) => R | undefined;

function apply(v: View) {
  officeStore.set({ code: v.code, you: v.you, members: v.members, feed: v.feed, projects: v.projects ?? [], name: v.name ?? '', stats: v.stats ?? NO_STATS, badges: v.badges ?? {} });
}
function upsertProject(p: Project) {
  const list = officeStore.get().projects;
  officeStore.set({ projects: list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [p, ...list] });
}

/** Projeto encerrado em que você trabalhou: recebe a sua parte (uma vez só). */
function settle(getGame: () => GameState | null, act: Apply) {
  const g = getGame();
  const you = officeStore.get().you;
  if (!g || !you) return;
  for (const p of officeStore.get().projects) {
    if (p.status === 'open' || g.coopClaimed.includes(p.id)) continue;
    const hours = hoursOf(p, you);
    if (hours > 0) act((s) => claimCoopReward(s, p.id, p.template, hours, contributors(p), p.status === 'done'));
    else if (g.coopTask?.project === p.id) act(stopCoopTask);
  }
}

/** A cada 15 s: envia as horas trabalhadas no projeto; larga a tarefa se o projeto acabou. */
async function flushCoop(getGame: () => GameState | null, act: Apply) {
  const g = getGame();
  if (!g?.coopTask || !g.office || !officeStore.get().connected) return;
  const project = officeStore.get().projects.find((p) => p.id === g.coopTask!.project);
  if (!project || project.status !== 'open') { if (!project) act(stopCoopTask); return; }
  const batch = act(takeCoopHours);
  if (!batch) return;
  const r = await call<{ accepted: number; project: Project }>({ action: 'work', id: g.runId, code: g.office, ...batch });
  if (typeof r !== 'string') upsertProject(r.project);
  settle(getGame, act);
}
function patchMember(who: string, patch: Partial<Member>) {
  officeStore.set({ members: officeStore.get().members.map((m) => (m.who === who ? { ...m, ...patch } : m)) });
}

/** Abre (ou reabre) a conexão com o escritório. */
export async function openOffice(getGame: () => GameState | null, act: Apply) {
  const onGone = () => { act((s) => { s.office = null; if (s.coopTask) stopCoopTask(s); }); };
  closeOffice();
  current = getGame;
  const g = getGame();
  if (!g?.office || !officeAvailable()) return;
  const v = await call<View>({ action: 'hello', id: g.runId, code: g.office, ...member(g) });
  if (current !== getGame) return; // trocou de jogo enquanto esperava
  if (typeof v === 'string') {
    if (v.includes('não está') || v.includes('não encontrado')) { officeStore.set(EMPTY); onGone(); }
    else retry = setTimeout(() => void openOffice(getGame, act), 15_000);
    return;
  }
  apply(v);
  streamKey = v.key;
  settle(getGame, act);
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
  source.addEventListener('project', (e) => {
    upsertProject(JSON.parse((e as MessageEvent).data) as Project);
    settle(getGame, act);
  });
  source.addEventListener('team', (e) => {
    const t = JSON.parse((e as MessageEvent).data) as Team;
    officeStore.set({ name: t.name, stats: t.stats, badges: t.badges });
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
    retry = setTimeout(() => void openOffice(getGame, act), 5000);
  });
  heartbeat = setInterval(() => sendStatus(getGame()), 60_000);
  coopTimer = setInterval(() => void flushCoop(getGame, act), 15_000);
}

export function closeOffice() {
  source?.close(); source = null;
  if (retry) clearTimeout(retry);
  if (heartbeat) clearInterval(heartbeat);
  if (coopTimer) clearInterval(coopTimer);
  retry = null; heartbeat = null; coopTimer = null;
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
/** Propõe um projeto em equipe (id de src/data/coop e tamanho). */
export async function proposeProject(g: GameState, template: string, size: string): Promise<Project | string> {
  if (!g.office) return 'offline';
  const r = await call<Project>({ action: 'propose', id: g.runId, code: g.office, template, size });
  if (typeof r !== 'string') upsertProject(r);
  return r;
}
/** Dá (ou troca) o nome do escritório, que aparece no ranking. Qualquer membro pode. */
export async function renameOffice(g: GameState, name: string): Promise<string | null> {
  if (!g.office) return 'offline';
  const r = await call<Team>({ action: 'rename', id: g.runId, code: g.office, name });
  if (typeof r === 'string') return r;
  officeStore.set({ name: r.name, stats: r.stats, badges: r.badges });
  return null;
}
/** Ranking dos escritórios; com a chave do fluxo, o seu vem marcado. */
export async function fetchOfficeRanking(): Promise<OfficeRanking> {
  if (!officeAvailable()) throw new Error('offline');
  const { code } = officeStore.get();
  const res = await fetch(code && streamKey ? `/api/office/ranking?code=${code}&key=${streamKey}` : '/api/office/ranking', { cache: 'no-store' });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as OfficeRanking;
}
/** Nome para mostrar: o escolhido ou "Escritório de <primeiro membro>". */
export const officeTitle = (name: string, members: string[]): [string, string] =>
  name ? [name, name] : [`Escritório de ${members[0] ?? '?'}`, `${members[0] ?? '?'}’s office`];
export async function leaveOffice(g: GameState): Promise<void> {
  if (g.office) await call({ action: 'leave', id: g.runId, code: g.office });
  closeOffice();
  officeStore.set(EMPTY);
  streamKey = null;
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
    const place = officeStore.get().place;
    const key = `${now.activity}:${now.level}:${place}:${Math.floor(Date.now() / 60_000)}`;
    if (key === lastStatus) return;
    lastStatus = key; lastStatusAt = Date.now();
    void call({ action: 'status', id: now.runId, code: now.office, activity: now.activity, level: now.level, place });
  }, wait);
}
/** Vai ao escritório da equipe ou volta para o home office; os colegas veem pela presença. */
export function goTo(g: GameState, place: Place) {
  if (officeStore.get().place === place) return;
  officeStore.set({ place: g.office ? place : 'home' });
  sendStatus(g);
}
/** Colegas (sem você) que estão no escritório da equipe agora. */
export const inTheRoom = (o: OfficeState) =>
  o.members.filter((m) => m.who !== o.you && m.online && m.status?.place === 'office' && m.status.activity !== 'sleep');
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
