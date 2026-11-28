import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MIN_DAYS, Ranking, rateLimiter, validateEntry, type Entry } from '../../scripts/ranking.mjs';
import { CAREER, MAX_PLAYABLE } from '../data/career';
import { autoplay } from './bot';

const id = (n: number) => n.toString(16).padStart(32, '0');
const entry = (over: Partial<Entry> = {}): Entry => {
  const e = { id: id(1), name: 'Ana', company: 'Epiko', difficulty: 'normal' as const, level: 2, day: 20, ...over };
  return { ...e, played: over.played ?? e.day };
};

test('ranking: os dias mínimos do servidor batem com a carreira', () => {
  assert.equal(MIN_DAYS.length, MAX_PLAYABLE + 1);
  for (let level = 1; level <= MAX_PLAYABLE; level++) assert.equal(MIN_DAYS[level], CAREER[level]!.req!.days, `cargo ${level}`);
});

test('ranking: validação recusa marcas impossíveis e limpa os textos', () => {
  assert.deepEqual(validateEntry(entry({ name: '  <b>Ana</b>\u0000  ' })), entry({ name: 'bAna/b' }));
  assert.equal(typeof validateEntry(entry({ id: 'curto' })), 'string');
  assert.equal(typeof validateEntry(entry({ name: '   ' })), 'string');
  assert.equal(typeof validateEntry(entry({ level: 0 })), 'string');        // estagiário não entra
  assert.equal(typeof validateEntry(entry({ level: 7 })), 'string');        // além do jogável
  assert.equal(typeof validateEntry(entry({ level: 1, day: 7 })), 'string'); // Júnior I exige 8 dias
  assert.equal(typeof validateEntry(entry({ level: 1.5 })), 'string');
  assert.equal(typeof validateEntry(entry({ difficulty: 'facil' as never })), 'string');
  assert.equal(typeof validateEntry(null), 'string');
});

test('ranking: uma marca real do jogo é aceita', () => {
  const { state } = autoplay(1);
  const sent = validateEntry({ id: state.runId, name: state.character.name, company: state.character.company, difficulty: state.difficulty, level: state.level, day: state.levelDay });
  assert.equal(typeof sent, 'object');
});

test('ranking: ordena por cargo, depois menos dias; uma entrada por carreira', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rank-'));
  try {
    const file = join(dir, 'ranking.json');
    const r = new Ranking(file);
    assert.equal(await r.submit(entry({ id: id(1), level: 2, day: 30 })), 1);
    assert.equal(await r.submit(entry({ id: id(2), level: 2, day: 25 })), 1);  // mesmo cargo, mais rápido
    assert.equal(await r.submit(entry({ id: id(3), level: 3, day: 40 })), 1);  // cargo acima vence
    assert.equal(await r.submit(entry({ id: id(1), level: 4, day: 50, name: 'Ana P.' })), 1); // atualiza, não duplica
    assert.equal(await r.submit(entry({ id: id(1), level: 3, day: 20 })), 1);  // não piora a própria marca
    const v = await r.view(id(2));
    assert.equal(v.total, 3);
    assert.deepEqual(v.top.map((e) => [e.name, e.level, e.day]), [['Ana', 4, 50], ['Ana', 3, 40], ['Ana', 2, 25]]);
    assert.equal(v.me?.position, 3);
    assert.ok(v.top.every((e) => !('id' in e)), 'o id (chave secreta) não pode vazar');
    assert.equal((await new Ranking(file).view()).total, 3, 'persiste em disco');
    assert.ok(!readFileSync(file, 'utf8').includes('.tmp'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('ranking: limite de envios por IP', () => {
  const allow = rateLimiter(3);
  assert.equal(allow('a', 0), true);
  assert.equal(allow('a', 1000), false);
  assert.equal(allow('b', 1000), true);
  assert.equal(allow('a', 3000), true);
});

test('ranking: dias de carreira continuam contando sem mudar a ordem', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'abap-rank-played-'));
  try {
    const r = new Ranking(join(dir, 'ranking.json'));
    // Valida: sem `played` (jogo antigo) vale o dia; menor que o dia é recusado.
    const { played: _ignored, ...old } = entry();
    assert.equal((validateEntry(old) as Entry).played, 20);
    assert.equal(typeof validateEntry(entry({ played: 19 })), 'string');
    assert.equal(typeof validateEntry(entry({ played: 20.5 })), 'string');

    await r.submit(entry({ id: id(1), level: 6, day: 42, played: 42 }));
    await r.submit(entry({ id: id(2), level: 6, day: 50, played: 50 }));
    // A carreira 1 segue jogando: a marca (dia 42) fica, os dias de carreira sobem.
    await r.submit(entry({ id: id(1), level: 6, day: 42, played: 120 }));
    let v = await r.view(id(1));
    assert.deepEqual(v.top.map((e) => [e.day, e.played]), [[42, 120], [50, 50]]);
    assert.equal(v.me!.position, 1);
    // Nunca diminui (envio atrasado ou de outra aba).
    await r.submit(entry({ id: id(1), level: 6, day: 42, played: 90 }));
    v = await r.view(id(1));
    assert.equal(v.me!.played, 120);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('ranking: arquivo antigo sem dias de carreira é migrado ao carregar', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'abap-rank-migr-'));
  try {
    const file = join(dir, 'ranking.json');
    const { writeFileSync } = await import('node:fs');
    writeFileSync(file, JSON.stringify([{ id: id(5), name: 'Bia', company: '', difficulty: 'hard', level: 3, day: 25, at: '2026-11-27T10:00:00.000Z' }]));
    const r = new Ranking(file);
    assert.equal((await r.view()).top[0]!.played, 25);
    await r.submit(entry({ id: id(5), level: 3, day: 25, played: 31, difficulty: 'hard', name: 'Bia', company: '' }));
    const saved = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(saved[0].played, 31);
    assert.equal(saved[0].day, 25);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
