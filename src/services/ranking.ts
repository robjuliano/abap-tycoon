import { careerDay } from '../engine/game-engine';
import type { Difficulty, GameState } from '../types';

/** Uma linha pública do ranking geral (ver scripts/ranking.mjs). */
/** `day`: dia em que chegou ao cargo (decide a posição). `played`: dias de carreira até agora (só informativo). */
export interface RankRow { name: string; company: string; difficulty: Difficulty; level: number; day: number; played: number; at: string }
export interface RankView { total: number; top: RankRow[]; me: (RankRow & { position: number }) | null; position?: number | null }

const API = '/api/ranking';
/** Aberto como arquivo local (file://) não há servidor: o ranking fica indisponível. */
export const rankingAvailable = () => typeof location !== 'undefined' && location.protocol.startsWith('http');

export async function fetchRanking(runId?: string): Promise<RankView> {
  if (!rankingAvailable()) throw new Error('offline');
  const res = await fetch(runId ? `${API}?id=${runId}` : API, { cache: 'no-store' });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as RankView;
}

/** Envia a marca da carreira (só depois da primeira promoção). Devolve a posição ou null. */
export async function submitRanking(s: GameState): Promise<number | null> {
  if (!rankingAvailable() || s.level < 1) return null;
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: s.runId, name: s.character.name, company: s.character.company, difficulty: s.difficulty, level: s.level, day: s.levelDay, played: Math.max(s.levelDay, careerDay(s)) }),
    });
    if (!res.ok) return null;
    return ((await res.json()) as RankView).position ?? null;
  } catch { return null; }
}
