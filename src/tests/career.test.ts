import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_LEVEL, MIN_DAYS, validateEntry } from '../../scripts/ranking.mjs';
import { CAREER, MAX_PLAYABLE, SENIOR_MILESTONE, TOP_CERTS } from '../data/career';
import { CERT } from '../data/certifications';
import { EVENT_LIST } from '../data/events';
import { SKILL } from '../data/skills';
import { TICKET_TEMPLATES } from '../data/tickets';
import { createGame, SAVE_VERSION } from '../engine/game-engine';
import { eligibleEvents } from '../engine/event-engine';
import { payday, salary } from '../engine/economy-engine';
import { canPromote, promote, promotionRequirements } from '../engine/progression-engine';
import { completeTicket, createTicket, isEligible } from '../engine/ticket-engine';
import { parseSave, serialize } from '../services/save';
import { hero } from './bot';

/** Personagem pronto para ser promovido a Especialista, menos o que cada teste tirar. */
const ready = () => {
  const s = createGame(hero, 'normal', 13, false);
  const r = CAREER[7]!.req!;
  s.level = 6; s.xp = r.xp; s.reputation = r.reputation; s.base.abap = r.abap + 5; s.time = r.days * 1440;
  s.stats.completed = r.tickets; s.stats.ratingSum = r.tickets * 4.5; s.stats.epics = r.epics!;
  s.courses = ['a', 'b', 'c', 'd', 'e'];
  s.certifications = ['dev1', 'dev2', 'dev3'];
  s.skills.push(...r.skills!);
  return s;
};

test('carreira: Especialista e Arquiteto são jogáveis, com requisitos crescentes e válidos', () => {
  assert.equal(MAX_PLAYABLE, 9);
  assert.equal(CAREER[SENIOR_MILESTONE]!.title[1], 'Senior ABAP II');
  for (let i = 1; i <= MAX_PLAYABLE; i++) {
    const r = CAREER[i]!.req!, prev = CAREER[i - 1]!.req;
    if (prev) for (const k of ['xp', 'abap', 'tickets', 'days'] as const) assert.ok(r[k] > prev[k], `cargo ${i}: ${k}`);
    for (const k of r.skills ?? []) assert.ok(SKILL[k], `cargo ${i}: ${k}`);
  }
  for (const id of TOP_CERTS) assert.ok(CERT[id]);
});

test('carreira: Especialista pede épicos e domínio do ABAP moderno', () => {
  assert.ok(canPromote(ready()));
  const noEpics = ready(); noEpics.stats.epics = 1;
  assert.ok(!canPromote(noEpics));
  assert.ok(promotionRequirements(noEpics).some((r) => r.label[1] === 'Epic tickets delivered' && !r.ok));
  const noRap = ready(); noRap.skills = noRap.skills.filter((k) => k !== 'rap');
  assert.ok(!canPromote(noRap));
  assert.ok(promotionRequirements(noRap).some((r) => r.label[1].startsWith('Mastery') && r.have === 1 && r.need === 2));
  const s = ready();
  assert.ok(promote(s));
  assert.equal(s.level, 7);
});

test('carreira: Arquiteto pede certificação de topo; depois vem a vida de independente', () => {
  const s = ready(); promote(s);
  const r = CAREER[8]!.req!;
  s.xp = r.xp; s.reputation = r.reputation; s.base.abap = r.abap + 5; s.time = r.days * 1440;
  s.stats.completed = r.tickets; s.stats.ratingSum = r.tickets * 4.5; s.stats.epics = r.epics!;
  s.courses.push('f'); s.certifications = ['dev1', 'dev2', 'cloud1', 'integ1'];
  s.skills.push(...r.skills!);
  assert.ok(!canPromote(s), 'sem certificação de topo');
  s.certifications.push('cloud2');
  assert.ok(promote(s));
  assert.equal(s.level, 8);
  // O próximo passo é sair da empresa: pede negociação e consultoria.
  assert.ok(promotionRequirements(s).some((r) => r.label[1].startsWith('Mastery') && r.label[1].includes('Consulting')));
  assert.equal(canPromote(s), false);
});

test('carreira: épicos entregues são contados', () => {
  const s = ready(); s.stats.epics = 0;
  const epic = TICKET_TEMPLATES.find((t) => t.complexity === 'epic' && !t.cert && !t.minLevel)!;
  s.ticket = createTicket(s, epic);
  completeTicket(s, s.ticket);
  assert.equal(s.stats.epics, 1);
});

test('carreira: chamados e eventos de arquitetura só aparecem a partir de Especialista', () => {
  const s = ready();
  const arch = TICKET_TEMPLATES.filter((t) => t.minLevel === 7);
  const archEvents = EVENT_LIST.filter((e) => e.minLevel === 7).map((e) => e.id);
  assert.ok(arch.length >= 3 && archEvents.length >= 3);
  s.skills.push('oo', 'cleanabap', 'performance', 'projects', 'cleancore', 'odata', 'events', 'webservices', 'leadership');
  s.ticket = { stage: 'DEVELOPMENT' } as never;
  assert.ok(arch.every((t) => !isEligible(s, t)));
  assert.ok(!eligibleEvents(s).some((e) => archEvents.includes(e.id)));
  s.level = 7;
  assert.ok(arch.every((t) => isEligible(s, t)), arch.filter((t) => !isEligible(s, t)).map((t) => t.id).join());
  assert.ok(eligibleEvents(s).some((e) => archEvents.includes(e.id)));
});

test('carreira: ranking aceita os novos cargos com os dias mínimos', () => {
  assert.equal(MAX_LEVEL, MAX_PLAYABLE);
  const entry = { id: 'a'.repeat(32), name: 'Ana', company: 'X', difficulty: 'normal' };
  assert.equal(typeof validateEntry({ ...entry, level: 8, day: 66 }), 'object');
  assert.equal(typeof validateEntry({ ...entry, level: 8, day: 65 }), 'string');
  assert.equal(typeof validateEntry({ ...entry, level: 10, day: 120 }), 'string');
  assert.equal(typeof validateEntry({ ...entry, level: 9, day: 80 }), 'object');
  assert.equal(MIN_DAYS[7], CAREER[7]!.req!.days);
});

test('carreira: todo cargo jogável tem salário e o save aceita o cargo', () => {
  for (let level = 0; level <= MAX_PLAYABLE; level++) {
    const s = ready(); s.level = level;
    const before = s.money;
    payday(s);
    // O consultor independente (cargo 9) não tem salário: vive dos contratos.
    assert.ok(Number.isFinite(s.money) && (level === 9 ? salary(s) === 0 : salary(s) > 0), `cargo ${level}: salário ${salary(s)}`);
    assert.ok(s.money !== before);
    assert.equal(parseSave(serialize(s)).level, level, `cargo ${level} não carrega`);
  }
  for (let level = 1; level <= 8; level++) assert.ok(salary({ ...ready(), level }) > salary({ ...ready(), level: level - 1 }), `cargo ${level}`);
});

test('carreira: save v5 ganha o contador de épicos a partir do histórico', () => {
  const s = ready();
  s.history = [createTicket(s, TICKET_TEMPLATES.find((t) => t.complexity === 'epic')!), createTicket(s, TICKET_TEMPLATES[0]!)];
  const v5 = JSON.parse(serialize(s));
  v5.version = 5; v5.state.version = 5; delete v5.state.stats.epics;
  const m = parseSave(JSON.stringify(v5));
  assert.equal(m.version, SAVE_VERSION);
  assert.equal(m.stats.epics, 1);
  assert.equal(m.stats.completed, s.stats.completed);
});
