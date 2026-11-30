import { CHALLENGES, COFFEE, EXAM, COLLAPSE, LEISURE_COST_PER_HOUR, OVERTIME, START, TIME, VITALS } from '../config/balance';
import { CERT } from '../data/certifications';
import { CHALLENGE, CHALLENGE_LIST } from '../data/challenges';
import { TUTORIAL_TICKET } from '../data/tickets';
import type { ActivityKind, AnimName, Character, Difficulty, GameState } from '../types';
import type { Challenge } from '../types';
import { clamp, pick, random } from '../utils/rng';
import { payday, rescue, transact } from './economy-engine';
import { rollEvent } from './event-engine';
import { join, notify } from './feedback';
import { attributes, canLearn, checkAchievements, gear, progressStudy, unlock } from './progression-engine';
import { progressCoop } from './coop-engine';
import { createTicket, progressPipeline, progressWork, refreshOffers } from './ticket-engine';
import { calendar, DAY } from './time-engine';
import { advanceTutorial } from './tutorial';
import { addReputation } from '../utils/reputation';

export const SAVE_VERSION = 9;

/** Id aleatório da carreira para o ranking (não usa a semente: não pode ser previsível). */
export function newRunId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}
export const careerDay = (s: GameState) => Math.floor(s.time / 1440) + 1;

export function createGame(character: Character, difficulty: Difficulty = 'normal', seed = Date.now() | 0, tutorial = true): GameState {
  const s: GameState = {
    version: SAVE_VERSION, seed, nextId: 1, difficulty, character,
    time: TIME.startHour * 60, speed: 1, level: 0, xp: 0,
    money: START.money, energy: START.energy, stress: START.stress, reputation: START.reputation,
    base: { ...START.attributes, abap: START.attributes.abap - 3 }, // a habilidade inicial soma +3
    salaryBonus: 0, activity: 'idle', resume: 'idle', overnight: false, busyUntil: 0, collapsed: false, emote: null,
    coffeeToday: 0, coffeeUntil: 0, focusUntil: 0, wateredDay: 0,
    skills: [...START.skills], studying: null, study: {}, courses: [], certifications: [], examFails: {}, office: null, coopTask: null, coopPending: 0, coopClaimed: [], clients: {}, monthBilled: 0, slowUntil: 0, negotiated: [], equipment: [], subscriptions: [], cooldowns: {}, boosts: {},
    offers: [], ticket: null, history: [], pendingEvent: null, eventResult: null, lastEventAt: 0, recentEvents: [],
    challengeDay: 1, challengesToday: 0, seenChallenges: [],
    stats: { completed: 0, ratingSum: 0, zeroDefect: 0, dumps: 0, performance: 0, cleancore: 0, challenges: 0, transports: 0, incidents: 0, coffees: 0, earned: 0, spent: 0, epics: 0, coop: 0 },
    ledger: [], achievements: [], tutorial: tutorial ? 0 : -1, goalReached: false, goalSeen: false, log: [], notices: [],
    runId: newRunId(), levelDay: 1,
  };
  s.offers = [createTicket(s, TUTORIAL_TICKET)];
  if (!tutorial) refreshOffers(s);
  notify(s, join(`Bem-vindo(a), ${character.name}! Um chamado espera por você.`, `Welcome, ${character.name}! A ticket is waiting.`), 'info', 'notify');
  return s;
}

export function skipTutorial(s: GameState) {
  s.tutorial = -1;
  refreshOffers(s);
}
export function setActivity(s: GameState, activity: ActivityKind) {
  if (s.collapsed) return;
  s.activity = activity;
  s.resume = activity;
  s.emote = null;
  advanceTutorial(s);
}
export function study(s: GameState, id: string) {
  if (!canLearn(s, id) || s.collapsed) return;
  s.studying = id;
  setActivity(s, 'study');
}
export function drinkCoffee(s: GameState): boolean {
  const machine = s.equipment.includes('coffee');
  if (s.emote?.anim === 'coffee' && s.time < s.emote.until) return false;
  if (!machine) transact(s, -COFFEE.price, ['Café', 'Coffee']);
  s.coffeeToday += 1;
  if (machine) s.stats.coffees += 1;
  s.energy = clamp(s.energy + (machine ? COFFEE.machineEnergy : COFFEE.energy));
  s.coffeeUntil = s.time + COFFEE.boostHours * 60;
  s.emote = { anim: 'coffee', until: s.time + 40 };
  if (s.coffeeToday > COFFEE.safePerDay) {
    s.stress = clamp(s.stress + COFFEE.excessStress);
    s.energy = clamp(s.energy + COFFEE.excessEnergy);
    s.coffeeUntil = s.time;
    notify(s, join('Café demais: tremedeira e estresse.', 'Too much coffee: jitters and stress.'), 'bad', 'error');
  }
  checkAchievements(s);
  return true;
}
export function waterPlant(s: GameState) {
  const day = calendar(s.time).day;
  if (s.wateredDay === day) return;
  s.wateredDay = day;
  s.stress = clamp(s.stress - 5);
  notify(s, join('Planta regada. Estresse −5.', 'Plant watered. Stress −5.'), 'good');
}
export const challengesLeft = (s: GameState) =>
  CHALLENGES.perDay - (s.challengeDay === calendar(s.time).day ? s.challengesToday : 0);
export function drawChallenge(s: GameState): string | null {
  if (challengesLeft(s) <= 0) return null;
  const day = calendar(s.time).day;
  if (s.challengeDay !== day) { s.challengeDay = day; s.challengesToday = 0; }
  const fits = challengePool(s);
  let pool = fits.filter((c) => !s.seenChallenges.includes(c.id));
  if (!pool.length) {
    const ids = new Set(fits.map((c) => c.id));
    s.seenChallenges = s.seenChallenges.filter((id) => !ids.has(id));
    pool = fits;
  }
  // Na maioria das vezes, o desafio é sobre algo que o personagem já estudou.
  const known = pool.filter((c) => c.tags.some((t) => s.skills.includes(t)));
  const c = pick(s, known.length && random(s) < CHALLENGES.knownChance ? known : pool);
  s.seenChallenges.push(c.id);
  s.challengesToday += 1;
  return c.id;
}
/** Nível máximo de pergunta para o cargo: estagiário e júnior I só veem o básico. */
export const challengeTier = (level: number): Challenge['tier'] => (level < 2 ? 1 : level < 4 ? 2 : 3);
export const challengePool = (s: GameState) => CHALLENGE_LIST.filter((c) => c.tier <= challengeTier(s.level));

/** Questões que podem cair na prova de cada certificação (só múltipla escolha). */
export function examPool(certId: string): Challenge[] {
  const cert = CERT[certId];
  return cert ? CHALLENGE_LIST.filter((c) => c.kind === 'choice' && cert.pool(c)) : [];
}
/** Sorteia as questões da prova (sem repetir), seguindo a semente. */
export function drawExam(s: GameState, certId: string, count: number = EXAM.questions): string[] {
  const pool = examPool(certId).map((c) => c.id);
  const out: string[] = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(random(s) * pool.length), 1)[0]!);
  return out;
}
export function answerChallenge(s: GameState, id: string, correct: boolean) {
  if (!correct) return;
  s.stats.challenges += 1;
  s.xp += CHALLENGES.xp;
  s.base.quality += 0.4;
  s.focusUntil = s.time + CHALLENGES.focusHours * 60;
  if (CHALLENGE[id]?.performance) unlock(s, 'noselect');
  checkAchievements(s);
}

/** O que o personagem está de fato fazendo (alimenta a animação). */
export function animation(s: GameState): AnimName {
  if (s.emote && s.time < s.emote.until) return s.emote.anim;
  if (s.activity === 'sleep') return 'sleep';
  if (s.activity === 'rest') return s.collapsed ? 'tired' : 'rest';
  if (s.activity === 'leisure') return 'walk';
  if (s.energy < 20 || s.stress > 85) return 'tired';
  if (s.busyUntil > s.time) return 'incident';
  if (s.activity === 'study') return 'study';
  if (s.activity === 'work' && s.coopTask) return 'type';
  if (s.activity === 'work' && s.ticket) {
    if (s.ticket.stage === 'ANALYSIS' || s.ticket.stage === 'UNIT_TEST') return 'work';
    if (s.ticket.stage === 'DEVELOPMENT') return 'type';
  }
  return 'idle';
}
export function isWorking(s: GameState) {
  if (s.activity === 'work' && s.coopTask) return true;
  const t = s.ticket;
  return s.activity === 'work' && !!t && (t.stage === 'ANALYSIS' || t.stage === 'DEVELOPMENT' || (t.stage === 'UNIT_TEST' && !!t.testLevel));
}

function step(s: GameState, minutes: number) {
  const before = calendar(s.time);
  s.time += minutes;
  const now = calendar(s.time);
  const hours = minutes / 60;

  if (now.day !== before.day) {
    s.coffeeToday = 0;
    if ((now.day - 1) % TIME.monthDays === 0) payday(s);
    if (now.holiday) notify(s, join(`Feriado: ${now.holiday.name[0]}`, `Holiday: ${now.holiday.name[1]}`));
  }
  if (now.hour !== before.hour) {
    if (now.hour === TIME.startHour) refreshOffers(s);
    // Sono automático.
    if (now.hour === TIME.bedHour && !s.overnight && s.activity !== 'sleep' && !s.collapsed) { s.resume = s.activity; s.activity = 'sleep'; }
    if (now.hour === TIME.wakeHour && s.activity === 'sleep' && !s.collapsed) {
      s.activity = s.resume === 'sleep' ? 'idle' : s.resume;
      if (s.activity === 'study' && !s.studying) s.activity = 'idle';
    }
  }
  // Soneca manual durante o dia termina com a energia cheia.
  if (s.activity === 'sleep' && !now.night && s.energy >= 99 && !s.collapsed) s.activity = s.resume === 'sleep' ? 'idle' : s.resume;

  const busy = s.busyUntil > s.time;
  const working = isWorking(s) && !busy;
  const studying = s.activity === 'study' && !!s.studying && !busy;
  const effective = working ? 'work' : studying ? 'study' : s.activity === 'work' || s.activity === 'study' ? 'idle' : s.activity;
  const v = VITALS[effective]!;
  const g = gear(s);
  const over = (working || studying) && now.overtime;
  let energy = v.energy;
  let stress = v.stress;
  if (energy < 0) energy *= (over ? OVERTIME.energy : 1) * (working ? 1 + g.workEnergy : 1);
  if (stress > 0) stress *= (over ? OVERTIME.stress : 1) * (working ? 1 + g.workStress - Math.min(0.2, attributes(s).leadership / 250) : 1);
  if (effective === 'rest' || effective === 'sleep') energy *= 1 + g.restEnergy;
  if (s.collapsed) stress = Math.min(stress, -6);
  if (effective === 'leisure') transact(s, -LEISURE_COST_PER_HOUR * hours, ['Lazer', 'Leisure']);
  s.energy = clamp(s.energy + energy * hours);
  s.stress = clamp(s.stress + stress * hours);

  if (working) { if (s.coopTask) progressCoop(s, hours); else progressWork(s, hours); }
  if (studying) progressStudy(s, hours);
  progressPipeline(s, hours);

  if (!s.collapsed && (s.energy <= 0 || s.stress >= 100)) {
    const burnout = s.stress >= 100;
    s.collapsed = true;
    s.resume = 'idle';
    s.activity = 'rest';
    if (burnout) addReputation(s, -COLLAPSE.repLoss);
    notify(s, burnout
      ? join('Burnout! Você precisa parar até o estresse baixar.', 'Burnout! You must stop until stress drops.')
      : join('Exaustão! Descanso obrigatório.', 'Exhausted! Mandatory rest.'), 'bad', 'error');
  } else if (s.collapsed && s.energy >= COLLAPSE.recoverTo && s.stress <= COLLAPSE.stressRecoverTo) {
    s.collapsed = false;
    s.activity = 'idle';
    notify(s, join('Recuperado. Vá com calma.', 'Recovered. Take it easy.'), 'good');
  }
  rescue(s);
  if (now.hour !== before.hour) rollEvent(s);
  advanceTutorial(s);
  checkAchievements(s);
}

export const isBlocked = (s: GameState) => !!s.pendingEvent || !!s.eventResult;

/** Avança a simulação em passos fixos; para assim que surge uma decisão. */
export function tick(s: GameState, minutes: number): void {
  let left = Math.min(minutes, DAY * 2);
  while (left > 1e-6 && !isBlocked(s)) {
    const toBoundary = TIME.stepMinutes - (s.time % TIME.stepMinutes);
    const m = Math.min(left, toBoundary || TIME.stepMinutes);
    step(s, m);
    left -= m;
  }
}
