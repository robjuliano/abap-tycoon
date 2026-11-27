import type { GameState } from '../types';

/** PRNG determinístico (mulberry32) guardado no save. */
export function random(s: Pick<GameState, 'seed'>): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: Pick<GameState, 'seed'>, list: readonly T[]): T =>
  list[Math.floor(random(s) * list.length)]!;
export const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));
