import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MAX_MEMBERS, Offices, validateFeed, validateMember, validCode, whoOf, type OfficeView } from '../../scripts/office.mjs';

const file = () => join(mkdtempSync(join(tmpdir(), 'office-')), 'offices.json');
const run = (n: number) => n.toString(16).padStart(32, '0');
const member = (name: string, level = 3) => ({ name, company: 'Firma', look: { skin: 1, hair: 2, hairStyle: 0, shirt: 3 }, level });
/** Resposta falsa de SSE: guarda o que foi escrito. */
const sink = () => { const out: string[] = []; return { out, write: (s: string) => out.push(s), end: () => out.push('<end>'), events: () => out.filter((s) => s.startsWith('event:')) }; };
const view = (v: OfficeView | string) => { assert.equal(typeof v, 'object', String(v)); return v as OfficeView; };

test('escritório: validação de membro, código e mural', () => {
  assert.equal(typeof validateMember(member('Ana')), 'object');
  assert.equal(validateMember({ ...member('Ana'), name: ' <> ' }), 'nome inválido');
  assert.equal(validateMember({ ...member('Ana'), look: { skin: 'x' } }), 'aparência inválida');
  assert.equal(validateMember({ ...member('Ana'), level: 99 }), 'cargo inválido');
  assert.equal((validateMember({ ...member('  Ana\u0000 <x>  ') }) as { name: string }).name, 'Ana x');
  assert.ok(validCode('ABC234') && !validCode('abc234') && !validCode('ABC10O') && !validCode('ABCDE'));
  assert.deepEqual(validateFeed({ kind: 'promoted', ref: 7 }), { kind: 'promoted', ref: 7 });
  assert.deepEqual(validateFeed({ kind: 'delivered', ref: 'cloudmig' }), { kind: 'delivered', ref: 'cloudmig' });
  assert.equal(typeof validateFeed({ kind: 'delivered', ref: 'texto livre!' }), 'string');
  assert.equal(typeof validateFeed({ kind: 'joined', ref: 'x' }), 'string');
  assert.equal(typeof validateFeed({ kind: 'hack', ref: 'x' }), 'string');
});

test('escritório: criar, entrar até 4, mural e o runId nunca aparece', async () => {
  const f = file();
  const o = new Offices(f);
  const a = view(await o.create(run(1), member('Ana')));
  assert.ok(validCode(a.code));
  assert.equal(a.you, whoOf(run(1)));
  for (let i = 2; i <= MAX_MEMBERS; i++) view(await o.join(run(i), a.code, member(`P${i}`)));
  assert.equal(await o.join(run(9), a.code, member('Zé')), 'escritório cheio');
  assert.equal(await o.join(run(9), 'ZZZZZZ', member('Zé')), 'escritório não encontrado');
  // Entrar de novo no mesmo escritório não duplica.
  assert.equal(view(await o.join(run(2), a.code, member('P2'))).members.length, MAX_MEMBERS);
  await o.feed(run(2), a.code, { kind: 'delivered', ref: 'report' });
  const saved = readFileSync(f, 'utf8');
  for (let i = 1; i <= MAX_MEMBERS; i++) assert.ok(!saved.includes(run(i)), 'runId vazou no arquivo');
  const again = view(await new Offices(f).hello(run(3), a.code, member('P3')));
  assert.ok(!JSON.stringify(again).includes(run(3)));
  assert.equal(again.feed[0]!.kind, 'delivered');
  assert.equal(again.feed[0]!.name, 'P2');
});

test('escritório: um escritório por carreira; sair apaga o escritório vazio', async () => {
  const o = new Offices(file());
  const a = view(await o.create(run(1), member('Ana')));
  const b = view(await o.create(run(2), member('Bia')));
  view(await o.join(run(1), b.code, member('Ana')));
  assert.equal(o.data!.offices[a.code], undefined, 'o escritório antigo, vazio, some');
  assert.equal(view(await o.hello(run(1), b.code, member('Ana'))).members.length, 2);
  await o.leave(run(1), b.code);
  assert.equal(await o.hello(run(1), b.code, member('Ana')), 'você não está neste escritório');
  assert.equal(o.data!.offices[b.code]!.feed[0]!.kind, 'left');
  await o.leave(run(2), b.code);
  assert.deepEqual(o.data!.offices, {});
});

test('escritório: fluxo só abre com a chave certa e repassa presença, mural e emotes', async () => {
  const o = new Offices(file());
  const a = view(await o.create(run(1), member('Ana')));
  const b = view(await o.join(run(2), a.code, member('Bia')));
  assert.equal(o.whoByKey(a.code, a.key), a.you);
  assert.equal(o.whoByKey(a.code, 'x'.repeat(32)), null);
  assert.equal(o.whoByKey(a.code, b.key), b.you);
  assert.equal(new Offices(file(), Buffer.from('outro')).key(a.code, a.you) === a.key, false, 'chave depende do segredo do servidor');
  const sa = sink(); const sb = sink();
  o.connect(a.code, a.you, sa); o.connect(a.code, b.you, sb);
  await o.status(run(2), a.code, 'work', 4);
  await o.emote(run(2), a.code, 'party');
  await o.feed(run(1), a.code, { kind: 'promoted', ref: 4 });
  assert.equal(await o.emote(run(2), a.code, 'xss'), 'emote inválido');
  assert.equal(await o.status(run(2), a.code, 'hack', 1), 'atividade inválida');
  const ev = sa.events().join('\n');
  assert.match(ev, /event: presence[\s\S]*"activity":"work"/);
  assert.match(ev, /event: emote[\s\S]*"party"/);
  assert.match(ev, /event: feed[\s\S]*"promoted"/);
  assert.equal(view(await o.hello(run(1), a.code, member('Ana'))).members.find((m) => m.who === b.you)!.status!.activity, 'work');
  // Lugar: sem `place` (cliente antigo) é home office; 'office' = escritório da equipe; lixo vira home.
  assert.equal(view(await o.hello(run(1), a.code, member('Ana'))).members.find((m) => m.who === b.you)!.status!.place, 'home');
  await o.status(run(2), a.code, 'work', 4, 'office');
  assert.match(sa.events().at(-1)!, /"place":"office"/);
  assert.equal(view(await o.hello(run(1), a.code, member('Ana'))).members.find((m) => m.who === b.you)!.status!.place, 'office');
  await o.status(run(2), a.code, 'work', 4, '<script>');
  assert.match(sa.events().at(-1)!, /"place":"home"/);
  // Desconectar avisa os outros; uma conexão nova do mesmo membro fecha a antiga.
  const sb2 = sink();
  o.connect(a.code, b.you, sb2);
  assert.ok(sb.out.includes('<end>'));
  o.disconnect(a.code, b.you, sb); // fechamento atrasado da antiga não derruba a nova
  assert.ok(o.live.get(a.code)!.has(b.you));
  o.disconnect(a.code, b.you, sb2);
  assert.match(sa.events().at(-1)!, /"online":false/);
  o.ping();
  assert.equal(sa.out.at(-1), ': ping\n\n');
});

test('escritório: save v6 ganha o campo do escritório; código inválido é descartado', async () => {
  const { createGame, SAVE_VERSION } = await import('../engine/game-engine');
  const { parseSave, serialize } = await import('../services/save');
  const { hero } = await import('./bot');
  const s = createGame(hero, 'normal', 3, false);
  const v6 = JSON.parse(serialize(s));
  v6.version = 6; v6.state.version = 6; delete v6.state.office;
  const m = parseSave(JSON.stringify(v6));
  assert.equal(m.version, SAVE_VERSION);
  assert.equal(m.office, null);
  s.office = 'ABC234';
  assert.equal(parseSave(serialize(s)).office, 'ABC234');
  const odd = JSON.parse(serialize(s)); odd.state.office = '<script>';
  assert.equal(parseSave(JSON.stringify(odd)).office, null);
});

test('escritório: o jogo avisa o mural de entregas, promoções, certificações e conquistas', async () => {
  const { createGame } = await import('../engine/game-engine');
  const { officeAfterChange, officeStore } = await import('../services/office');
  const { hero } = await import('./bot');
  const sent: Record<string, unknown>[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_url: string, init: { body: string }) => { sent.push(JSON.parse(init.body)); return new Response('{"ok":true}'); }) as typeof fetch;
  try {
    const before = createGame(hero, 'normal', 3, false);
    before.office = 'ABC234';
    officeStore.set({ connected: true });
    const after = structuredClone(before);
    after.stats.completed += 1;
    after.history = [{ templateId: 'report' } as never];
    after.level = 1;
    after.certifications = ['dev1'];
    after.achievements = ['hello'];
    officeAfterChange(before, after);
    await new Promise((r) => setTimeout(r, 3800)); // a fila manda um aviso por segundo
    const feed = sent.filter((b) => b.action === 'feed').map((b) => `${b.kind}:${b.ref}`);
    assert.deepEqual(feed, ['delivered:report', 'promoted:1', 'certified:dev1', 'achievement:hello']);
    // Sem escritório, nada sai.
    sent.length = 0;
    officeAfterChange({ ...before, office: null }, { ...after, office: null });
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(sent.length, 0);
  } finally {
    globalThis.fetch = realFetch;
    officeStore.set({ connected: false });
  }
});
