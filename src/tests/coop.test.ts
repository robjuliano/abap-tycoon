import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BURST_HOURS, MAX_HOURS_PER_SECOND, MAX_OPEN_PROJECTS, Offices, PROJECT_HOURS, PROJECT_SIZES, type OfficeView, type Project } from '../../scripts/office.mjs';
import { COOP } from '../config/balance';
import { COOP_PROJECTS, COOP_PROJECT } from '../data/coop';
import { claimCoopReward, coopReward, startCoopTask, stopCoopTask, takeCoopHours } from '../engine/coop-engine';
import { createGame, isWorking, SAVE_VERSION, tick } from '../engine/game-engine';
import { parseSave, serialize } from '../services/save';
import { hero } from './bot';

const file = () => join(mkdtempSync(join(tmpdir(), 'coop-')), 'offices.json');
const run = (n: number) => n.toString(16).padStart(32, '0');
const member = (name: string) => ({ name, company: '', look: { skin: 0, hair: 0, hairStyle: 0, shirt: 0 }, level: 3 });
const HOUR = 3_600_000;

async function office() {
  const o = new Offices(file());
  const v = (await o.create(run(1), member('Ana'), 0)) as OfficeView;
  await o.join(run(2), v.code, member('Bia'), 0);
  return { o, code: v.code };
}

test('projetos: dados bilíngues e ids que o servidor aceita', () => {
  assert.equal(new Set(COOP_PROJECTS.map((p) => p.id)).size, COOP_PROJECTS.length);
  for (const p of COOP_PROJECTS) {
    assert.ok(/^[a-z0-9]{1,24}$/.test(p.id) && PROJECT_SIZES[p.size], p.id);
    assert.ok(p.title[0] && p.title[1] && p.description[0] && p.description[1], p.id);
  }
});

test('projetos: propor tem limite, e o mesmo projeto não roda duas vezes', async () => {
  const { o, code } = await office();
  const p = (await o.propose(run(1), code, 'datamigration', 'm', 1000)) as Project;
  assert.equal(p.phases.reduce((a, ph) => a + ph.need, 0), PROJECT_SIZES.m);
  assert.equal(p.deadline, 1000 + PROJECT_HOURS * HOUR);
  assert.equal(await o.propose(run(2), code, 'datamigration', 'm', 1000), 'esse projeto já está em andamento');
  for (let i = 1; i < MAX_OPEN_PROJECTS; i++) await o.propose(run(2), code, `extra${i}`, 'l', 1000);
  assert.match(String(await o.propose(run(2), code, 'outro', 'xl', 1000)), /demais/);
  assert.equal(await o.propose(run(9), code, 'x', 'm'), 'você não está neste escritório');
  assert.equal(await o.propose(run(1), code, 'X!', 'm'), 'projeto inválido');
});

test('projetos: fase não passa a anterior, horas têm teto plausível, e o projeto conclui', async () => {
  const { o, code } = await office();
  const p = (await o.propose(run(1), code, 'datamigration', 'm', 0)) as Project;
  const [a, d, t, tr] = p.phases.map((ph) => ph.need);
  // Desenvolvimento antes de qualquer análise: nada é aceito.
  let r = (await o.work(run(2), code, p.id, 1, 10, 60_000)) as { accepted: number };
  assert.equal(r.accepted, 0);
  // Envio exagerado logo de cara: cortado pelo teto de plausibilidade.
  r = (await o.work(run(1), code, p.id, 0, 100, 1000)) as { accepted: number };
  assert.ok(Math.abs(r.accepted - Math.min(a!, MAX_HOURS_PER_SECOND + BURST_HOURS)) < 0.01, String(r.accepted));
  // Com tempo real suficiente, completa a análise; a dev pode ir até a mesma proporção.
  await o.work(run(1), code, p.id, 0, a!, 600_000);
  r = (await o.work(run(2), code, p.id, 1, d!, 1_200_000)) as { accepted: number };
  assert.equal(r.accepted, d);
  await o.work(run(1), code, p.id, 2, t!, 1_800_000);
  const done = (await o.work(run(2), code, p.id, 3, tr!, 2_400_000)) as { accepted: number; project: Project };
  assert.equal(done.project.status, 'done');
  assert.deepEqual(o.data!.offices[code]!.feed.slice(0, 2).map((f) => f.kind), ['badge', 'projectdone'], 'concluído, e a 1ª conquista da equipe logo depois');
  // Depois de concluído, não aceita mais horas.
  assert.equal(((await o.work(run(1), code, p.id, 3, 5, 3_000_000)) as { accepted: number }).accepted, 0);
});

test('projetos: prazo vencido vira falha e encerrados somem depois de uma semana', async () => {
  const { o, code } = await office();
  const p = (await o.propose(run(1), code, 'fioriportal', 'l', 0)) as Project;
  const late = PROJECT_HOURS * HOUR + 1;
  const r = (await o.work(run(1), code, p.id, 0, 5, late)) as { accepted: number; project: Project };
  assert.equal(r.project.status, 'failed');
  assert.equal(r.accepted, 0);
  assert.equal(o.projects(code, late + 6 * 24 * HOUR).length, 1);
  assert.equal(o.projects(code, late + 8 * 24 * HOUR).length, 0);
});

test('projetos: no jogo, horas trabalhadas acumulam e são enviadas em lotes', () => {
  const s = createGame(hero, 'normal', 4, false);
  s.time = 10 * 60; s.energy = 100; s.stress = 0;
  assert.ok(startCoopTask(s, 'abcd1234', 1));
  assert.ok(isWorking(s));
  tick(s, 120);
  assert.ok(s.coopPending > 1, String(s.coopPending));
  const sent = takeCoopHours(s)!;
  assert.equal(sent.project, 'abcd1234'); assert.equal(sent.phase, 1);
  assert.equal(s.coopPending, 0);
  assert.equal(takeCoopHours(s), null, 'nada acumulado, nada a enviar');
  stopCoopTask(s);
  assert.equal(s.coopTask, null); assert.equal(s.activity, 'idle');
});

test('projetos: recompensa por hora, bônus de equipe, uma vez só; falha não paga', () => {
  const s = createGame(hero, 'normal', 4, false);
  const money = s.money;
  const r = coopReward(10, 3, true);
  assert.equal(r.money, Math.round(10 * COOP.moneyPerHour * 1.2 / 10) * 10);
  assert.deepEqual(coopReward(10, 3, false), { money: 0, xp: 0, rep: 0 });
  assert.ok(coopReward(10, 4, true).money > coopReward(10, 1, true).money);
  assert.ok(claimCoopReward(s, 'p1', 'datamigration', 10, 3, true));
  assert.equal(s.money, money + r.money);
  assert.equal(s.stats.coop, 1);
  assert.ok(s.achievements.includes('teamwork'));
  assert.equal(claimCoopReward(s, 'p1', 'datamigration', 10, 3, true), false, 'não paga duas vezes');
  assert.ok(claimCoopReward(s, 'p2', 'datamigration', 10, 3, false));
  assert.equal(s.money, money + r.money);
  assert.ok(COOP_PROJECT.datamigration);
});

test('projetos: save v7 ganha os campos de projeto em equipe', () => {
  const s = createGame(hero, 'normal', 4, false);
  const v7 = JSON.parse(serialize(s));
  v7.version = 7; v7.state.version = 7;
  delete v7.state.coopTask; delete v7.state.coopPending; delete v7.state.coopClaimed; delete v7.state.stats.coop;
  const m = parseSave(JSON.stringify(v7));
  assert.equal(m.version, SAVE_VERSION);
  assert.equal(m.coopTask, null); assert.equal(m.coopPending, 0); assert.deepEqual(m.coopClaimed, []); assert.equal(m.stats.coop, 0);
  const odd = JSON.parse(serialize(s)); odd.state.coopTask = { project: 'x', phase: 9 }; odd.state.coopPending = -3;
  const m2 = parseSave(JSON.stringify(odd));
  assert.equal(m2.coopTask, null); assert.equal(m2.coopPending, 0);
});
