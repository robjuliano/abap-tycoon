import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILL, SKILLS } from '../data/skills';
import { TICKET_TEMPLATES } from '../data/tickets';

test('habilidades: ids únicos, nomes bilíngues e pré-requisitos válidos', () => {
  assert.ok(SKILLS.length >= 60, `${SKILLS.length} habilidades`);
  assert.equal(new Set(SKILLS.map((s) => s.id)).size, SKILLS.length);
  for (const s of SKILLS) {
    assert.ok(s.name[0].trim() && s.name[1].trim(), s.id);
    for (const r of s.requires) {
      assert.ok(SKILL[r], `${s.id} → ${r}`);
      assert.notEqual(r, s.id);
    }
  }
});

test('habilidades: dá para aprender todas (sem ciclos nem dependência impossível)', () => {
  const learned = new Set<string>();
  let progress = true;
  while (progress) {
    progress = false;
    for (const s of SKILLS) if (!learned.has(s.id) && s.requires.every((r) => learned.has(r))) { learned.add(s.id); progress = true; }
  }
  assert.deepEqual(SKILLS.filter((s) => !learned.has(s.id)).map((s) => s.id), []);
});

test('habilidades: todo módulo funcional e toda habilidade técnica nova abre pelo menos um chamado', () => {
  const used = new Set(TICKET_TEMPLATES.flatMap((t) => t.skills));
  for (const id of ['qm', 'ewm', 'tm', 'ps', 'hcm', 'trm', 'brloc', 'idoc', 'forms', 'abapunit', 'parallel', 'abapgit', 'locks'])
    assert.ok(used.has(id), `${id} não abre nenhum chamado`);
});
