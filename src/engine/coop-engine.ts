import { COOP } from '../config/balance';
import { COOP_PROJECT } from '../data/coop';
import type { GameState } from '../types';
import { transact } from './economy-engine';
import { join, notify } from './feedback';
import { attributes, buffFactor, checkAchievements, energyFactor, gear, stressFactor } from './progression-engine';
import { addReputation } from '../utils/reputation';

/**
 * Projetos em equipe (multiplayer B2), do lado do jogador. O motor só acumula as horas trabalhadas
 * no projeto e paga a recompensa; quem soma as horas de todos é o servidor (scripts/office.mjs).
 */

/** Ritmo de trabalho no projeto: o mesmo de um chamado, sem os efeitos específicos do chamado. */
export const coopSpeed = (s: GameState) =>
  (0.7 + attributes(s).productivity / 60) * (1 + gear(s).speed) * energyFactor(s) * stressFactor(s) * buffFactor(s);

/** Passa a trabalhar no projeto (o chamado em andamento espera). */
export function startCoopTask(s: GameState, project: string, phase: number) {
  if (s.collapsed || !Number.isInteger(phase) || phase < 0 || phase > 3) return false;
  if (s.coopTask && (s.coopTask.project !== project || s.coopTask.phase !== phase)) s.coopPending = 0;
  s.coopTask = { project, phase };
  s.activity = 'work';
  s.resume = 'work';
  s.emote = null;
  return true;
}
export function stopCoopTask(s: GameState) {
  s.coopTask = null;
  if (s.activity === 'work') s.activity = 'idle';
}
export function progressCoop(s: GameState, hours: number) {
  if (s.coopTask) s.coopPending += hours * coopSpeed(s);
}
/** Entrega as horas acumuladas para envio ao servidor e zera o acumulado. */
export function takeCoopHours(s: GameState): { project: string; phase: number; hours: number } | null {
  if (!s.coopTask || s.coopPending < COOP.minSend) return null;
  const hours = Math.round(s.coopPending * 100) / 100;
  s.coopPending = 0;
  return { ...s.coopTask, hours };
}

/**
 * Recompensa de um projeto encerrado, proporcional às horas que você pôs nele. Concluído no prazo:
 * dinheiro, XP e reputação, com bônus por colega que também trabalhou. Prazo estourado: nada.
 */
export function coopReward(hours: number, contributors: number, success: boolean) {
  if (!success || hours <= 0) return { money: 0, xp: 0, rep: 0 };
  const team = 1 + COOP.teamBonus * Math.max(0, Math.min(3, contributors - 1));
  return { money: Math.round(hours * COOP.moneyPerHour * team / 10) * 10, xp: Math.round(hours * COOP.xpPerHour * team), rep: COOP.rep };
}
export function claimCoopReward(s: GameState, projectId: string, template: string, hours: number, contributors: number, success: boolean) {
  if (s.coopClaimed.includes(projectId)) return false;
  s.coopClaimed = [projectId, ...s.coopClaimed].slice(0, 50);
  if (s.coopTask?.project === projectId) stopCoopTask(s);
  const title = COOP_PROJECT[template]?.title ?? ['Projeto em equipe', 'Team project'];
  const r = coopReward(hours, contributors, success);
  if (!r.money) {
    if (hours > 0) notify(s, join(`O projeto “${title[0]}” estourou o prazo. Sem pagamento desta vez.`, `The “${title[1]}” project missed its deadline. No payment this time.`), 'bad', 'error');
    return true;
  }
  transact(s, r.money, join(`Projeto em equipe: ${title[0]}`, `Team project: ${title[1]}`));
  s.xp += r.xp;
  addReputation(s, r.rep);
  s.stats.coop += 1;
  notify(s, join(`Projeto “${title[0]}” entregue em equipe! +R$ ${r.money}, +${r.xp} XP`, `Team project “${title[1]}” delivered! +R$ ${r.money}, +${r.xp} XP`), 'good', 'promo');
  checkAchievements(s);
  return true;
}
