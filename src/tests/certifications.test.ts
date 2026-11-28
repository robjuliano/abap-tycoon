import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAM } from '../config/balance';
import { CERT, CERTIFICATIONS, LEGACY_CERTS, TRACKS } from '../data/certifications';
import { CHALLENGE } from '../data/challenges';
import { SKILL } from '../data/skills';
import { TICKET_TEMPLATES } from '../data/tickets';
import { examPassMark, takeExam } from '../engine/economy-engine';
import { createGame, drawExam, examPool, SAVE_VERSION } from '../engine/game-engine';
import { certificationBlock, examPrice } from '../engine/progression-engine';
import { createTicket, isEligible } from '../engine/ticket-engine';
import { parseSave, serialize } from '../services/save';
import { hero } from './bot';

const game = () => {
  const s = createGame(hero, 'normal', 91, false);
  s.money = 50_000; s.base.abap = 80; s.reputation = 100;
  s.skills.push('oo', 'performance', 'cds', 'rap', 'odata', 'parallel', 'debugging', 'fiori', 'abapcloud', 'cleancore', 'webservices');
  return s;
};

test('certificações: dados bilíngues, trilhas e pré-requisitos válidos', () => {
  assert.equal(new Set(CERTIFICATIONS.map((c) => c.id)).size, CERTIFICATIONS.length);
  for (const c of CERTIFICATIONS) {
    assert.ok(c.name[0] && c.name[1] && c.price > 0 && c.xp > 0, c.id);
    assert.ok(TRACKS.some((t) => t.id === c.track), c.id);
    for (const r of c.requires) assert.ok(CERT[r] && CERTIFICATIONS.indexOf(CERT[r]!) < CERTIFICATIONS.indexOf(c), `${c.id} requer ${r}`);
    for (const k of c.skills) assert.ok(SKILL[k], `${c.id}: ${k}`);
    // A prova tem questões de sobra para não repetir sempre as mesmas.
    assert.ok(examPool(c.id).length >= EXAM.questions * 2, `${c.id}: ${examPool(c.id).length} questões`);
  }
  for (const id of Object.values(LEGACY_CERTS)) assert.ok(CERT[id]);
  for (const t of TICKET_TEMPLATES) if (t.cert) assert.ok(CERT[t.cert], t.id);
});

test('certificações: prova de 10 questões sorteadas do conjunto da trilha', () => {
  for (const c of CERTIFICATIONS) {
    const ids = drawExam(game(), c.id);
    assert.equal(ids.length, EXAM.questions, c.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.ok(CERT[c.id]!.pool(CHALLENGE[id]!), `${c.id}: ${id}`);
  }
});

test('certificações: passa com 70%; reprovou, espera 7 dias e paga metade', () => {
  const s = game();
  assert.equal(examPassMark(10), 7);
  const full = CERT.dev1!.price;
  const money = s.money;
  assert.equal(takeExam(s, 'dev1', 6, 10), false);
  assert.equal(s.money, money - full);
  assert.match(certificationBlock(s, 'dev1')![0], /7 dia/);
  s.time += 6 * 1440;
  assert.match(certificationBlock(s, 'dev1')![0], /1 dia/);
  s.time += 1440;
  assert.equal(certificationBlock(s, 'dev1'), null);
  assert.equal(examPrice(s, 'dev1'), full / 2);
  assert.ok(takeExam(s, 'dev1', 7, 10));
  assert.equal(s.money, money - full - full / 2);
  assert.ok(s.certifications.includes('dev1'));
  assert.deepEqual(s.examFails, {});
});

test('certificações: trilhas exigem a anterior e as habilidades', () => {
  const s = game();
  assert.match(certificationBlock(s, 'dev2')![1], /Requires ABAP Associate/);
  takeExam(s, 'dev1', 10, 10);
  assert.equal(certificationBlock(s, 'dev2'), null);
  s.skills = s.skills.filter((k) => k !== 'cds');
  assert.match(certificationBlock(s, 'cloud1')![1], /skill/);
});

test('certificações: liberam chamados exclusivos e valorizam o freelance', () => {
  const s = game();
  const exclusive = TICKET_TEMPLATES.filter((t) => t.cert);
  assert.ok(exclusive.length >= 5);
  assert.ok(exclusive.every((t) => !isEligible(s, t)));
  const a = game(); const b = game();
  for (const id of ['dev1', 'dev2', 'cloud1']) b.certifications.push(id);
  assert.ok(exclusive.filter((t) => isEligible(b, t)).map((t) => t.cert).sort().join() === 'cloud1,dev2');
  const tpl = TICKET_TEMPLATES[0]!;
  const ratio = createTicket(b, tpl, true).reward / createTicket(a, tpl, true).reward;
  assert.ok(ratio > 1.08 && ratio < 1.16, String(ratio));
});

test('certificações: save v4 converte as certificações antigas sem perder nada', () => {
  const s = game();
  const v4 = JSON.parse(serialize(s));
  v4.version = 4; v4.state.version = 4; delete v4.state.examFails;
  v4.state.certifications = ['found', 'assoc', 'cloud'];
  const m = parseSave(JSON.stringify(v4));
  assert.equal(m.version, SAVE_VERSION);
  assert.deepEqual(m.certifications, ['dev1', 'dev2', 'cloud1']);
  assert.deepEqual(m.examFails, {});
  // Ids que não existem são descartados.
  const odd = JSON.parse(serialize(s)); odd.state.certifications = ['dev1', 'xyz']; odd.state.examFails = { dev2: 10, foo: 1, cloud1: 'x' };
  const m2 = parseSave(JSON.stringify(odd));
  assert.deepEqual(m2.certifications, ['dev1']); assert.deepEqual(m2.examFails, { dev2: 10 });
});
