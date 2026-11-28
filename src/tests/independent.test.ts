import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INDEPENDENT } from '../config/balance';
import { CLIENTS, TICKET_TEMPLATES } from '../data/tickets';
import { EVENT } from '../data/events';
import { independent, payday, salary, slowMonth } from '../engine/economy-engine';
import { resolveEvent, triggerEvent } from '../engine/event-engine';
import { createGame, SAVE_VERSION } from '../engine/game-engine';
import { completeTicket, createTicket, negotiate, negotiationChance, refreshOffers } from '../engine/ticket-engine';
import { parseSave, serialize } from '../services/save';
import { hero } from './bot';

const pro = (seed = 11) => {
  const s = createGame(hero, 'normal', seed, false);
  s.level = INDEPENDENT.level; s.reputation = 95; s.base.abap = 90; s.money = 50_000; s.tutorial = -1; s.stats.completed = 10;
  s.skills.push('oo', 'cds', 'rap', 'odata', 'performance', 'negotiation', 'consulting');
  return s;
};

test('independente: sem salário; no pagamento sai imposto sobre o faturado e os custos da empresa', () => {
  const s = pro();
  assert.ok(independent(s));
  assert.equal(salary(s), 0);
  s.monthBilled = 40_000;
  const before = s.money;
  payday(s);
  const tax = s.ledger.find((e) => e.label[0].startsWith('Impostos'))!;
  assert.equal(tax.amount, -Math.round(40_000 * INDEPENDENT.tax));
  assert.ok(s.ledger.some((e) => e.amount === -INDEPENDENT.fixedCosts));
  assert.ok(!s.ledger.some((e) => e.label[0] === 'Salário'));
  assert.equal(s.monthBilled, 0);
  assert.ok(s.money < before);
});

test('independente: leads são contratos diretos, mais baratos que a tabela, e o mês fraco traz menos', () => {
  const s = pro();
  s.offers = [];
  refreshOffers(s);
  assert.equal(s.offers.length, INDEPENDENT.leads);
  assert.ok(s.offers.every((t) => t.freelance));
  s.offers = []; s.slowUntil = s.time + 1440;
  assert.ok(slowMonth(s));
  refreshOffers(s);
  assert.equal(s.offers.length, INDEPENDENT.slowLeads);
  // Mesmo chamado e mesma semente: o independente recebe `rate` do freelance do empregado.
  const tpl = TICKET_TEMPLATES[0]!;
  const a = pro(5); const b = pro(5); b.level = 8;
  const ratio = createTicket(a, tpl, true).reward / createTicket(b, tpl, true).reward;
  assert.ok(Math.abs(ratio - INDEPENDENT.rate) < 0.03, String(ratio));
});

test('independente: entrega boa fideliza o cliente, que passa a pagar mais; cliente queimado some', () => {
  const s = pro();
  const t = createTicket(s, TICKET_TEMPLATES[0]!, true);
  t.bugs = 0; t.deadline = s.time + 5 * 1440;
  s.ticket = t;
  completeTicket(s, t);
  assert.ok((s.clients[t.client] ?? 0) >= 1, `relacionamento ${s.clients[t.client]}`);
  assert.ok(s.monthBilled > 0);
  // Relacionamento alto aumenta o valor; muito baixo, o cliente não chama mais.
  const tpl = TICKET_TEMPLATES[0]!;
  const fan = pro(9); const plain = pro(9);
  for (const c of CLIENTS) fan.clients[c.name] = 10;
  const ratio = createTicket(fan, tpl, true).reward / createTicket(plain, tpl, true).reward;
  assert.ok(ratio > 1.1, String(ratio));
  const burned = pro(3);
  for (const c of CLIENTS.slice(1)) burned.clients[c.name] = -5;
  burned.offers = [];
  refreshOffers(burned);
  assert.ok(burned.offers.every((x) => x.client === CLIENTS[0]!.name));
});

test('independente: negociar uma vez por proposta; sobe o valor, mantém ou perde o cliente', () => {
  const outcomes = new Set<string>();
  for (let seed = 1; seed < 60 && outcomes.size < 3; seed++) {
    const s = pro(seed);
    s.offers = [];
    refreshOffers(s);
    const t = s.offers[0]!;
    const before = t.reward;
    const r = negotiate(s, t.uid)!;
    outcomes.add(r);
    if (r === 'up') assert.ok(s.offers[0]!.reward >= Math.round(before * 1.1 / 10) * 10);
    if (r === 'lost') assert.ok(!s.offers.some((x) => x.uid === t.uid));
    if (r === 'same') assert.equal(s.offers[0]!.reward, before);
    assert.equal(negotiate(s, t.uid), null, 'segunda tentativa não vale');
  }
  assert.deepEqual([...outcomes].sort(), ['lost', 'same', 'up']);
  // Empregado não negocia; relacionamento melhora a chance.
  const emp = pro(); emp.level = 8; emp.offers = [createTicket(emp, TICKET_TEMPLATES[0]!, true)];
  assert.equal(negotiate(emp, emp.offers[0]!.uid), null);
  const s = pro(); s.offers = []; refreshOffers(s);
  const t = s.offers[0]!;
  const chance = negotiationChance(s, t);
  s.clients[t.client] = 10;
  assert.ok(negotiationChance(s, t) > chance);
});

test('independente: eventos de mercado ligam e desligam o mês fraco', () => {
  const s = pro();
  assert.ok(EVENT.slowmarket && EVENT.latepayment && EVENT.taxletter);
  triggerEvent(s, 'slowmarket');
  resolveEvent(s, 2); // descansar: o mês fica fraco
  assert.ok(slowMonth(s));
  s.time += 60;
  triggerEvent(s, 'slowmarket');
  s.base.negotiation = 100; s.skills.push('consulting');
  resolveEvent(s, 0); // prospectar: com negociação alta, encerra o mês fraco
  if (s.eventResult!.success) assert.ok(!slowMonth(s));
});

test('independente: save v8 ganha os campos de consultor', () => {
  const s = pro();
  const v8 = JSON.parse(serialize(s));
  v8.version = 8; v8.state.version = 8;
  for (const k of ['clients', 'monthBilled', 'slowUntil', 'negotiated']) delete v8.state[k];
  const m = parseSave(JSON.stringify(v8));
  assert.equal(m.version, SAVE_VERSION);
  assert.deepEqual(m.clients, {}); assert.equal(m.monthBilled, 0); assert.equal(m.slowUntil, 0); assert.deepEqual(m.negotiated, []);
  const odd = JSON.parse(serialize(s)); odd.state.clients = { 'Cliente Inventado': 3, [CLIENTS[0]!.name]: 99 };
  assert.deepEqual(parseSave(JSON.stringify(odd)).clients, { [CLIENTS[0]!.name]: INDEPENDENT.clientRepMax });
});
