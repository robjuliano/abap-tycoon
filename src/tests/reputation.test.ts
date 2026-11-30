import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TICKET_TEMPLATES } from '../data/tickets';
import { claimCoopReward } from '../engine/coop-engine';
import { useConsumable } from '../engine/economy-engine';
import { createGame } from '../engine/game-engine';
import { abandonTicket, completeTicket, createTicket } from '../engine/ticket-engine';
import { parseSave, serialize } from '../services/save';
import { addReputation } from '../utils/reputation';
import { hero } from './bot';

const vet = (rep: number) => {
  const s = createGame(hero, 'normal', 5, false);
  s.level = 6; s.reputation = rep; s.money = 100_000; s.base.abap = 90; s.tutorial = -1; s.stats.completed = 10;
  return s;
};

test('reputação: sem teto, só não fica negativa', () => {
  const s = { reputation: 98 };
  addReputation(s, 10);
  assert.equal(s.reputation, 108);
  addReputation(s, -500);
  assert.equal(s.reputation, 0);
});

test('reputação: entrega boa passa de 100; uma perda tira só o que perdeu', () => {
  const s = vet(140);
  const t = createTicket(s, TICKET_TEMPLATES[0]!);
  t.bugs = 0; t.deadline = s.time + 10 * 1440;
  s.ticket = t;
  completeTicket(s, t);
  assert.ok(s.reputation > 140, String(s.reputation));
  const before = s.reputation;
  s.ticket = createTicket(s, TICKET_TEMPLATES[0]!);
  const loss = s.ticket.repGain + 1;
  abandonTicket(s);
  assert.equal(s.reputation, before - loss, 'não volta para 100');
});

test('reputação: conferência e projeto em equipe também passam de 100; o save guarda o valor', () => {
  const s = vet(100);
  s.level = 5;
  assert.ok(useConsumable(s, 'conference'));
  assert.equal(s.reputation, 106);
  claimCoopReward(s, 'p1', 'datamigration', 10, 2, true);
  assert.ok(s.reputation > 106);
  assert.equal(parseSave(serialize(s)).reputation, s.reputation);
});
