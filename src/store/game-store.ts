import { useSyncExternalStore } from 'react';
import { TIME } from '../config/balance';
import { careerDay, createGame, isBlocked, tick } from '../engine/game-engine';
import { advanceTutorial } from '../engine/tutorial';
import { virtualMinutes } from '../engine/time-engine';
import { audio } from '../services/audio';
import { setAnalyticsEnabled, track } from '../services/analytics';
import { closeOffice, officeAfterChange, openOffice } from '../services/office';
import { submitRanking } from '../services/ranking';
import { loadGame, parseSave, saveGame, storage, SAVE_KEY } from '../services/save';
import type { Character, Difficulty, GameState, Lang, Notice, Speed } from '../types';
import { createStore } from './create-store';

export type Screen = 'title' | 'new' | 'game';
export type Panel = 'tickets' | 'study' | 'shop' | 'career' | 'skills' | 'finance' | 'achievements' | 'settings' | 'help' | 'credits' | 'rest' | 'ranking' | 'office' | null;
export interface Settings { lang: Lang; music: number; sfx: number; ambience: number; secondsPerDay: number; autosave: boolean; stats: boolean }

const SETTINGS_KEY = 'abap-tycoon:settings';
const DEFAULTS: Settings = { lang: 'pt', music: 0.35, sfx: 0.6, ambience: 0.3, secondsPerDay: TIME.realSecondsPerDay, autosave: true, stats: true };
function loadSettings(): Settings {
  try {
    const raw = JSON.parse(storage.read(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    const s = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) if (typeof raw[k] === typeof s[k]) (s as Record<string, unknown>)[k] = raw[k];
    return s;
  } catch { return DEFAULTS; }
}

export interface AppState {
  screen: Screen;
  panel: Panel;
  game: GameState | null;
  settings: Settings;
  challenge: string | null;
  exam: string | null;
  toasts: Notice[];
  hasSave: boolean;
  savedAt: number;
  saveFailed: boolean;
}
export const store = createStore<AppState>({
  screen: 'title', panel: null, game: null, settings: loadSettings(), challenge: null, exam: null,
  toasts: [], hasSave: !!loadGame(), savedAt: 0, saveFailed: false,
});
setAnalyticsEnabled(store.get().settings.stats);
export const useStore = () => useSyncExternalStore(store.subscribe, store.get);

let lastNotice = 0;
function flushNotices(game: GameState) {
  const fresh = game.notices.filter((n) => n.id > lastNotice);
  if (!fresh.length) return;
  lastNotice = fresh[fresh.length - 1]!.id;
  const sounds = new Set(fresh.map((n) => n.sfx).filter(Boolean));
  sounds.forEach((s) => audio.play(s!));
  store.set({ toasts: [...store.get().toasts, ...fresh].slice(-4) });
  for (const n of fresh) setTimeout(() => store.set({ toasts: store.get().toasts.filter((x) => x.id !== n.id) }), n.tone === 'achievement' ? 7000 : 5000);
}

export function save(manual = false): boolean {
  const { game } = store.get();
  if (!game) return false;
  const ok = saveGame(game);
  store.set({ saveFailed: !ok, hasSave: ok || store.get().hasSave, savedAt: manual && ok ? Date.now() : store.get().savedAt });
  return ok;
}

/** Envia a marca ao ranking geral e avisa a posição (silencioso se offline). */
let toastId = -1;
function report(game: GameState, announce: boolean) {
  void submitRanking(game).then((position) => {
    if (!position || !announce) return;
    const n: Notice = { id: toastId--, text: [`Você está em #${position} no ranking geral!`, `You are #${position} in the global ranking!`], tone: 'info' };
    store.set({ toasts: [...store.get().toasts, n].slice(-4) });
    setTimeout(() => store.set({ toasts: store.get().toasts.filter((x) => x.id !== n.id) }), 6000);
  });
}

/** Única porta de escrita no estado do jogo: clona, aplica e publica. */
export function act<R>(fn: (draft: GameState) => R): R | undefined {
  const current = store.get().game;
  if (!current) return undefined;
  const draft = structuredClone(current);
  const result = fn(draft);
  advanceTutorial(draft);
  store.set({ game: draft });
  flushNotices(draft);
  if (store.get().settings.autosave) save();
  if (draft.level > current.level) { report(draft, true); track({ kind: 'level', level: draft.level }); }
  officeAfterChange(current, draft);
  if (draft.office !== current.office) connectOffice();
  return result;
}

/** Liga (ou desliga) o escritório compartilhado do jogo aberto. */
function connectOffice() {
  void openOffice(() => store.get().game, () => act((s) => { s.office = null; }));
}

function enter(game: GameState) {
  lastNotice = 0;
  store.set({ game, screen: 'game', panel: null, challenge: null, exam: null, toasts: [] });
  flushNotices(game);
  save();
  // Reenvia ao continuar: cobre envios que falharam e saves anteriores ao ranking.
  report(game, false);
  connectOffice();
}
export function newGame(character: Character, difficulty: Difficulty, tutorial: boolean) {
  enter(createGame(character, difficulty, Date.now() | 0, tutorial));
  track({ kind: 'new', difficulty, tutorial });
}
export function continueGame() {
  const g = loadGame();
  if (g) enter(g);
  else store.set({ hasSave: false });
}
export function importGame(text: string) {
  enter(parseSave(text));
}
export function deleteSave() {
  storage.remove(SAVE_KEY);
  closeOffice();
  store.set({ game: null, screen: 'title', panel: null, hasSave: false });
}
export function quitToTitle() {
  save();
  closeOffice();
  store.set({ screen: 'title', panel: null, challenge: null, exam: null });
}
export function updateSettings(patch: Partial<Settings>) {
  const settings = { ...store.get().settings, ...patch };
  storage.write(SETTINGS_KEY, JSON.stringify(settings));
  store.set({ settings });
  audio.setVolumes(settings);
  setAnalyticsEnabled(settings.stats);
}
export const setSpeed = (speed: Speed) => act((g) => { g.speed = speed; });

/** Relógio real → motor de simulação. Chamado por um único intervalo. */
let sinceSave = 0;
let lastDayReport = 0;
export function frame(realSeconds: number) {
  const { game, screen, settings, challenge, exam, panel } = store.get();
  if (screen !== 'game' || !game || !game.speed || isBlocked(game) || challenge || exam || panel || document.hidden) return;
  const minutes = virtualMinutes(realSeconds, game.speed, game.activity === 'sleep', settings.secondsPerDay);
  const draft = structuredClone(game);
  tick(draft, minutes);
  store.set({ game: draft });
  flushNotices(draft);
  officeAfterChange(game, draft);
  // Os dias de carreira continuam contando no ranking enquanto a pessoa joga (no máximo um envio por minuto).
  if (draft.level >= 1 && careerDay(draft) !== careerDay(game) && Date.now() - lastDayReport > 60_000) { lastDayReport = Date.now(); report(draft, false); }
  sinceSave += realSeconds;
  if (settings.autosave && sinceSave > 5) { sinceSave = 0; save(); }
}
