import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BADGES, MAX_LEVEL, officeHandler, Offices, PROJECT_BONUS, RANKING_TOP, validateMember, weekOf, type OfficeView, type Project } from '../../scripts/office.mjs';
import { MAX_PLAYABLE } from '../data/career';
import { OFFICE_BADGES } from '../data/office-badges';

const file = () => join(mkdtempSync(join(tmpdir(), 'office-rank-')), 'offices.json');
const run = (n: number) => n.toString(16).padStart(32, '0');
const member = (name: string, level = 3) => ({ name, company: 'Firma', look: { skin: 1, hair: 2, hairStyle: 0, shirt: 3 }, level });
const view = (v: OfficeView | string) => { assert.equal(typeof v, 'object', String(v)); return v as OfficeView; };
const sink = () => { const out: string[] = []; return { out, write: (s: string) => out.push(s), end: () => out.push('<end>') }; };
const T = Date.now();

/** Escritório com `n` pessoas (runs 1..n, a partir de `base`). */
async function office(o: Offices, n: number, base = 0) {
  const a = view(await o.create(run(base + 1), member(`P${base + 1}`), T));
  for (let i = 2; i <= n; i++) view(await o.join(run(base + i), a.code, member(`P${base + i}`), T));
  return a.code;
}
/** Todos os `runs` trabalham em todas as fases até o projeto fechar. Devolve o relógio no fim. */
async function finish(o: Offices, code: string, runs: string[], id: string, start: number) {
  let t = start;
  for (let ph = 0; ph < 4; ph++) {
    const need = o.data!.offices[code]!.projects!.find((p) => p.id === id)!.phases[ph]!.need;
    for (const r of runs) { t += 100_000; await o.work(r, code, id, ph, Math.min(100, need / runs.length + 0.01), t); }
  }
  return t;
}

test('ranking de escritórios: horas viram pontos, projeto concluído dá bônus e a 1ª conquista', async () => {
  const o = new Offices(file());
  const code = await office(o, 2);
  const s = sink();
  o.connect(code, Object.keys(o.data!.offices[code]!.members)[0]!, s);
  const p = (await o.propose(run(1), code, 'datamigration', 'm', T)) as Project;
  const t = await finish(o, code, [run(1), run(2)], p.id, T);
  const team = o.team(code, t);
  assert.equal(o.data!.offices[code]!.projects![0]!.status, 'done');
  assert.equal(team.stats.projects, 1);
  assert.ok(team.stats.hours >= 120 && team.stats.hours < 121, String(team.stats.hours));
  assert.equal(team.stats.points, Math.floor(team.stats.hours + PROJECT_BONUS.m + 0.001));
  assert.equal(team.stats.weekPoints, team.stats.points);
  assert.ok(team.badges.firstproject);
  const feed = o.data!.offices[code]!.feed;
  assert.equal(feed.filter((f) => f.kind === 'badge' && f.ref === 'firstproject').length, 1);
  assert.ok(s.out.some((x) => x.startsWith('event: team')), 'o placar vai pelo fluxo');
  // A conquista não se repete no segundo projeto.
  const p2 = (await o.propose(run(1), code, 'branchrollout', 'm', t)) as Project;
  await finish(o, code, [run(1), run(2)], p2.id, t);
  assert.equal(o.data!.offices[code]!.feed.filter((f) => f.ref === 'firstproject').length, 1);
});

test('ranking de escritórios: a semana vira na segunda-feira e zera só os pontos da semana', async () => {
  const monday = Date.UTC(2026, 10, 30, 3); // segunda 0 h em Brasília
  assert.equal(weekOf(monday), weekOf(monday + 6 * 86_400_000 + 86_399_000));
  assert.equal(weekOf(monday - 1000) + 1, weekOf(monday));
  const o = new Offices(file());
  const code = await office(o, 1);
  const p = (await o.propose(run(1), code, 'datamigration', 'm', T)) as Project;
  await o.work(run(1), code, p.id, 0, 5, T + 1000);
  assert.equal(o.team(code, T + 2000).stats.weekPoints, 5);
  const later = T + 8 * 86_400_000;
  assert.equal(o.team(code, later).stats.weekPoints, 0);
  assert.equal(o.team(code, later).stats.points, 5);
  const r = await o.ranking(null, later);
  assert.equal(r.week.length, 0);
  assert.equal(r.all[0]!.points, 5);
});

test('ranking de escritórios: conquistas de equipe (casa cheia, daily em pé, todo mundo junto, projetão)', async () => {
  const o = new Offices(file());
  const code = await office(o, 3);
  assert.ok(!o.team(code).badges.fullhouse);
  view(await o.join(run(4), code, member('P4'), T));
  assert.ok(o.team(code).badges.fullhouse);
  const who = Object.keys(o.data!.offices[code]!.members);
  o.connect(code, who[0]!, sink()); o.connect(code, who[1]!, sink());
  assert.ok(!o.team(code).badges.standup);
  o.connect(code, who[2]!, sink());
  assert.ok(o.team(code).badges.standup);
  const p = (await o.propose(run(1), code, 'brownfield', 'xl', T)) as Project;
  await finish(o, code, [run(1), run(2), run(3), run(4)], p.id, T);
  const b = o.team(code).badges;
  assert.ok(b.xl && b.allhands && b.firstproject);
  assert.ok(!b.hours500);
});

test('ranking de escritórios: nome do escritório, validado e avisado no mural', async () => {
  const o = new Offices(file());
  const code = await office(o, 2);
  assert.equal(await o.rename(run(2), code, '  <>  '), 'nome inválido');
  assert.equal(await o.rename(run(9), code, 'Squad'), 'você não está neste escritório');
  const t = await o.rename(run(2), code, 'Squad <b>do Z</b> que tem um nome comprido demais');
  assert.equal(typeof t, 'object');
  assert.equal(o.data!.offices[code]!.name, 'Squad bdo Z/b que tem um');
  assert.equal(o.data!.offices[code]!.feed[0]!.kind, 'renamed');
  assert.equal(view(await o.hello(run(1), code, member('P1'))).name, 'Squad bdo Z/b que tem um');
});

test('ranking de escritórios: ordem por pontos, sem código nem runId, o seu marcado', async () => {
  const o = new Offices(file());
  const a = await office(o, 1, 0);
  const b = await office(o, 1, 10);
  const c = await office(o, 1, 20); // sem pontos: fica fora, a não ser para quem é dele
  for (const [code, r, h] of [[a, run(1), 4], [b, run(11), 9]] as const) {
    const p = (await o.propose(r, code, 'datamigration', 'm', T)) as Project;
    await o.work(r, code, p.id, 0, h, T + 1000);
  }
  await o.rename(run(11), b, 'Time B');
  const whoA = Object.keys(o.data!.offices[a]!.members)[0]!;
  const r = await o.ranking(whoA, T + 2000);
  assert.deepEqual(r.all.map((x) => x.points), [9, 4]);
  assert.equal(r.all[0]!.name, 'Time B');
  assert.equal(r.total, 2);
  assert.ok(r.all[1]!.mine && !r.all[0]!.mine);
  assert.equal(r.mine!.position, 2);
  assert.equal(r.mine!.weekPosition, 2);
  const text = JSON.stringify(r);
  for (const code of [a, b, c]) assert.ok(!text.includes(code), 'o código do escritório não pode aparecer');
  for (const n of [1, 11, 21]) assert.ok(!text.includes(run(n)) && !text.includes(whoA));
  const whoC = Object.keys(o.data!.offices[c]!.members)[0]!;
  const rc = await o.ranking(whoC, T + 2000);
  assert.equal(rc.mine!.position, null);
  assert.equal(rc.all.length, 2);
  // Top limitado.
  const big = new Offices(file());
  for (let i = 0; i < RANKING_TOP + 3; i++) {
    const code = await office(big, 1, 100 + i * 2);
    const p = (await big.propose(run(101 + i * 2), code, 'datamigration', 'm', T)) as Project;
    await big.work(run(101 + i * 2), code, p.id, 0, 1 + (i % 6), T + 1000);
  }
  const rb = await big.ranking(null, T + 2000);
  assert.equal(rb.all.length, RANKING_TOP);
  assert.equal(rb.total, RANKING_TOP + 3);
});

test('ranking de escritórios: offices.json antigo (sem placar) ganha placar a partir dos projetos guardados', async () => {
  const f = file();
  const o = new Offices(f);
  const code = await office(o, 2);
  const p = (await o.propose(run(1), code, 'datamigration', 'm', T)) as Project;
  await finish(o, code, [run(1), run(2)], p.id, T);
  const legacy = structuredClone(o.data!);
  const off = legacy.offices[code]!;
  delete off.stats; delete off.badges; delete off.name;
  off.feed = off.feed.filter((x) => x.kind !== 'badge');
  writeFileSync(f, JSON.stringify(legacy));
  const again = new Offices(f);
  const r = await again.ranking();
  assert.equal(r.all.length, 1);
  assert.equal(r.all[0]!.projects, 1);
  assert.equal(r.all[0]!.points, Math.floor(120 + PROJECT_BONUS.m));
  assert.equal(r.all[0]!.name, '');
  // As conquistas que já valiam saem na próxima mudança.
  const v = view(await again.join(run(3), code, member('P3'), T));
  assert.ok(v.badges.firstproject);
});

test('ranking de escritórios: conquistas com nome nos dois idiomas; cargo 9 entra no escritório', () => {
  assert.deepEqual(OFFICE_BADGES.map((b) => b.id), BADGES);
  for (const b of OFFICE_BADGES) assert.ok(b.icon && b.name[0] && b.name[1] && b.desc[0] && b.desc[1], b.id);
  assert.equal(MAX_LEVEL, MAX_PLAYABLE, 'o escritório aceita todos os cargos jogáveis');
  assert.equal(typeof validateMember(member('Ana', MAX_PLAYABLE)), 'object');
});

test('ranking de escritórios: rotas HTTP (GET do ranking e ação de renomear)', async () => {
  const o = new Offices(file());
  const handle = officeHandler(o);
  const server = createServer((req, res) => { void handle(req, res).then((ok) => { if (!ok) res.writeHead(404).end(); }); });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const created = view(await o.create(run(1), member('Ana'), T));
    const rename = await fetch(`${base}/api/office`, { method: 'POST', body: JSON.stringify({ action: 'rename', id: run(1), code: created.code, name: 'Squad' }) });
    assert.equal(rename.status, 200);
    assert.equal(((await rename.json()) as { name: string }).name, 'Squad');
    const res = await fetch(`${base}/api/office/ranking?code=${created.code}&key=${created.key}`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { mine: { name: string } | null; all: unknown[] };
    assert.equal(body.mine!.name, 'Squad');
    assert.equal(body.all.length, 0, 'sem pontos ainda');
    assert.equal((await fetch(`${base}/api/office/ranking`)).status, 429, 'um pedido por segundo');
    assert.equal((await fetch(`${base}/api/office/ranking`, { method: 'POST' })).status, 405);
  } finally {
    server.close();
  }
});
