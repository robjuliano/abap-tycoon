import { DIFFICULTY, EVENTS, INDEPENDENT } from '../config/balance';
import { blockedEvents } from '../data/equipment';
import { SUBSCRIPTION } from '../data/services';
import { EVENT, EVENT_LIST, FRIDAY_EVENT } from '../data/events';
import type { EventChoice, GameState } from '../types';
import { clamp, random } from '../utils/rng';
import { transact } from './economy-engine';
import { attributes, unlock } from './progression-engine';
import { addFreelance } from './ticket-engine';
import { calendar, DAY } from './time-engine';
import { addReputation } from '../utils/reputation';

const busyStage = (s: GameState) => !!s.ticket && ['ANALYSIS', 'DEVELOPMENT', 'UNIT_TEST'].includes(s.ticket.stage);

export function eligibleEvents(s: GameState) {
  const blocked = new Set([...blockedEvents(s.equipment), ...s.subscriptions.flatMap((id) => SUBSCRIPTION[id]?.blocks ?? [])]);
  return EVENT_LIST.filter((e) => e.weight > 0 && !s.recentEvents.includes(e.id) && !blocked.has(e.id)
    && (!e.needsTicket || busyStage(s)) && s.level >= (e.minLevel ?? 0) && (!e.needsEquipment || s.equipment.includes(e.needsEquipment)));
}
export function triggerEvent(s: GameState, id: string) {
  s.pendingEvent = { id };
  s.lastEventAt = s.time;
  s.recentEvents = [id, ...s.recentEvents].slice(0, 8);
  if (EVENT[id]?.tags?.includes('incident')) s.emote = { anim: 'incident', until: s.time + 90 };
}
/** Chamado uma vez por hora virtual. */
export function rollEvent(s: GameState) {
  if ((s.tutorial >= 0 && s.stats.completed === 0) || s.pendingEvent || s.activity === 'sleep') return;
  const c = calendar(s.time);
  if (c.night) return;
  if (c.weekday === 4 && c.hour === 17 && s.stats.completed >= 2 && !s.recentEvents.includes(FRIDAY_EVENT) && random(s) < EVENTS.fridayChance) {
    s.time += 58; // 17h58, claro.
    triggerEvent(s, FRIDAY_EVENT);
    return;
  }
  if (c.day % 7 === 1 && c.hour === 8) s.recentEvents = s.recentEvents.filter((x) => x !== FRIDAY_EVENT);
  if (s.time - s.lastEventAt < EVENTS.minGapHours * 60) return;
  const chance = EVENTS.hourlyChance * DIFFICULTY[s.difficulty].events * (1 + s.stress / 100);
  if (random(s) >= chance) return;
  let pool = eligibleEvents(s);
  // Estresse alto favorece problemas.
  const weight = (e: (typeof pool)[number]) => e.weight * (e.tags?.includes('incident') ? 1 + s.stress / 60 : 1);
  const total = pool.reduce((a, e) => a + weight(e), 0);
  let roll = random(s) * total;
  for (const e of pool) { roll -= weight(e); if (roll <= 0) return triggerEvent(s, e.id); }
}

export function successChance(s: GameState, choice: EventChoice) {
  if (!choice.check) return 1;
  const { attr, target, skill } = choice.check;
  let p = 0.55 + (attributes(s)[attr] - target) / 40;
  if (skill && s.skills.includes(skill)) p += 0.25;
  if (s.stress > 70) p -= 0.15;
  if (s.energy < 25) p -= 0.15;
  return clamp(p, 0.08, 0.95);
}

export function resolveEvent(s: GameState, index: number) {
  const def = s.pendingEvent && EVENT[s.pendingEvent.id];
  const choice = def?.choices[index];
  if (!def || !choice) return;
  const success = random(s) < successChance(s, choice);
  const e = success || !choice.fail ? choice.ok : choice.fail;
  if (e.money) transact(s, e.money, def.title);
  s.energy = clamp(s.energy + (e.energy ?? 0));
  s.stress = clamp(s.stress + (e.stress ?? 0));
  addReputation(s, e.rep ?? 0);
  s.xp += e.xp ?? 0;
  s.salaryBonus += e.raise ?? 0;
  if (e.hours) s.busyUntil = Math.max(s.busyUntil, s.time) + e.hours * 60;
  if (s.ticket) {
    s.ticket.bugs = Math.max(0, s.ticket.bugs + (e.bugs ?? 0));
    if (e.deadline) s.ticket.deadline += e.deadline * DAY;
  }
  if (e.freelance) addFreelance(s);
  if (e.market === 1) s.slowUntil = 0;
  if (e.market === -1) s.slowUntil = Math.max(s.slowUntil, s.time + INDEPENDENT.slowDays * 1440);
  if (success && def.tags?.includes('incident') && calendar(s.time).weekday === 4) unlock(s, 'friday');
  if (success && def.tags?.includes('ecc')) unlock(s, 'ecc');
  s.eventResult = { title: def.title, text: success || !choice.failText ? choice.okText : choice.failText, effects: e, success };
  s.pendingEvent = null;
  s.emote = { anim: success ? 'celebrate' : 'tired', until: s.time + 60 };
}
