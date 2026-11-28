import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUSINESS_MODULES, CLIENTS, QUOTES, ROLES, SUBJECTS_BY_MODULE, TEMPLATE, TICKET_TEMPLATES, TWISTS, parseVariant,
} from '../data/tickets';
import { SKILL } from '../data/skills';
import { createGame } from '../engine/game-engine';
import { createTicket, refreshOffers, RECENT_TICKETS } from '../engine/ticket-engine';
import type { L } from '../types';
import { hero } from './bot';

const filled = (l: L, what: string) => {
  assert.ok(l[0].trim() && l[1].trim(), `${what}: os dois idiomas preenchidos`);
  assert.doesNotMatch(l[0] + l[1], /\|/, `${what}: "|" é o separador da variação`);
};
const known = new Set([...BUSINESS_MODULES, 'BC']);

test('chamados: pelo menos 50 modelos, ids únicos, textos bilíngues e referências válidas', () => {
  assert.ok(TICKET_TEMPLATES.length >= 50, `${TICKET_TEMPLATES.length} modelos`);
  assert.equal(new Set(TICKET_TEMPLATES.map((t) => t.id)).size, TICKET_TEMPLATES.length);
  for (const t of TICKET_TEMPLATES) {
    filled(t.title, t.id);
    filled(t.description, t.id);
    for (const c of t.criteria) filled(c, t.id);
    for (const s of t.skills) assert.ok(SKILL[s], `${t.id}: habilidade ${s}`);
    if (t.module !== '*') for (const m of t.module.split(',')) assert.ok(known.has(m), `${t.id}: módulo ${m}`);
    // {x} nos dois idiomas ou em nenhum.
    assert.equal(t.description[0].includes('{x}'), t.description[1].includes('{x}'), t.id);
  }
  for (const c of ['easy', 'medium', 'hard', 'advanced', 'epic'] as const)
    assert.ok(TICKET_TEMPLATES.filter((t) => t.complexity === c).length >= (c === 'epic' ? 3 : 5), `poucos chamados ${c}`);
});

test('chamados: listas de variação bilíngues e sem repetição', () => {
  for (const m of BUSINESS_MODULES) {
    assert.ok(SUBJECTS_BY_MODULE[m]!.length >= 6, m);
    SUBJECTS_BY_MODULE[m]!.forEach((x) => filled(x, m));
  }
  assert.ok(CLIENTS.length >= 30);
  assert.equal(new Set(CLIENTS.map((c) => c.name)).size, CLIENTS.length);
  for (const c of CLIENTS) filled(c.sector, c.name);
  assert.ok(TWISTS.length >= 10);
  for (const t of TWISTS) { filled(t.name, 'variação'); for (const q of t.quotes ?? []) filled(q, t.name[0]); }
  QUOTES.forEach((q) => filled(q, 'fala'));
  ROLES.forEach((r) => filled(r, 'cargo'));
});

test('chamados: a variação traz módulo coerente, assunto do módulo, quem pediu e fala', () => {
  const s = createGame(hero, 'normal', 7, false);
  for (let i = 0; i < 300; i++) {
    const tpl = TICKET_TEMPLATES[i % TICKET_TEMPLATES.length]!;
    const t = createTicket(s, tpl);
    const pt = parseVariant(t.variant[0], tpl.module);
    const en = parseVariant(t.variant[1], tpl.module);
    const allowed = tpl.module === '*' ? BUSINESS_MODULES : tpl.module.split(',');
    assert.ok(allowed.includes(pt.module), `${tpl.id}: ${pt.module}`);
    assert.equal(pt.module, en.module);
    if (pt.module !== 'BC') assert.ok((tpl.subjects ?? SUBJECTS_BY_MODULE[pt.module]!).some((x) => x[0] === pt.subject && x[1] === en.subject), `${tpl.id}: ${pt.subject}`);
    assert.ok(pt.requester && en.requester && pt.quote && en.quote, tpl.id);
    assert.doesNotMatch(pt.requester + en.requester, /\{m\}|\bBC\b/);
  }
});

test('chamados: saves antigos (variação com 2 partes) continuam legíveis', () => {
  assert.deepEqual(parseVariant('Urgente|notas fiscais', 'FI'), { twist: 'Urgente', subject: 'notas fiscais', module: 'FI', requester: '', quote: '' });
  assert.equal(parseVariant('Padrão|estoque', '*').module, '');
  assert.equal(parseVariant('Padrão|estoque', 'MM,SD').module, '');
  // Todo modelo que existia antes continua existindo (chamados salvos apontam para eles).
  for (const id of ['report', 'alv', 'ztable', 'ztcode', 'sm30', 'field', 'syntaxerr', 'dump', 'badi', 'userexit', 'rfc', 'usebapi', 'auth', 'note',
    'slow', 'class', 'smartform', 'interface', 'cdsview', 'odatasvc', 'wffix', 'atc', 'rapapp', 'remediation', 's4', 'hello']) assert.ok(TEMPLATE[id], id);
});

test('chamados: ofertas evitam repetir o que acabou de ser entregue', () => {
  const s = createGame(hero, 'normal', 11, false);
  s.reputation = 100;
  s.skills = Object.keys(SKILL);
  s.stats.completed = 10;
  const recent = TICKET_TEMPLATES.slice(0, RECENT_TICKETS);
  s.history = recent.map((tpl) => createTicket(s, tpl));
  for (let i = 0; i < 30; i++) {
    s.offers = [];
    refreshOffers(s);
    assert.ok(s.offers.length >= 4);
    for (const o of s.offers) if (!o.freelance) assert.ok(!recent.some((t) => t.id === o.templateId), o.templateId);
  }
});

test('chamados: no começo do jogo há bem mais opções fáceis do que antes', () => {
  const s = createGame(hero, 'normal', 3, false);
  s.stats.completed = 1;
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) { s.offers = []; refreshOffers(s); s.offers.forEach((o) => seen.add(o.templateId)); }
  assert.ok(seen.size >= 6, `só ${seen.size} modelos diferentes no início`);
});
