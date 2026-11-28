import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EQUIPMENT, GEAR } from '../data/equipment';
import { EVENT } from '../data/events';
import { createGame } from '../engine/game-engine';
import { eligibleEvents } from '../engine/event-engine';
import { buyEquipment } from '../engine/economy-engine';
import { attributes } from '../engine/progression-engine';
import { hero } from './bot';

const rich = () => { const s = createGame(hero, 'normal', 21, false); s.money = 50_000; s.stats.completed = 5; return s; };
const ids = (s: ReturnType<typeof rich>) => eligibleEvents(s).map((e) => e.id);

test('loja: itens com ids únicos, textos bilíngues e eventos bloqueados que existem', () => {
  assert.ok(EQUIPMENT.length >= 18);
  assert.equal(new Set(EQUIPMENT.map((e) => e.id)).size, EQUIPMENT.length);
  for (const e of EQUIPMENT) {
    assert.ok(e.name[0] && e.name[1] && e.benefit[0] && e.benefit[1], e.id);
    assert.ok(e.price > 0 && e.upkeep >= 0, e.id);
    for (const b of e.blocks ?? []) assert.ok(EVENT[b], `${e.id} bloqueia ${b}, que não existe`);
  }
  // A lista da loja vai do mais barato ao mais caro.
  for (let i = 1; i < EQUIPMENT.length; i++) assert.ok(EQUIPMENT[i]!.price >= EQUIPMENT[i - 1]!.price, EQUIPMENT[i]!.id);
});

test('loja: fibra acaba com a VPN caindo e nobreak com a queda de energia', () => {
  const s = rich();
  s.ticket = { stage: 'DEVELOPMENT' } as never; // eventos que pedem chamado em andamento
  assert.ok(ids(s).includes('vpn'));
  assert.ok(ids(s).includes('power'));
  assert.ok(buyEquipment(s, 'fiber'));
  assert.ok(!ids(s).includes('vpn'));
  assert.ok(buyEquipment(s, 'nobreak'));
  assert.ok(!ids(s).includes('power'));
});

test('loja: o evento do gato só existe para quem adotou', () => {
  const s = rich();
  assert.ok(!ids(s).includes('catkeys'));
  assert.ok(buyEquipment(s, 'cat'));
  assert.ok(ids(s).includes('catkeys'));
});

test('loja: kit de câmera soma comunicação', () => {
  const s = rich();
  const before = attributes(s).communication;
  assert.ok(buyEquipment(s, 'camkit'));
  assert.equal(attributes(s).communication, Math.min(100, before + GEAR.camkit!.bonus!.communication!));
});
