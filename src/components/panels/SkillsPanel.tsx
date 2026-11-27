import { useState } from 'react';
import { BRANCHES, SKILL, SKILLS } from '../../data/skills';
import { TICKET_TEMPLATES } from '../../data/tickets';
import { buyCourse } from '../../engine/economy-engine';
import { challengesLeft, drawChallenge, study } from '../../engine/game-engine';
import { attributes, canLearn, coursePrice, studyNeed, studyRate } from '../../engine/progression-engine';
import { useI18n } from '../../i18n';
import { act, store, useStore } from '../../store/game-store';
import type { Attr, L, SkillDef } from '../../types';
import { Bar, Button } from '../ui';

export const ATTR: Record<Attr, [L, L]> = {
  abap: [['Conhecimento ABAP', 'ABAP knowledge'], ['Velocidade, menos bugs, certificações', 'Speed, fewer bugs, certifications']],
  functional: [['Funcional', 'Functional'], ['Análise rápida e UAT tranquilo', 'Faster analysis, smoother UAT']],
  english: [['Inglês', 'English'], ['Estudo, SAP Notes, clientes globais', 'Studying, SAP Notes, global clients']],
  productivity: [['Produtividade', 'Productivity'], ['Velocidade de trabalho', 'Work speed']],
  quality: [['Qualidade de código', 'Code quality'], ['Menos bugs, testes melhores', 'Fewer bugs, better tests']],
  communication: [['Comunicação', 'Communication'], ['Esclarecimentos e eventos', 'Clarifications and events']],
  negotiation: [['Negociação', 'Negotiation'], ['Valores maiores e eventos', 'Higher pay and events']],
  leadership: [['Liderança', 'Leadership'], ['Prazos folgados, menos estresse', 'Longer deadlines, less stress']],
};
export function Attributes() {
  const { tr } = useI18n();
  const a = attributes(useStore().game!);
  return (
    <div className="attrs">
      {(Object.keys(ATTR) as Attr[]).map((k) => (
        <div key={k} title={tr(ATTR[k][1])}><small>{tr(ATTR[k][0])} <b>{Math.round(a[k])}</b></small><Bar value={a[k]} color="#79c0ff" /></div>
      ))}
    </div>
  );
}

export function SkillsPanel() {
  const { tr, money } = useI18n();
  const g = useStore().game!;
  const [selected, setSelected] = useState(() => g.studying ?? SKILLS.find((s) => canLearn(g, s.id))?.id ?? 'syntax');
  const def = SKILL[selected]!;
  const known = g.skills.includes(selected);
  const open = canLearn(g, selected);
  const unlocks = TICKET_TEMPLATES.filter((t) => t.skills.includes(selected));
  return (
    <>
      <Attributes />
      <div className="skills-layout">
        <div className="tree">
          {(Object.keys(BRANCHES) as SkillDef['branch'][]).map((b) => (
            <div key={b} className="branch"><h3>{tr(BRANCHES[b])}</h3>
              {SKILLS.filter((s) => s.branch === b).map((s) => (
                <button type="button" key={s.id} onClick={() => setSelected(s.id)}
                  className={`node ${g.skills.includes(s.id) ? 'known' : canLearn(g, s.id) ? 'open' : 'locked'} ${selected === s.id ? 'sel' : ''} ${def.requires.includes(s.id) ? 'linked' : ''}`}>
                  <span>{g.skills.includes(s.id) ? '✓' : g.studying === s.id ? '📖' : canLearn(g, s.id) ? '○' : '🔒'} {tr(s.name)}</span>
                  {s.requires.length > 0 && <small>↳ {s.requires.map((r) => tr(SKILL[r]!.name)).join(' + ')}</small>}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="card detail">
          <b>{tr(def.name)}</b><small>{tr(BRANCHES[def.branch])} · {tr(['nível', 'tier'])} {def.tier}</small>
          <ul>{Object.entries(def.bonus).map(([k, v]) => <li key={k}>{tr(ATTR[k as Attr][0])} {v! > 0 ? '+' : ''}{v}</li>)}</ul>
          {unlocks.length > 0 && <small>{tr(['Usada em', 'Used in'])}: {unlocks.map((t) => tr(t.title)).join(', ')}</small>}
          {known ? <p className="text-green-300">{tr(['Aprendida', 'Learned'])} ✓</p> : (
            <>
              <Bar value={((g.study[selected] ?? 0) / studyNeed(selected)) * 100} color="#c492ff" />
              <small>~{((studyNeed(selected) - (g.study[selected] ?? 0)) / studyRate(g, selected)).toFixed(1)}h {tr(['de estudo', 'of study'])}</small>
              <Button kind="good" disabled={!open || g.collapsed} onClick={() => { act((s) => study(s, selected)); store.set({ panel: null }); }}>{tr(['Estudar', 'Study'])}</Button>
              <Button disabled={g.courses.includes(selected) || g.money < coursePrice(selected)} onClick={() => act((s) => buyCourse(s, selected))}>
                {g.courses.includes(selected) ? tr(['Curso adquirido ✓', 'Course owned ✓']) : `${tr(['Curso 2,2×', 'Course 2.2×'])} · ${money(coursePrice(selected))}`}
              </Button>
              {!open && <small>{tr(['Requer', 'Requires'])}: {def.requires.filter((r) => !g.skills.includes(r)).map((r) => tr(SKILL[r]!.name)).join(', ')}</small>}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function StudyPanel() {
  const { tr } = useI18n();
  const g = useStore().game!;
  const left = challengesLeft(g);
  return (
    <div className="grid gap-3">
      <article className="card"><b>📚 {tr(['Estudar uma habilidade', 'Study a skill'])}</b>
        <p>{tr(['Gasta energia e tempo; ensina habilidades que desbloqueiam chamados.', 'Costs energy and time; teaches skills that unlock tickets.'])}</p>
        {g.studying && <Button kind="good" disabled={g.collapsed} onClick={() => { act((s) => study(s, s.studying!)); store.set({ panel: null }); }}>{tr(['Continuar', 'Continue'])}: {tr(SKILL[g.studying]!.name)}</Button>}
        <Button onClick={() => store.set({ panel: 'skills' })}>{tr(['Abrir árvore de habilidades', 'Open skill tree'])}</Button>
      </article>
      <article className="card"><b>🧩 {tr(['Desafio técnico', 'Technical challenge'])}</b>
        <p>{tr(['Acertos dão XP, qualidade e 6h de foco. Errar não custa nada.', 'Correct answers grant XP, quality and 6h of focus. Mistakes cost nothing.'])}</p>
        <small>{left} {tr(['disponível(is) hoje', 'left today'])} · {g.stats.challenges} {tr(['acertos', 'solved'])}</small>
        <Button kind="good" disabled={left <= 0} onClick={() => { const id = act(drawChallenge); if (id) store.set({ challenge: id, panel: null }); }}>{tr(['Encarar desafio', 'Take a challenge'])}</Button>
      </article>
    </div>
  );
}
