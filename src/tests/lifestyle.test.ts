import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INDEPENDENT } from '../config/balance';
import { EQUIPMENT, GEAR } from '../data/equipment';
import { CONSUMABLE, SUBSCRIPTION } from '../data/services';
import { SKILLS } from '../data/skills';
import { TICKET_TEMPLATES, TWISTS } from '../data/tickets';
import { buyEquipment, consumableBlock, extraLeads, monthlyExpenses, subscribe, useConsumable } from '../engine/economy-engine';
import { createGame } from '../engine/game-engine';
import { attributes, gear } from '../engine/progression-engine';
import { createTicket, refreshOffers } from '../engine/ticket-engine';
import { hero } from './bot';

const rich = (level = 8, seed = 7) => {
  const s = createGame(hero, 'normal', seed, false);
  s.level = level; s.money = 1_000_000; s.reputation = 95; s.base.abap = 90; s.tutorial = -1; s.stats.completed = 10;
  return s;
};
const ONSITE = TWISTS.findIndex((t) => t.needs === 'car');

test('estilo de vida: itens com nome nos dois idiomas, cargo mínimo e custo mensal coerente', () => {
  const life = EQUIPMENT.filter((e) => e.lifestyle);
  assert.deepEqual(life.map((e) => e.id).sort(), ['apartment', 'car', 'suit']);
  for (const e of life) assert.ok(e.name[0] && e.name[1] && e.benefit[0] && e.benefit[1] && e.minLevel, e.id);
  assert.ok(CONSUMABLE.conference && SUBSCRIPTION.proprofile);
  assert.equal(ONSITE, TWISTS.length - 1, 'o tipo novo fica no fim da lista (variações antigas não mudam)');
});

test('estilo de vida: cargo mínimo trava a compra', () => {
  const s = rich(2);
  assert.equal(buyEquipment(s, 'car'), false);
  assert.equal(buyEquipment(s, 'apartment'), false);
  assert.ok(consumableBlock(s, 'conference'));
  s.level = 7;
  assert.ok(buyEquipment(s, 'car') && buyEquipment(s, 'apartment'));
});

test('estilo de vida: terno ajuda a negociar; apartamento melhora descanso e produtividade e custa por mês', () => {
  const s = rich();
  const neg = attributes(s).negotiation;
  const costs = monthlyExpenses(s);
  buyEquipment(s, 'suit');
  assert.equal(attributes(s).negotiation, Math.min(100, neg + 10));
  const before = gear(s);
  buyEquipment(s, 'apartment');
  assert.ok(gear(s).restEnergy > before.restEnergy && gear(s).productivity > before.productivity);
  assert.ok(monthlyExpenses(s) >= costs + GEAR.apartment!.upkeep * 0.9);
});

test('estilo de vida: projeto presencial só aparece com carro, e paga mais', () => {
  const twistOf = (s: ReturnType<typeof rich>) => { const name = createTicket(s, TICKET_TEMPLATES[0]!).variant[0].split('|')[0]; return TWISTS.findIndex((t) => t.name[0] === name); };
  const without = rich(); const withCar = rich(); buyEquipment(withCar, 'car');
  let seen = false;
  for (let i = 0; i < 200; i++) {
    assert.notEqual(twistOf(without), ONSITE);
    if (twistOf(withCar) === ONSITE) seen = true;
  }
  assert.ok(seen, 'com carro, o presencial aparece');
  assert.ok(TWISTS[ONSITE]!.reward > 1.3);
});

test('estilo de vida: conferência dá XP, reputação e um projeto; volta só depois de 60 dias', () => {
  const s = rich(5);
  s.offers = []; s.reputation = 50;
  s.skills = SKILLS.map((k) => k.id); // com as habilidades certas, o contato traz projeto avançado ou épico
  const xp = s.xp;
  assert.ok(useConsumable(s, 'conference'));
  assert.equal(s.xp, xp + 600);
  assert.equal(s.reputation, 56);
  assert.equal(s.offers.length, 1);
  assert.ok(['advanced', 'epic'].includes(s.offers[0]!.complexity));
  assert.ok(s.busyUntil >= s.time + 2 * 1440);
  assert.ok(consumableBlock(s, 'conference'));
  s.time += 60 * 1440 + 1;
  assert.equal(consumableBlock(s, 'conference'), null);
});

test('estilo de vida: perfil premium traz um lead a mais para o independente', () => {
  const s = rich(INDEPENDENT.level);
  s.skills.push('negotiation', 'consulting');
  assert.equal(extraLeads(s), 0);
  subscribe(s, 'proprofile');
  assert.equal(extraLeads(s), 1);
  s.offers = [];
  refreshOffers(s);
  assert.equal(s.offers.length, INDEPENDENT.leads + 1);
});
