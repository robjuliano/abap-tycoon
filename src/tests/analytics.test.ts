import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Analytics, KEEP_DAYS, dayOf, minuteLimiter, textReport, validateEvent } from '../../scripts/analytics.mjs';

const file = () => join(mkdtempSync(join(tmpdir(), 'abap-analytics-')), 'analytics.json');
const NOON = new Date('2026-11-28T15:00:00Z');

test('estatísticas: só aceita eventos conhecidos e bem formados', () => {
  assert.deepEqual(validateEvent({ kind: 'open', mobile: true, lang: 'en', extra: 'x' }), { kind: 'open', mobile: true, en: true });
  assert.deepEqual(validateEvent({ kind: 'new', difficulty: 'hard', tutorial: 1 }), { kind: 'new', difficulty: 'hard', tutorial: false });
  assert.deepEqual(validateEvent({ kind: 'level', level: 3 }), { kind: 'level', level: 3 });
  assert.deepEqual(validateEvent({ kind: 'play', name: 'Ana' }), { kind: 'play' });
  for (const bad of [null, 'open', {}, { kind: 'hack' }, { kind: 'new', difficulty: 'god' }, { kind: 'level', level: 0 }, { kind: 'level', level: 2.5 }, { kind: 'level', level: 99 }])
    assert.equal(typeof validateEvent(bad), 'string', JSON.stringify(bad));
});

test('estatísticas: o dia segue o fuso de Brasília', () => {
  assert.equal(dayOf(new Date('2026-11-29T02:00:00Z')), '2026-11-28');
  assert.equal(dayOf(new Date('2026-11-29T03:30:00Z')), '2026-11-29');
});

test('estatísticas: conta visitas, únicos, carreiras, promoções e minutos', async () => {
  const a = new Analytics(file());
  await a.record({ kind: 'open', mobile: false, en: false }, '1.1.1.1', 'Firefox', NOON);
  await a.record({ kind: 'open', mobile: true, en: true }, '1.1.1.1', 'Firefox', NOON);
  await a.record({ kind: 'open', mobile: false, en: false }, '2.2.2.2', 'Chrome', NOON);
  await a.record({ kind: 'new', difficulty: 'normal', tutorial: true }, '1.1.1.1', 'Firefox', NOON);
  await a.record({ kind: 'level', level: 1 }, '1.1.1.1', 'Firefox', NOON);
  await a.record({ kind: 'play' }, '1.1.1.1', 'Firefox', NOON);
  await a.record({ kind: 'play' }, '1.1.1.1', 'Firefox', NOON);
  const d = (await a.summary(1, NOON)).rows[0]!;
  assert.equal(d.day, '2026-11-28');
  assert.equal(d.visits, 3);
  assert.equal(d.visitors, 2);
  assert.equal(d.mobile, 1);
  assert.equal(d.en, 1);
  assert.deepEqual(d.newGames, { relaxed: 0, normal: 1, hard: 0 });
  assert.equal(d.tutorial, 1);
  assert.deepEqual(d.levels, { 1: 1 });
  assert.equal(d.players, 1);
  assert.equal(d.playMinutes, 10);
  assert.match(textReport(await a.summary(1, NOON)), /2026-11-28 +3 +2 +1 +10/);
});

test('estatísticas: o arquivo não guarda IP, navegador nem identificador', async () => {
  const f = file();
  const a = new Analytics(f);
  await a.record({ kind: 'open', mobile: false, en: false }, '203.0.113.9', 'MeuNavegador/1.0', NOON);
  await a.record({ kind: 'play' }, '203.0.113.9', 'MeuNavegador/1.0', NOON);
  await a.flush();
  const raw = readFileSync(f, 'utf8');
  assert.doesNotMatch(raw, /203\.0\.113|MeuNavegador/);
  assert.doesNotMatch(raw, /[a-f0-9]{16}/);
  const again = new Analytics(f);
  assert.equal((await again.summary(1, NOON)).rows[0]!.visits, 1);
});

test('estatísticas: descarta dias antigos', async () => {
  const a = new Analytics(file());
  const old = new Date(NOON.getTime() - (KEEP_DAYS + 5) * 86400000);
  await a.record({ kind: 'open', mobile: false, en: false }, 'x', 'y', old);
  await a.record({ kind: 'open', mobile: false, en: false }, 'x', 'y', NOON);
  assert.deepEqual(Object.keys(a.data!.days), ['2026-11-28']);
});

test('estatísticas: limite de eventos por minuto', () => {
  const allow = minuteLimiter(2);
  assert.ok(allow('ip', 0));
  assert.ok(allow('ip', 1000));
  assert.equal(allow('ip', 2000), false);
  assert.ok(allow('outro', 2000));
  assert.ok(allow('ip', 61000));
});

test('estatísticas: conta cliques em Apoie o jogo, inclusive em dias gravados antes do campo existir', async () => {
  assert.deepEqual(validateEvent({ kind: 'support' }), { kind: 'support' });
  const a = new Analytics(file());
  await a.load();
  a.data!.days['2026-11-27'] = { visits: 4 } as never;
  await a.record({ kind: 'support' }, 'x', 'y', NOON);
  await a.record({ kind: 'support' }, 'x', 'y', NOON);
  const s = await a.summary(2, NOON);
  assert.equal(s.rows[0]!.support, 2);
  assert.equal(s.rows[1]!.support, 0);
  assert.equal(s.totals.support, 2);
  assert.match(textReport(s), /2 cliques em Apoie o jogo/);
});
