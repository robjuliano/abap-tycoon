import type { GameState, L, Notice, Sfx } from '../types';

export function notify(s: GameState, text: L, tone: Notice['tone'] = 'info', sfx?: Sfx) {
  const id = s.nextId++;
  s.notices = [...s.notices.slice(-19), { id, text, tone, sfx }];
  if (tone !== 'achievement') s.log = [{ id, day: Math.floor(s.time / 1440) + 1, text, tone }, ...s.log].slice(0, 40);
}
export const join = (pt: string, en: string): L => [pt, en];
