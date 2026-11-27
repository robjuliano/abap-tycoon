import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MIN_DAYS, Ranking, rateLimiter, validateEntry, type Entry } from '../../scripts/ranking.mjs';
import { CAREER, MAX_PLAYABLE } from '../data/career';
import { autoplay } from './bot';

const id = (n: number) => n.toString(16).padStart(32, '0');
const entry = (over: Partial<Entry> = {}): Entry => ({ id: id(1), name: 'Ana', company: 'Epiko', difficulty: 'normal', level: 2, day: 20, ...over });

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
