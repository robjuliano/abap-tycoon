import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGE, CHALLENGE_LIST } from '../data/challenges';
import { CERTIFICATIONS } from '../data/certifications';
import { SKILL } from '../data/skills';
import { challengePool, challengeTier, createGame, drawChallenge, drawExam, examPool } from '../engine/game-engine';
import { hero } from './bot';

const game = (level = 0) => { const s = createGame(hero, 'normal', 77, false); s.level = level; return s; };

test('desafios: banco grande, ids únicos, textos bilíngues e tags válidas', () => {
  assert.ok(CHALLENGE_LIST.length >= 120, String(CHALLENGE_LIST.length));
  assert.equal(new Set(CHALLENGE_LIST.map((c) => c.id)).size, CHALLENGE_LIST.length);
  for (const c of CHALLENGE_LIST) {
    for (const l of [c.topic, c.question, c.explain, ...c.options]) assert.ok(l[0].trim() && l[1].trim(), c.id);
    assert.ok([1, 2, 3].includes(c.tier), c.id);
    for (const t of c.tags) assert.ok(SKILL[t], `${c.id}: tag ${t}`);
    if (c.kind === 'choice') {
      assert.ok(c.options.length >= 3 && c.options.length <= 4, c.id);
      assert.ok(c.answer >= 0 && c.answer < c.options.length, c.id);
    } else assert.ok(c.options.length >= 3 && c.options.length <= 5, c.id);
    // Alternativas repetidas deixariam a pergunta ambígua.
    assert.equal(new Set(c.options.map((o) => o[0])).size, c.options.length, `${c.id}: alternativas repetidas`);
    assert.equal(new Set(c.options.map((o) => o[1])).size, c.options.length, `${c.id}: alternativas repetidas (en)`);
  }
});

test('desafios: a resposta certa não se entrega pelo tamanho', () => {
  const choice = CHALLENGE_LIST.filter((c) => c.kind === 'choice');
  const ratio = (c: (typeof choice)[0], lang: 0 | 1) => {
    const len = c.options.map((o) => o[lang].length);
    return len[c.answer]! / Math.max(...len.filter((_, i) => i !== c.answer));
  };
  for (const lang of [0, 1] as const) {
    for (const c of choice) assert.ok(ratio(c, lang) <= 1.8, `${c.id}: certa ${ratio(c, lang).toFixed(1)}× maior que as outras`);
    const longest = choice.filter((c) => ratio(c, lang) > 1).length;
    assert.ok(longest / choice.length < 0.6, `a certa é a mais longa em ${longest}/${choice.length}`);
  }
});

test('desafios: cada nível tem perguntas de sobra', () => {
  for (const tier of [1, 2, 3] as const) assert.ok(CHALLENGE_LIST.filter((c) => c.tier === tier).length >= 30, `nível ${tier}`);
});

test('desafios: o cargo limita a dificuldade', () => {
  assert.equal(challengeTier(0), 1);
  assert.equal(challengeTier(3), 2);
  assert.equal(challengeTier(6), 3);
  assert.ok(challengePool(game(0)).every((c) => c.tier === 1));
  assert.ok(challengePool(game(6)).length === CHALLENGE_LIST.length);
});

test('desafios: sorteio não repete até esgotar e prefere o que já foi estudado', () => {
  const s = game(1);
  const size = challengePool(s).length;
  const seen = new Set<string>();
  let known = 0;
  for (let i = 0; i < size; i++) {
    s.challengeDay = -1; // libera os desafios do dia
    const id = drawChallenge(s)!;
    assert.ok(!seen.has(id), `repetiu ${id}`);
    seen.add(id);
    assert.equal(CHALLENGE[id]!.tier, 1);
    if (CHALLENGE[id]!.tags.some((t) => s.skills.includes(t))) known++;
  }
  assert.equal(seen.size, size);
  s.challengeDay = -1;
  assert.ok(drawChallenge(s), 'recomeça depois de esgotar');
  assert.ok(s.seenChallenges.length === 1);
  assert.ok(known > 0);
});

test('provas: cada certificação tem questões suficientes e o sorteio segue a semente', () => {
  for (const c of CERTIFICATIONS) assert.ok(examPool(c.id).length >= 20, `${c.id}: ${examPool(c.id).length}`);
  const a = drawExam(game(), 'cloud1', 10);
  const b = drawExam(game(), 'cloud1', 10);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, 10);
  for (const id of a) assert.equal(CHALLENGE[id]!.kind, 'choice');
});
