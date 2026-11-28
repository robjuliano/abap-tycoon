import { CHALLENGES, COFFEE, ECONOMY, EXAM, STUDY_HOURS } from '../config/balance';
import { ACHIEVEMENTS } from '../data/achievements';
import { CAREER, MAX_PLAYABLE, SENIOR_MILESTONE, TOP_CERTS } from '../data/career';
import { CERT } from '../data/certifications';
import { GEAR, type EquipmentEffect } from '../data/equipment';
import { BOOSTS, SUBSCRIPTION, type ServiceEffect } from '../data/services';
import { SKILL } from '../data/skills';
import type { Attr, Attributes, GameState, L } from '../types';
import { clamp } from '../utils/rng';
import { join, notify } from './feedback';

export function gear(s: GameState): Required<EquipmentEffect> {
  const total = { productivity: 0, quality: 0, speed: 0, workStress: 0, restEnergy: 0, workEnergy: 0 };
  for (const effect of activeEffects(s)) {
    for (const [k, v] of Object.entries(effect)) if (k in total) total[k as keyof typeof total] += v as number;
  }
  return total;
}
/** Efeitos ativos agora: equipamentos, assinaturas e efeitos temporários que não acabaram. */
export function activeEffects(s: GameState): ServiceEffect[] {
  return [
    ...s.equipment.map((id) => GEAR[id]?.effect ?? {}),
    ...s.subscriptions.map((id) => SUBSCRIPTION[id]?.effect ?? {}),
    ...Object.entries(s.boosts).filter(([, until]) => until > s.time).map(([id]) => BOOSTS[id]?.effect ?? {}),
  ];
}

/** Atributos efetivos: base + habilidades + equipamentos. */
export function attributes(s: GameState): Attributes {
  const a = { ...s.base };
  for (const id of s.skills) {
    for (const [k, v] of Object.entries(SKILL[id]?.bonus ?? {})) a[k as Attr] += v as number;
  }
  const g = gear(s);
  a.productivity += g.productivity;
  a.quality += g.quality;
  for (const id of s.equipment) for (const [k, v] of Object.entries(GEAR[id]?.bonus ?? {})) a[k as Attr] += v as number;
  for (const id of s.subscriptions) for (const [k, v] of Object.entries(SUBSCRIPTION[id]?.bonus ?? {})) a[k as Attr] += v as number;
  for (const k of Object.keys(a) as Attr[]) a[k] = clamp(Math.round(a[k] * 10) / 10);
  return a;
}

export const energyFactor = (s: GameState) => (s.energy >= 50 ? 1 : 0.45 + s.energy * 0.011);
export const stressFactor = (s: GameState) => (s.stress <= 60 ? 1 : 1 - (s.stress - 60) / 100);
export function buffFactor(s: GameState) {
  return (s.time < s.coffeeUntil ? COFFEE.boost : 1) * (s.time < s.focusUntil ? CHALLENGES.focusBoost : 1);
}

export const canLearn = (s: GameState, id: string) =>
  !!SKILL[id] && !s.skills.includes(id) && SKILL[id].requires.every((r) => s.skills.includes(r));
export const studyNeed = (id: string) => STUDY_HOURS[SKILL[id]!.tier]!;
export const coursePrice = (id: string) => ECONOMY.coursePrice[SKILL[id]!.tier]!;
export function studyRate(s: GameState, id: string) {
  const a = attributes(s);
  const docs = SKILL[id]?.branch === 'modern' ? a.english / 100 : a.english / 250;
  const extra = activeEffects(s).reduce((sum, e) => sum + (e.study ?? 0) + (SKILL[id]?.branch === 'modern' ? e.modernStudy ?? 0 : 0), 0);
  return (1 + docs) * (1 + extra) * (s.courses.includes(id) ? ECONOMY.courseMultiplier : 1) * energyFactor(s);
}
export function progressStudy(s: GameState, hours: number) {
  const id = s.studying;
  if (!id) return;
  s.study[id] = (s.study[id] ?? 0) + hours * studyRate(s, id);
  if (s.study[id]! >= studyNeed(id)) {
    s.skills.push(id);
    s.studying = null;
    s.activity = 'idle';
    s.emote = { anim: 'celebrate', until: s.time + 60 };
    notify(s, join(`Habilidade aprendida: ${SKILL[id]!.name[0]}`, `Skill learned: ${SKILL[id]!.name[1]}`), 'good', 'success');
  }
}

export const averageRating = (s: GameState) => (s.stats.completed ? s.stats.ratingSum / s.stats.completed : 0);

export interface Requirement { label: L; have: number; need: number; ok: boolean }
export function promotionRequirements(s: GameState): Requirement[] {
  const next = CAREER[s.level + 1];
  if (!next?.req || !next.playable) return [];
  const r = next.req;
  const rows: [L, number, number][] = [
    [['Experiência', 'Experience'], s.xp, r.xp],
    [['Reputação', 'Reputation'], s.reputation, r.reputation],
    [['Conhecimento ABAP', 'ABAP knowledge'], attributes(s).abap, r.abap],
    [['Chamados concluídos', 'Tickets completed'], s.stats.completed, r.tickets],
    [['Qualidade média (★)', 'Average quality (★)'], Math.round(averageRating(s) * 10) / 10, r.rating],
    [['Dias de carreira', 'Career days'], Math.floor(s.time / 1440) + 1, r.days],
    [['Cursos pagos', 'Paid courses'], s.courses.length, r.courses],
    [['Certificações', 'Certifications'], s.certifications.length, r.certs],
    [['Chamados épicos entregues', 'Epic tickets delivered'], s.stats.epics, r.epics ?? 0],
    [['Certificação de topo (Profissional ou ABAP Cloud)', 'Top certification (Professional or ABAP Cloud)'], s.certifications.filter((id) => TOP_CERTS.includes(id)).length, r.topCerts ?? 0],
  ];
  if (r.skills?.length) {
    const names = r.skills.map((id) => SKILL[id]!.name);
    rows.push([[`Domínio: ${names.map((n) => n[0]).join(', ')}`, `Mastery: ${names.map((n) => n[1]).join(', ')}`], r.skills.filter((id) => s.skills.includes(id)).length, r.skills.length]);
  }
  return rows.filter((x) => x[2] > 0).map(([label, have, need]) => ({ label, have, need, ok: have >= need }));
}
export const canPromote = (s: GameState) => {
  const r = promotionRequirements(s);
  return s.level < MAX_PLAYABLE && r.length > 0 && r.every((x) => x.ok);
};
export function promote(s: GameState): boolean {
  if (!canPromote(s)) return false;
  s.level += 1;
  s.levelDay = Math.floor(s.time / 1440) + 1;
  s.emote = { anim: 'celebrate', until: s.time + 180 };
  const t = CAREER[s.level]!.title;
  notify(s, join(`Promoção! Agora você é ${t[0]}.`, `Promoted! You are now ${t[1]}.`), 'good', 'promo');
  if (s.level >= SENIOR_MILESTONE) s.goalReached = true;
  checkAchievements(s);
  return true;
}

/** Preço da prova: a nova tentativa depois de uma reprovação sai pela metade. */
export const examPrice = (s: GameState, id: string) =>
  Math.round((CERT[id]?.price ?? 0) * (s.examFails[id] !== undefined ? EXAM.retryPriceShare : 1));
/** Minuto a partir do qual a prova pode ser refeita (0 se nunca reprovou). */
export const examRetryAt = (s: GameState, id: string) =>
  s.examFails[id] !== undefined ? s.examFails[id]! + EXAM.retryDays * 1440 : 0;

export function certificationBlock(s: GameState, id: string): L | null {
  const c = CERT[id];
  if (!c) return ['Certificação desconhecida', 'Unknown certification'];
  if (s.certifications.includes(id)) return ['Já conquistada', 'Already earned'];
  const cert = c.requires.find((r) => !s.certifications.includes(r));
  if (cert) return [`Requer ${CERT[cert]!.name[0]}`, `Requires ${CERT[cert]!.name[1]}`];
  const skill = c.skills.find((k) => !s.skills.includes(k));
  if (skill) return [`Requer a habilidade ${SKILL[skill]!.name[0]}`, `Requires the ${SKILL[skill]!.name[1]} skill`];
  if (attributes(s).abap < c.abap) return [`Requer ABAP ${c.abap}`, `Requires ABAP ${c.abap}`];
  const wait = Math.ceil((examRetryAt(s, id) - s.time) / 1440);
  if (wait > 0) return [`Nova tentativa em ${wait} dia(s)`, `Retake in ${wait} day(s)`];
  if (s.money < examPrice(s, id)) return ['Dinheiro insuficiente', 'Not enough money'];
  return null;
}

export function unlock(s: GameState, id: string) {
  if (s.achievements.includes(id)) return;
  s.achievements.push(id);
  const a = ACHIEVEMENTS.find((x) => x.id === id)!;
  notify(s, join(`Conquista: ${a.name[0]}`, `Achievement: ${a.name[1]}`), 'achievement', 'achievement');
}
export function checkAchievements(s: GameState) {
  for (const a of ACHIEVEMENTS) if (!s.achievements.includes(a.id) && a.when(s)) unlock(s, a.id);
}
