import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_VERSION, createGame, skipTutorial, drinkCoffee, drawChallenge, answerChallenge, setActivity, study, tick, challengesLeft } from '../engine/game-engine';
import { acceptTicket, createTicket, startTest, transport, uatApproved, incidentRisk, completeTicket, abandonTicket } from '../engine/ticket-engine';
import { buyEquipment, payday, rescue, monthlyExpenses, salary, takeExam } from '../engine/economy-engine';
import { resolveEvent, triggerEvent, successChance, eligibleEvents } from '../engine/event-engine';
import { attributes, canPromote, promote } from '../engine/progression-engine';
import { calendar, virtualMinutes } from '../engine/time-engine';
import { parseSave, serialize } from '../services/save';
import { TICKET_TEMPLATES, TEMPLATE } from '../data/tickets';
import { EVENT, EVENT_LIST } from '../data/events';
import { SKILLS, SKILL } from '../data/skills';
import { ACHIEVEMENTS } from '../data/achievements';
import { CAREER, MAX_PLAYABLE } from '../data/career';
import { CHALLENGE_LIST } from '../data/challenges';
import { autoplay, hero } from './bot';

const game = (seed = 42, tutorial = false) => createGame(hero, 'normal', seed, tutorial);

test('conteúdo mínimo e referências válidas', () => {
  assert.ok(TICKET_TEMPLATES.length >= 25);
  assert.ok(EVENT_LIST.length >= 20);
  assert.equal(ACHIEVEMENTS.length, 17);
  assert.equal(CAREER.length, 12);
  for (const t of TICKET_TEMPLATES) for (const s of t.skills) assert.ok(SKILL[s], `${t.id}: ${s}`);
  for (const s of SKILLS) for (const r of s.requires) assert.ok(SKILL[r], `${s.id}: ${r}`);
  for (const e of EVENT_LIST) {
    assert.ok(e.choices.length >= 2 && e.choices.length <= 4, e.id);
    for (const c of e.choices) if (c.check?.skill) assert.ok(SKILL[c.check.skill], e.id);
  }
  for (const c of CHALLENGE_LIST) assert.ok(c.answer < c.options.length, c.id);
});

test('árvore de habilidades não tem ciclos', () => {
  const seen = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of SKILLS) if (!seen.has(s.id) && s.requires.every((r) => seen.has(r))) { seen.add(s.id); grew = true; }
  }
  assert.equal(seen.size, SKILLS.length);
});

test('calendário e ritmo do tempo', () => {
  assert.equal(calendar(8 * 60).weekday, 0);
  assert.equal(calendar(4 * 1440 + 18 * 60).weekday, 4);
  assert.ok(calendar(5 * 1440).weekend);
  assert.ok(calendar(18 * 1440).holiday);
  assert.equal(virtualMinutes(60, 1, false), 1440);
  assert.equal(virtualMinutes(30, 2, false), 1440);
});

test('tick em fatias equivale a tick único', () => {
  const a = game(); const b = game();
  setActivity(a, 'rest'); setActivity(b, 'rest');
  a.tutorial = b.tutorial = 0; // sem eventos aleatórios
  tick(a, 600);
  for (let i = 0; i < 60; i++) tick(b, 10);
  assert.equal(a.time, b.time);
  assert.ok(Math.abs(a.energy - b.energy) < 1e-6);
});

test('ciclo completo OPEN → COMPLETED paga recompensa', () => {
  const s = game(7, true);
  const uid = s.offers[0]!.uid;
  assert.ok(acceptTicket(s, uid));
  setActivity(s, 'work');
  const stages = new Set<string>(['OPEN', s.ticket!.stage]);
  const money = s.money;
  for (let i = 0; i < 600 && s.ticket; i++) {
    const t = s.ticket;
    if (t.stage === 'UNIT_TEST' && !t.testLevel) startTest(s, 'quick');
    if (t.stage === 'DEV_COMPLETE') transport(s, 'QAS');
    if (uatApproved(t)) transport(s, 'PRD');
    if (s.activity === 'idle') setActivity(s, 'work');
    tick(s, 10);
    if (s.ticket) stages.add(s.ticket.stage);
  }
  for (const x of ['ANALYSIS', 'DEVELOPMENT', 'UNIT_TEST', 'DEV_COMPLETE', 'QAS', 'UAT', 'PRD']) assert.ok(stages.has(x), x);
  assert.equal(s.history[0]!.stage, 'COMPLETED');
  assert.ok(s.money > money && s.xp > 0);
  assert.ok(s.achievements.includes('hello') && s.achievements.includes('transport') && s.achievements.includes('zdev'));
  assert.ok(s.time < 3 * 1440, 'primeira entrega rápida');
});

test('não transporta fora de ordem', () => {
  const s = game();
  acceptTicket(s, s.offers[0]!.uid);
  assert.equal(transport(s, 'QAS'), false);
  assert.equal(transport(s, 'PRD'), false);
});

test('testar reduz o risco; defeitos em produção custam nota', () => {
  const s = game();
  const t = createTicket(s, TEMPLATE.dump!);
  const raw = incidentRisk(s, t);
  assert.ok(incidentRisk(s, { ...t, tested: true, testLevel: 'thorough' }) < raw);
  const clean = createTicket(s, TEMPLATE.report!); clean.deadline = s.time + 1000; clean.tested = true;
  const dirty = { ...clean, bugs: 6, emergency: true };
  completeTicket(s, clean); completeTicket(s, dirty);
  assert.ok(clean.rating! > dirty.rating!);
});

test('economia: compra, salário, despesas e resgate', () => {
  const s = game();
  const before = attributes(s).productivity;
  assert.ok(buyEquipment(s, 'monitor'));
  assert.equal(s.money, 800);
  assert.ok(attributes(s).productivity > before);
  assert.equal(buyEquipment(s, 'monitor'), false);
  assert.equal(buyEquipment(s, 'workstation'), false);
  payday(s);
  assert.equal(s.money, 800 + salary(s) - monthlyExpenses(s));
  s.money = -5000; rescue(s);
  assert.ok(s.money > 0);
});

test('pagamento mensal acontece pelo relógio', () => {
  const s = game(); s.tutorial = 0;
  for (let d = 0; d < 15; d++) tick(s, 1440);
  assert.ok(s.ledger.some((e) => e.label[0] === 'Salário'));
});

test('café em excesso tem custo', () => {
  const s = game();
  for (let i = 0; i < 2; i++) { s.emote = null; drinkCoffee(s); }
  const stress = s.stress; s.emote = null; drinkCoffee(s);
  assert.ok(s.stress > stress);
});

test('estudo aprende habilidade e respeita pré-requisito', () => {
  const s = game(); s.tutorial = 0;
  study(s, 'alv'); assert.equal(s.studying, null);
  study(s, 'structures'); assert.equal(s.studying, 'structures');
  for (let i = 0; i < 300 && s.studying; i++) tick(s, 10);
  assert.ok(s.skills.includes('structures'));
});

test('exaustão força descanso e depois libera', () => {
  const s = game(); s.tutorial = 0; s.energy = 0.1;
  acceptTicket(s, s.offers[0]!.uid); setActivity(s, 'work'); tick(s, 10);
  assert.ok(s.collapsed);
  setActivity(s, 'work'); assert.equal(s.activity, 'rest');
  tick(s, 12 * 60); assert.equal(s.collapsed, false);
});

test('evento pausa o tempo e a decisão tem consequência', () => {
  const s = game();
  triggerEvent(s, 'meeting');
  const time = s.time; tick(s, 500); assert.equal(s.time, time);
  resolveEvent(s, 0);
  assert.ok(s.busyUntil > time && s.reputation === 7);
  assert.ok(s.eventResult);
});

test('habilidades melhoram as chances nos eventos', () => {
  const s = game();
  const choice = EVENT.friday!.choices[0]!;
  const low = successChance(s, choice);
  s.skills.push('structures', 'itabs', 'debugging');
  assert.ok(successChance(s, choice) > low);
});

test('todo evento resolve em qualquer opção sem quebrar', () => {
  for (const e of EVENT_LIST) e.choices.forEach((_, i) => {
    const s = game(i + 1);
    acceptTicket(s, s.offers[0]!.uid); triggerEvent(s, e.id); resolveEvent(s, i);
    assert.ok(s.eventResult && s.energy >= 0 && s.reputation >= 0);
  });
  assert.ok(eligibleEvents(game()).every((e) => !e.needsTicket));
});

test('desafios: limite diário e bônus', () => {
  const s = game();
  for (let i = 0; i < 3; i++) answerChallenge(s, drawChallenge(s)!, true);
  assert.equal(drawChallenge(s), null);
  assert.equal(challengesLeft(s), 0);
  assert.equal(s.stats.challenges, 3);
  answerChallenge(s, 'selloop', true);
  assert.ok(s.achievements.includes('noselect'));
});

test('promoção exige requisitos; certificação exige nota', () => {
  const s = game();
  assert.equal(promote(s), false);
  s.xp = 300; s.reputation = 20; s.base.abap = 20; s.stats.completed = 5; s.stats.ratingSum = 24; s.time = 9 * 1440; s.stats.completed = 6;
  assert.ok(canPromote(s) && promote(s));
  assert.equal(s.level, 1);
  s.base.abap = 40; s.money = 5000;
  assert.equal(takeExam(s, 'dev1', 6, 10), false);
  assert.equal(takeExam(s, 'dev1', 7, 10), false, 'espera 7 dias'); s.time += 7 * 1440; assert.ok(takeExam(s, 'dev1', 7, 10));
});

test('save: ida e volta, validação e migração', () => {
  const s = game(); acceptTicket(s, s.offers[0]!.uid); setActivity(s, 'work'); tick(s, 300);
  const loaded = parseSave(serialize(s));
  assert.deepEqual({ ...loaded, notices: [] }, JSON.parse(JSON.stringify({ ...s, notices: [] })));
  assert.throws(() => parseSave('não é json'), /json/);
  assert.throws(() => parseSave('{"a":1}'), /format/);
  const broken = JSON.parse(serialize(s)); broken.state.money = 'muito';
  assert.throws(() => parseSave(JSON.stringify(broken)), /money/);
  const newer = JSON.parse(serialize(s)); newer.version = 99;
  assert.throws(() => parseSave(JSON.stringify(newer)), /newer/);
  const old = JSON.parse(serialize(s));
  old.version = 1; old.state.version = 1; old.state.coffee = 2;
  delete old.state.coffeeToday; delete old.state.seenChallenges; delete old.state.recentEvents; delete old.state.salaryBonus;
  const migrated = parseSave(JSON.stringify(old));
  assert.equal(migrated.version, SAVE_VERSION); assert.equal(migrated.coffeeToday, 2);
  assert.match(migrated.runId, /^[a-f0-9]{32}$/);
  // v2 → v3: ganha id de ranking; o dia do cargo vira o dia atual.
  const v2 = JSON.parse(serialize(s)); v2.version = 2; delete v2.state.runId; delete v2.state.levelDay;
  const m2 = parseSave(JSON.stringify(v2));
  assert.match(m2.runId, /^[a-f0-9]{32}$/); assert.notEqual(m2.runId, s.runId); assert.equal(m2.levelDay, Math.floor(s.time / 1440) + 1);
  // v3 → v4: loja ganha consumíveis e assinaturas; nada some do save antigo.
  const v3 = JSON.parse(serialize(s)); v3.version = 3; v3.state.version = 3;
  delete v3.state.subscriptions; delete v3.state.cooldowns; delete v3.state.boosts;
  const m3 = parseSave(JSON.stringify(v3));
  assert.equal(m3.version, SAVE_VERSION); assert.deepEqual(m3.subscriptions, []); assert.deepEqual(m3.cooldowns, {}); assert.deepEqual(m3.boosts, {});
  assert.equal(m3.money, s.money); assert.deepEqual(m3.equipment, s.equipment);
  // Ids desconhecidos (de uma versão futura ou editados à mão) são descartados, não quebram o save.
  const odd = JSON.parse(serialize(s)); odd.state.subscriptions = ['gym', 'nada']; odd.state.cooldowns = { delivery: 10, x: 5 }; odd.state.boosts = { rested: 'z' };
  const m4 = parseSave(JSON.stringify(odd));
  assert.deepEqual(m4.subscriptions, ['gym']); assert.deepEqual(m4.cooldowns, { delivery: 10 }); assert.deepEqual(m4.boosts, {});
});

test('balanceamento: um jogador razoável chega a Arquiteto, no ritmo planejado', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const r = autoplay(seed);
    assert.equal(r.state.level, MAX_PLAYABLE, `semente ${seed} parou no nível ${r.state.level}`);
    const day = (level: number) => r.milestones.find((m) => m.level === level)!.day;
    // Os seis primeiros cargos não mudaram com C1; os novos vêm a cada ~12 dias.
    assert.ok(day(6) <= 44, `semente ${seed}: Sênior II no dia ${day(6)}`);
    assert.ok(day(7) >= 52 && day(7) <= 66, `semente ${seed}: Especialista no dia ${day(7)}`);
    assert.ok(day(8) >= 64 && day(8) <= 76, `semente ${seed}: Arquiteto no dia ${day(8)}`);
  }
});

test('abandonar o Hello World não trava o tutorial', () => {
  const s = game(3, true);
  acceptTicket(s, s.offers[0]!.uid); abandonTicket(s);
  assert.equal(s.offers[0]!.templateId, 'hello');
  skipTutorial(s);
  assert.ok(s.offers.length > 1);
});

test('sono automático às 23h, sem derrubar quem acorda de propósito', () => {
  const s = game(); s.tutorial = 0; s.time = 22 * 60 + 50;
  tick(s, 20); assert.equal(s.activity, 'sleep');
  setActivity(s, 'rest'); tick(s, 120); assert.equal(s.activity, 'rest');
});

test('nenhuma sequência de azar deixa a partida sem saída', () => {
  const s = game(9); s.money = -1499; s.reputation = 0; s.tutorial = -1;
  for (let d = 0; d < 30; d++) { s.pendingEvent = null; s.eventResult = null; tick(s, 1440); }
  assert.ok(s.money >= -1500);
  assert.ok(s.offers.some((t) => t.complexity === 'easy'));
});
