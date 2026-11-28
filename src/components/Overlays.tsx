import { useState } from 'react';
import { LuCircleCheck, LuCircleX, LuGraduationCap, LuSiren } from 'react-icons/lu';
import { CHALLENGE } from '../data/challenges';
import { ACHIEVEMENTS } from '../data/achievements';
import { CAREER } from '../data/career';
import { CERT } from '../data/certifications';
import { EVENT } from '../data/events';
import { SKILL } from '../data/skills';
import { takeExam } from '../engine/economy-engine';
import { resolveEvent, successChance } from '../engine/event-engine';
import { answerChallenge, skipTutorial } from '../engine/game-engine';
import { averageRating } from '../engine/progression-engine';
import { TUTORIAL } from '../engine/tutorial';
import { useI18n } from '../i18n';
import { act, store, useStore } from '../store/game-store';
import type { Attr, Effects, L } from '../types';
import { ATTR } from './panels/SkillsPanel';
import { Button, Modal } from './ui';

function EffectList({ e }: { e: Effects }) {
  const { tr, money } = useI18n();
  const rows: [number | undefined, L, boolean][] = [
    [e.money, ['Dinheiro', 'Money'], true], [e.energy, ['Energia', 'Energy'], true], [e.stress, ['Estresse', 'Stress'], false],
    [e.rep, ['Reputação', 'Reputation'], true], [e.xp, ['XP', 'XP'], true], [e.hours, ['Horas perdidas', 'Hours lost'], false],
    [e.bugs, ['Defeitos no chamado', 'Ticket defects'], false], [e.deadline, ['Dias de prazo', 'Deadline days'], true], [e.raise, ['Aumento salarial', 'Salary raise'], true],
  ];
  return (
    <ul className="flex flex-wrap gap-2">
      {rows.filter((r) => r[0]).map(([v, label, good]) => (
        <li key={label[0]} className={`tag ${(v! > 0) === good ? 'good' : 'bad'}`}>{tr(label)} {v! > 0 ? '+' : ''}{label[0] === 'Dinheiro' || label[0] === 'Aumento salarial' ? money(v!) : v}</li>
      ))}
      {e.freelance && <li className="tag good">💼 Freelance</li>}
    </ul>
  );
}

export function EventModal() {
  const { tr } = useI18n();
  const g = useStore().game!;
  if (g.eventResult) {
    const r = g.eventResult;
    return (
      <Modal title={tr(r.title)} icon={r.success ? <LuCircleCheck color="#7ee787" /> : <LuCircleX color="#ff6b6b" />}>
        <p>{tr(r.text)}</p><EffectList e={r.effects} />
        <div className="mt-4 text-right"><Button kind="good" onClick={() => act((s) => { s.eventResult = null; })}>{tr(['Continuar', 'Continue'])}</Button></div>
      </Modal>
    );
  }
  const def = g.pendingEvent && EVENT[g.pendingEvent.id];
  if (!def) return null;
  return (
    <Modal title={tr(def.title)} icon={<LuSiren className="siren" />}>
      <p>{tr(def.text)}</p>
      <div className="grid gap-2">
        {def.choices.map((c, i) => {
          const p = successChance(g, c);
          return (
            <Button key={c.label[0]} kind="ghost" className="choice" onClick={() => act((s) => resolveEvent(s, i))}>
              <span>{tr(c.label)}</span>
              <small>{c.check
                ? `${tr(ATTR[c.check.attr as Attr][0])}${c.check.skill ? ` / ${tr(SKILL[c.check.skill]!.name)}` : ''} · ${p > 0.7 ? tr(['boas chances', 'good odds']) : p > 0.4 ? tr(['incerto', 'uncertain']) : tr(['arriscado', 'risky'])}`
                : tr(['resultado certo', 'certain outcome'])}</small>
            </Button>
          );
        })}
      </div>
    </Modal>
  );
}

function Question({ id, onAnswer, nextLabel }: { id: string; onAnswer: (ok: boolean) => void; nextLabel: string }) {
  const { tr } = useI18n();
  const c = CHALLENGE[id]!;
  const [order] = useState(() => {
    const idx = c.options.map((_, i) => i).sort(() => Math.random() - 0.5);
    if (c.kind === 'order' && idx.every((v, i) => v === i)) idx.reverse();
    return idx;
  });
  const [picked, setPicked] = useState<number[]>([]);
  const done = c.kind === 'choice' ? picked.length === 1 : picked.length === c.options.length;
  const correct = done && (c.kind === 'choice' ? picked[0] === c.answer : picked.every((v, i) => v === i));
  return (
    <>
      <small>{tr(c.topic)}{c.kind === 'order' && ` · ${tr(['clique na sequência correta', 'click in the correct order'])}`}</small>
      <p><b>{tr(c.question)}</b></p>
      {c.code && <pre>{c.code}</pre>}
      <div className="grid gap-2">
        {order.map((i, n) => {
          const pos = picked.indexOf(i);
          const mark = done ? (c.kind === 'choice' ? (i === c.answer ? 'right' : pos >= 0 ? 'wrong' : '') : pos === i ? 'right' : 'wrong') : pos >= 0 ? 'picked' : '';
          return (
            <button type="button" key={i} className={`answer ${mark}`} disabled={done || pos >= 0} onClick={() => setPicked([...picked, i])}>
              <b>{c.kind === 'choice' ? 'ABCD'[n] : pos >= 0 ? pos + 1 : '·'}</b> {tr(c.options[i]!)}
              {done && c.kind === 'order' && <em>{tr(['correto', 'correct'])}: {i + 1}</em>}
            </button>
          );
        })}
      </div>
      {c.kind === 'order' && !done && picked.length > 0 && <button type="button" className="link" onClick={() => setPicked([])}>{tr(['Recomeçar', 'Reset'])}</button>}
      {done && (
        <div className={`explain ${correct ? 'good' : 'bad'}`}>
          <b>{correct ? tr(['Correto!', 'Correct!']) : tr(['Não foi desta vez.', 'Not quite.'])}</b><p>{tr(c.explain)}</p>
          <Button kind="good" onClick={() => onAnswer(correct)}>{nextLabel}</Button>
        </div>
      )}
    </>
  );
}
export function ChallengeModal() {
  const { tr } = useI18n();
  const { challenge } = useStore();
  if (!challenge) return null;
  return (
    <Modal title={tr(['Desafio técnico', 'Technical challenge'])} icon={<LuGraduationCap />}>
      <Question key={challenge} id={challenge} nextLabel={tr(['Concluir', 'Done'])} onAnswer={(ok) => { act((s) => answerChallenge(s, challenge, ok)); store.set({ challenge: null }); }} />
    </Modal>
  );
}
export function ExamModal() {
  const { tr } = useI18n();
  const { exam } = useStore();
  const [answers, setAnswers] = useState<boolean[]>([]);
  if (!exam) return null;
  const [certId, list] = exam.split(':') as [string, string];
  const ids = list.split(',');
  const n = answers.length;
  const finish = (all: boolean[]) => { act((s) => takeExam(s, certId, all.filter(Boolean).length, ids.length)); setAnswers([]); store.set({ exam: null }); };
  return (
    <Modal title={`${tr(CERT[certId]!.name)} (${n + 1}/${ids.length})`} icon={<LuGraduationCap />}>
      <Question key={ids[n]} id={ids[n]!} nextLabel={n + 1 < ids.length ? tr(['Próxima', 'Next']) : tr(['Ver resultado', 'See result'])}
        onAnswer={(ok) => (n + 1 < ids.length ? setAnswers([...answers, ok]) : finish([...answers, ok]))} />
    </Modal>
  );
}

export function TutorialCard() {
  const { tr } = useI18n();
  const g = useStore().game!;
  const step = TUTORIAL[g.tutorial];
  if (!step) return null;
  return (
    <div className="tutorial" role="status">
      <small>Tutorial {g.tutorial + 1}/{TUTORIAL.length}</small><b>{tr(step.title)}</b><p>{tr(step.text)}</p>
      <button type="button" className="link" onClick={() => act(skipTutorial)}>{tr(['Pular tutorial', 'Skip tutorial'])}</button>
    </div>
  );
}

export function Toasts() {
  const { tr } = useI18n();
  const { toasts } = useStore();
  return <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.tone === 'achievement' && '🏅 '}{tr(t.text)}</div>)}</div>;
}

/** Festa de promoção e tela de objetivo concluído. */
export function Celebration() {
  const { tr } = useI18n();
  const g = useStore().game!;
  const [seen, setSeen] = useState(g.level);
  if (g.goalReached && !g.goalSeen) {
    return (
      <Modal title={tr(['De estagiário a Sênior II!', 'From intern to Senior II!'])}>
        <div className="party">🏆</div>
        <p>{tr([`${g.character.name}, você chegou a Sênior II. A carreira continua: Especialista ABAP e Arquiteto SAP pedem épicos, certificações de topo e domínio do ABAP moderno.`, `${g.character.name}, you reached Senior II. The career goes on: ABAP Specialist and SAP Architect call for epics, top certifications and modern ABAP mastery.`])}</p>
        <p>{Math.floor(g.time / 1440) + 1} {tr(['dias', 'days'])} · {g.stats.completed} {tr(['entregas', 'deliveries'])} · ★ {averageRating(g).toFixed(2)} · {g.achievements.length}/{ACHIEVEMENTS.length} 🏅</p>
        <Button kind="good" onClick={() => { setSeen(g.level); act((s) => { s.goalSeen = true; }); }}>{tr(['Continuar jogando', 'Keep playing'])}</Button>
      </Modal>
    );
  }
  if (g.level <= seen) return null;
  return (
    <div className="overlay celebration">
      {Array.from({ length: 70 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 14) / 10}s`, background: ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0', '#c492ff'][i % 5] }} />)}
      <section className="modal pop">
        <div className="modal-body text-center"><div className="party">🎉</div><h2>{tr(['Promoção!', 'Promoted!'])}</h2><p className="subtitle">{tr(CAREER[g.level]!.title)}</p>
          <Button kind="good" onClick={() => setSeen(g.level)}>{tr(['Bora!', 'Let’s go!'])}</Button></div>
      </section>
    </div>
  );
}
