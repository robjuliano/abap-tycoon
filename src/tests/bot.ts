/** Jogador automático usado para medir o ritmo da progressão. */
import { createGame, drawChallenge, answerChallenge, setActivity, study, tick, drinkCoffee } from '../engine/game-engine';
import { acceptTicket, startTest, transport, uatApproved, payout, abandonTicket } from '../engine/ticket-engine';
import { buyCourse, buyEquipment, takeExam } from '../engine/economy-engine';
import { resolveEvent, successChance } from '../engine/event-engine';
import { canLearn, canPromote, promote, certificationBlock, coursePrice, studyNeed } from '../engine/progression-engine';
import { virtualMinutes, calendar } from '../engine/time-engine';
import { EVENT } from '../data/events';
import { SKILLS } from '../data/skills';
import { EQUIPMENT } from '../data/equipment';
import { CAREER } from '../data/career';
import { CERTIFICATIONS } from '../data/certifications';
import type { GameState } from '../types';

export const hero = { name: 'Bot', company: 'EpikoLabs', skin: 1, hair: 0, hairStyle: 0, shirt: 0 };

export function autoplay(seed: number, maxDays = 150) {
  const s: GameState = createGame(hero, 'normal', seed, false);
  const milestones: { level: number; day: number; minutes: number }[] = [];
  let realSeconds = 0;
  let first: number | null = null;
  while (s.level < 6 && s.time < maxDays * 1440) {
    if (s.pendingEvent) {
      const c = EVENT[s.pendingEvent.id]!.choices;
      let best = 0;
      c.forEach((x, i) => { if (successChance(s, x) > successChance(s, c[best]!) - 0.01 && x.check) best = i; });
      resolveEvent(s, best);
    }
    s.eventResult = null;
    if (canPromote(s) && promote(s)) milestones.push({ level: s.level, day: calendar(s.time).day, minutes: realSeconds / 60 });
    if (first === null && s.stats.completed > 0) first = realSeconds / 60;
    if (!s.ticket && s.offers.length) {
      const best = [...s.offers].sort((a, b) => b.xp / b.effort + payout(b) / 200 - (a.xp / a.effort + payout(a) / 200))[0]!;
      acceptTicket(s, best.uid);
    }
    const t = s.ticket;
    if (t) {
      if (t.stage === 'UNIT_TEST' && !t.testLevel) startTest(s, 'quick');
      if (t.stage === 'DEV_COMPLETE') transport(s, 'QAS');
      if (uatApproved(t)) transport(s, 'PRD');
      if (s.time > t.deadline + 2 * 1440 && t.stage === 'DEVELOPMENT') abandonTicket(s);
    }
    const certs = CAREER[s.level + 1]?.req?.certs ?? 0;
    if (s.certifications.length < certs) {
      const c = CERTIFICATIONS.find((x) => !certificationBlock(s, x.id) && s.money > x.price + 300);
      if (c) takeExam(s, c.id, 10, 10);
    }
    const next = SKILLS.filter((k) => canLearn(s, k.id) && k.branch !== 'functional').sort((a, b) => studyNeed(a.id) - studyNeed(b.id))[0];
    const needCourse = s.courses.length < (CAREER[s.level + 1]?.req?.courses ?? 0);
    if (next && needCourse && s.money > coursePrice(next.id) + 200) buyCourse(s, next.id);
    const gearNext = EQUIPMENT.find((g) => !s.equipment.includes(g.id));
    if (gearNext && !needCourse && s.money > gearNext.price + 1800) buyEquipment(s, gearNext.id);
    if (s.energy < 30 && s.coffeeToday < 2) drinkCoffee(s);
    if (s.activity !== 'sleep' && !s.collapsed) {
      const c = calendar(s.time);
      const workable = s.ticket && ['ANALYSIS', 'DEVELOPMENT', 'UNIT_TEST'].includes(s.ticket.stage);
      if (s.energy < 25 || (c.hour >= 20 && !c.night)) setActivity(s, 'rest');
      else if (s.stress > 65) setActivity(s, 'leisure');
      else if (s.activity === 'rest' && s.energy < 60 && c.hour < 20) { /* continua */ }
      else if (workable) setActivity(s, 'work');
      else if (s.studying) setActivity(s, 'study');
      else if (next) study(s, next.id);
      else setActivity(s, 'idle');
    }
    if (s.level >= 1 && s.stats.challenges < 40) { const id = drawChallenge(s); if (id) answerChallenge(s, id, true); }
    tick(s, 30);
    realSeconds += 30 / virtualMinutes(1, 1, s.activity === 'sleep');
  }
  return { state: s, milestones, first, minutes: realSeconds / 60 };
}
