import { useState } from 'react';
import { LuBug, LuClock, LuFlaskConical, LuRocket, LuTriangleAlert } from 'react-icons/lu';
import { APPROACH, DETECTION, PHASES } from '../config/balance';
import { CLIENT, parseVariant, TEMPLATE } from '../data/tickets';
import { COOP_PHASES, COOP_PROJECT } from '../data/coop';
import { SKILL } from '../data/skills';
import { stopCoopTask } from '../engine/coop-engine';
import { phaseBlocked, phaseRatio, useOffice } from '../services/office';
import { animation, setActivity } from '../engine/game-engine';
import { studyNeed, studyRate } from '../engine/progression-engine';
import { abandonTicket, clarify, incidentRisk, payout, setApproach, startTest, transport, uatApproved, workSpeed } from '../engine/ticket-engine';
import { useI18n } from '../i18n';
import { act, store, useStore } from '../store/game-store';
import type { AnimName, Approach, L, Ticket, TicketStage } from '../types';
import { Bar, Button } from './ui';

export const COMPLEXITY: Record<Ticket['complexity'], [L, string]> = {
  easy: [['Fácil', 'Easy'], '#7ee787'], medium: [['Média', 'Medium'], '#ffd166'], hard: [['Difícil', 'Hard'], '#ff9f5a'],
  advanced: [['Avançada', 'Advanced'], '#ff6b8b'], epic: [['Épica', 'Epic'], '#c492ff'],
};
export const STAGE_NAME: Record<TicketStage, L> = {
  OPEN: ['Aberto', 'Open'], ANALYSIS: ['Análise', 'Analysis'], DEVELOPMENT: ['Desenvolvimento', 'Development'], UNIT_TEST: ['Teste unitário', 'Unit test'],
  DEV_COMPLETE: ['DEV concluído', 'Dev complete'], QAS: ['Testes em QAS', 'Testing in QAS'], UAT: ['Homologação (UAT)', 'User acceptance'],
  PRD: ['Estabilização em PRD', 'PRD stabilization'], COMPLETED: ['Concluído', 'Completed'],
};
const ACTIVITY: Record<AnimName, L> = {
  type: ['Programando', 'Coding'], work: ['Analisando e testando', 'Analyzing and testing'], study: ['Estudando', 'Studying'], coffee: ['Tomando café', 'Drinking coffee'],
  rest: ['Descansando', 'Resting'], sleep: ['Dormindo', 'Sleeping'], celebrate: ['Comemorando', 'Celebrating'], tired: ['Exausto', 'Exhausted'],
  walk: ['Espairecendo', 'Unwinding'], incident: ['Apagando incêndio', 'Firefighting'], idle: ['Ocioso', 'Idle'],
};
/** Chamado dividido em "título · variação". */
export function ticketName(t: Ticket, i: 0 | 1) {
  const tpl = TEMPLATE[t.templateId]!;
  const v = parseVariant(t.variant[i], tpl.module);
  const sector = CLIENT[t.client]?.sector[i] ?? '';
  return { ...v, title: tpl.title[i], description: tpl.description[i].replace('{x}', v.subject), sector };
}

function Pipeline({ stage }: { stage: TicketStage }) {
  const at = stage === 'ANALYSIS' ? 0 : ['DEVELOPMENT', 'UNIT_TEST', 'DEV_COMPLETE'].includes(stage) ? 1 : stage === 'QAS' || stage === 'UAT' ? 2 : 3;
  return (
    <ol className="pipeline" aria-label="SANDBOX → DEV → QAS → PRD">
      {['SANDBOX', 'DEV', 'QAS', 'PRD'].map((env, i) => <li key={env} className={i < at ? 'past' : i === at ? 'now' : ''}><i />{env}</li>)}
      <span className="truck" style={{ left: `${12.5 + at * 25}%` }}>📦</span>
    </ol>
  );
}

export function ActivityPanel() {
  const { tr, money, lang } = useI18n();
  const g = useStore().game!;
  const [leaving, setLeaving] = useState<string | null>(null);
  const t = g.ticket;
  const i = lang === 'pt' ? 0 : 1;
  const busy = g.busyUntil > g.time;
  const status = (
    <div className="status">
      <span className="dot" /> <b>{tr(ACTIVITY[animation(g)])}</b>
      {busy && <small>{tr(['Imprevisto: mais', 'Interrupted for'])} {((g.busyUntil - g.time) / 60).toFixed(1)}h</small>}
      {g.collapsed && <small>{tr(['Descanso obrigatório', 'Mandatory rest'])}</small>}
    </div>
  );
  const study = g.studying && (
    <div className="card">
      <small>{tr(['Estudando', 'Studying'])}</small><b>{tr(SKILL[g.studying]!.name)}</b>
      <Bar value={((g.study[g.studying] ?? 0) / studyNeed(g.studying)) * 100} color="#c492ff" />
      <small>{Math.max(0, (studyNeed(g.studying) - (g.study[g.studying] ?? 0)) / studyRate(g, g.studying)).toFixed(1)}h {tr(['restantes', 'left'])}</small>
      {g.activity !== 'study' && <Button kind="ghost" disabled={g.collapsed} onClick={() => act((s) => setActivity(s, 'study'))}>{tr(['Retomar estudo', 'Resume study'])}</Button>}
    </div>
  );
  const coop = g.coopTask && <CoopCard />;
  if (!t) {
    return (
      <aside className="side">
        {status}
        {coop}
        <div className="card">
          <b>{tr(['Nenhum chamado ativo', 'No active ticket'])}</b>
          <p>{g.offers.length ? tr([`${g.offers.length} chamado(s) esperando sua decisão.`, `${g.offers.length} ticket(s) awaiting your call.`]) : tr(['Novos chamados chegam às 8h.', 'New tickets arrive at 8 AM.'])}</p>
          <Button onClick={() => store.set({ panel: 'tickets' })}>{tr(['Ver chamados', 'View tickets'])}</Button>
        </div>
        {study}
        <Log />
      </aside>
    );
  }
  const name = ticketName(t, i);
  const left = (t.deadline - g.time) / 1440;
  const working = ['ANALYSIS', 'DEVELOPMENT'].includes(t.stage) || (t.stage === 'UNIT_TEST' && !!t.testLevel);
  const remaining = Math.max(0, t.need - t.done) / (working ? workSpeed(g, t) : 1);
  const progress = t.need ? (t.done / t.need) * 100 : t.stage === 'DEV_COMPLETE' ? 100 : 0;
  const risk = Math.round(incidentRisk(g, t) * 100);
  const approaches: [Approach, L][] = [['rush', ['Correria', 'Rush']], ['balanced', ['Equilibrado', 'Balanced']], ['careful', ['Caprichado', 'Careful']]];
  return (
    <aside className="side">
      {status}
      {coop}
      <div className="card">
        <small style={{ color: COMPLEXITY[t.complexity][1] }}>{tr(COMPLEXITY[t.complexity][0])}{name.module && ` · ${name.module}`}{t.freelance ? ' · Freelance' : ''}</small>
        <b>{name.title}</b>
        <small>{t.client} · {name.twist} · {money(payout(t))}</small>
        <Pipeline stage={t.stage} />
        <div className="row"><span>{tr(STAGE_NAME[t.stage])}{t.reworks > 0 && ` · ${tr(['retrabalho', 'rework'])} ${t.reworks}`}</span><b>{Math.round(Math.min(100, progress))}%</b></div>
        <Bar value={progress} color="#7ee787" label={tr(['Progresso', 'Progress'])} />
        <div className="row"><span><LuClock /> {tr(['Tempo restante da fase', 'Time left in phase'])}</span><b>{t.need ? `~${remaining.toFixed(1)}h` : '—'}</b></div>
        <div className={`row ${left < 1 ? 'text-red-400' : ''}`}><span><LuTriangleAlert /> {tr(['Prazo', 'Deadline'])}</span><b>{left >= 0 ? `${left.toFixed(1)} ${tr(['dias', 'days'])}` : tr(['ATRASADO', 'OVERDUE'])}</b></div>
        <div className="row"><span><LuBug /> {tr(['Risco de incidente', 'Incident risk'])}</span><b style={{ color: risk > 50 ? '#ff6b6b' : risk > 20 ? '#ffd166' : '#7ee787' }}>{risk}%</b></div>

        {(t.stage === 'ANALYSIS' || t.stage === 'DEVELOPMENT') && (
          <>
            <small>{tr(['Abordagem', 'Approach'])}</small>
            <div className="grid grid-cols-3 gap-1">
              {approaches.map(([id, label]) => <Button key={id} kind={t.approach === id ? 'primary' : 'ghost'} onClick={() => act((s) => setApproach(s, id))}
                title={`${tr(['Velocidade', 'Speed'])} ×${APPROACH[id].speed} · bugs ×${APPROACH[id].bugs}`}>{tr(label)}</Button>)}
            </div>
            {t.stage === 'ANALYSIS' && <Button kind="ghost" disabled={t.clarified} onClick={() => act(clarify)} title={tr(['Gasta tempo, reduz bugs e surpresas no UAT.', 'Costs time; fewer bugs and UAT surprises.'])}>
              {t.clarified ? tr(['Requisitos esclarecidos ✓', 'Requirements clarified ✓']) : `${tr(['Esclarecer requisitos', 'Clarify requirements'])} (+${PHASES.clarifyHours}h)`}</Button>}
          </>
        )}
        {working && g.activity !== 'work' && <Button kind="good" disabled={g.collapsed} onClick={() => act((s) => setActivity(s, 'work'))}>{tr(['Trabalhar neste chamado', 'Work on this ticket'])}</Button>}
        {t.stage === 'UNIT_TEST' && !t.testLevel && (
          <div className="decision">
            <b><LuFlaskConical /> {tr(['Como vai testar?', 'How will you test?'])}</b>
            <Button kind="good" onClick={() => act((s) => startTest(s, 'thorough'))}>{tr(['Teste completo', 'Thorough test'])} · ~{Math.round(DETECTION.thorough * 100)}%</Button>
            <Button onClick={() => act((s) => startTest(s, 'quick'))}>{tr(['Teste rápido', 'Quick test'])} · ~{Math.round(DETECTION.quick * 100)}%</Button>
            <Button kind="danger" onClick={() => act((s) => startTest(s, 'skip'))}>{tr(['Sem teste (arriscado)', 'Skip testing (risky)'])}</Button>
          </div>
        )}
        {t.stage === 'DEV_COMPLETE' && (
          <div className="decision">
            <b><LuRocket /> {tr(['Transportar request', 'Transport request'])}</b>
            <Button kind="good" onClick={() => act((s) => transport(s, 'QAS'))}>DEV → QAS</Button>
            <Button kind="danger" onClick={() => act((s) => transport(s, 'PRD'))} title={tr(['Pula QAS e UAT: rápido, com alto risco.', 'Skips QAS and UAT: fast and very risky.'])}>{tr(['Emergência: direto p/ PRD', 'Emergency: straight to PRD'])}</Button>
          </div>
        )}
        {uatApproved(t) && <div className="decision"><b>UAT ✓</b><Button kind="good" onClick={() => act((s) => transport(s, 'PRD'))}>QAS → PRD</Button></div>}
        <details><summary>{tr(['Requisitos e aceite', 'Requirements & acceptance'])}</summary>
          <p>{name.description}</p><ul>{TEMPLATE[t.templateId]!.criteria.map((c) => <li key={c[0]}>✔ {tr(c)}</li>)}</ul>
        </details>
        {t.stage !== 'PRD' && (leaving === t.uid
          ? <Button kind="danger" onClick={() => act(abandonTicket)}>{tr(['Confirmar desistência (perde reputação)', 'Confirm (lose reputation)'])}</Button>
          : <button type="button" className="link" onClick={() => setLeaving(t.uid)}>{tr(['Desistir do chamado', 'Abandon ticket'])}</button>)}
      </div>
      {study}
      <Log />
    </aside>
  );
}
function Log() {
  const { tr } = useI18n();
  const { log } = useStore().game!;
  return <div className="log">{log.slice(0, 6).map((l) => <p key={l.id} className={l.tone}><small>D{l.day}</small> {tr(l.text)}</p>)}</div>;
}

/** Projeto em equipe em que a pessoa está trabalhando agora. */
function CoopCard() {
  const { tr } = useI18n();
  const g = useStore().game!;
  const office = useOffice();
  const task = g.coopTask!;
  const p = office.projects.find((x) => x.id === task.project);
  const def = p && COOP_PROJECT[p.template];
  return (
    <div className="card">
      <small>🤝 {tr(['Projeto em equipe', 'Team project'])} · {tr(COOP_PHASES[task.phase]!)}</small>
      <b>{tr(def?.title ?? ['Projeto em equipe', 'Team project'])}</b>
      {p && <Bar value={phaseRatio(p, task.phase) * 100} color="#4cc9f0" />}
      <small>{tr(['Horas ainda não enviadas', 'Hours not sent yet'])}: {g.coopPending.toFixed(1)}h</small>
      {p && phaseBlocked(p, task.phase) && <small className="warn">⏸ {tr(['Fase travada: a anterior precisa avançar. Suas horas aqui não contam.', 'Phase blocked: the previous one must move ahead. Your hours here do not count.'])}</small>}
      {!office.connected && <small className="warn">{tr(['Sem conexão com o escritório: as horas esperam para ser enviadas.', 'No connection to the office: hours wait to be sent.'])}</small>}
      <div className="flex gap-2">
        {g.activity !== 'work' && <Button kind="good" disabled={g.collapsed} onClick={() => act((s) => setActivity(s, 'work'))}>{tr(['Voltar ao projeto', 'Back to the project'])}</Button>}
        <Button kind="ghost" onClick={() => act(stopCoopTask)}>{tr(g.ticket ? ['Voltar ao chamado', 'Back to the ticket'] : ['Parar', 'Stop'])}</Button>
        <Button kind="ghost" onClick={() => store.set({ panel: 'office' })}>{tr(['Ver projeto', 'View project'])}</Button>
      </div>
    </div>
  );
}
