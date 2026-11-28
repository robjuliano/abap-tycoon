import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOSTS, CONSUMABLES, SUBSCRIPTIONS } from '../data/services';
import { EVENT } from '../data/events';
import { TICKET_TEMPLATES } from '../data/tickets';
import { createGame } from '../engine/game-engine';
import { eligibleEvents } from '../engine/event-engine';
import { consumableBlock, payday, subscribe, subscriptionCost, unsubscribe, useConsumable } from '../engine/economy-engine';
import { attributes, gear, studyRate } from '../engine/progression-engine';
import { createTicket } from '../engine/ticket-engine';
import { hero } from './bot';

const game = () => { const s = createGame(hero, 'normal', 33, false); s.money = 20_000; s.stats.completed = 5; s.energy = 50; s.stress = 50; return s; };

test('serviços: dados bilíngues, ids únicos e referências válidas', () => {
  const all = [...CONSUMABLES, ...SUBSCRIPTIONS];
  assert.equal(new Set(all.map((x) => x.id)).size, all.length);
  for (const x of all) assert.ok(x.name[0] && x.name[1] && x.benefit[0] && x.benefit[1] && x.price > 0 && x.icon, x.id);
  for (const c of CONSUMABLES) if (c.boost) assert.ok(BOOSTS[c.boost.id], c.id);
  for (const s of SUBSCRIPTIONS) for (const b of s.blocks ?? []) assert.ok(EVENT[b], `${s.id}: ${b}`);
});

test('serviços: consumível aplica efeito, cobra e respeita o tempo de espera', () => {
  const s = game();
  assert.ok(useConsumable(s, 'delivery'));
  assert.equal(s.energy, 65); assert.equal(s.stress, 45); assert.equal(s.money, 20_000 - 45);
  assert.ok(consumableBlock(s, 'delivery'));
  assert.equal(useConsumable(s, 'delivery'), false);
  s.time += 5 * 60;
  assert.equal(consumableBlock(s, 'delivery'), null);
});

test('serviços: energético dá energia mas deixa o trabalho mais estressante por 6h', () => {
  const s = game();
  const before = gear(s).workStress;
  assert.ok(useConsumable(s, 'energydrink'));
  assert.ok(gear(s).workStress > before);
  s.time += 6 * 60 + 1;
  assert.equal(gear(s).workStress, before);
});

test('serviços: viagem só sem chamado em andamento, zera estresse e rende por 5 dias', () => {
  const s = game();
  s.ticket = createTicket(s, TICKET_TEMPLATES[0]!);
  assert.ok(consumableBlock(s, 'getaway'));
  s.ticket = null;
  assert.ok(useConsumable(s, 'getaway'));
  assert.equal(s.stress, 0); assert.equal(s.energy, 100);
  assert.ok(gear(s).productivity > 0);
  s.time += 121 * 60;
  assert.equal(gear(s).productivity, 0);
});

test('serviços: assinatura cobra ao assinar e no dia de pagamento, e cancela', () => {
  const s = game();
  assert.ok(subscribe(s, 'gym'));
  assert.equal(subscribe(s, 'gym'), false);
  assert.equal(s.money, 20_000 - 120);
  assert.ok(gear(s).workEnergy < 0);
  const ledger = s.ledger.length;
  payday(s);
  assert.ok(s.ledger.slice(0, s.ledger.length - ledger).some((e) => e.label[0] === 'Assinaturas' && e.amount === -120));
  assert.ok(unsubscribe(s, 'gym'));
  assert.equal(subscriptionCost(s), 0);
  assert.equal(gear(s).workEnergy, 0);
});

test('serviços: inglês, estudo, coworking e contador fazem o que prometem', () => {
  const s = game();
  const english = attributes(s).english;
  const rate = studyRate(s, 'rap');
  subscribe(s, 'englishclass'); subscribe(s, 'sandbox'); subscribe(s, 'coworking'); subscribe(s, 'accountant');
  assert.equal(attributes(s).english, english + 10);
  assert.ok(studyRate(s, 'rap') > rate * 1.29);
  s.ticket = { stage: 'DEVELOPMENT' } as never;
  const events = eligibleEvents(s).map((e) => e.id);
  assert.ok(!events.includes('vpn') && !events.includes('power'));
  s.ticket = null;
  // Mesma semente: o freelance com contador paga ~12% a mais.
  const a = game(); const b = game(); subscribe(b, 'accountant'); a.money = b.money;
  const tpl = TICKET_TEMPLATES[0]!;
  const ratio = createTicket(b, tpl, true).reward / createTicket(a, tpl, true).reward;
  assert.ok(ratio > 1.08 && ratio < 1.16, String(ratio));
});
