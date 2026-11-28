import { useState } from 'react';
import { COOP } from '../../config/balance';
import { COOP_PHASES, COOP_PROJECT, COOP_PROJECTS, COOP_SIZES } from '../../data/coop';
import { coopReward, startCoopTask } from '../../engine/coop-engine';
import { useI18n } from '../../i18n';
import { contributors, hoursOf, phaseBlocked, phaseDone, phaseRatio, proposeProject, useOffice, type Member, type Project } from '../../services/office';
import { act, store, useStore } from '../../store/game-store';
import type { L } from '../../types';
import { Bar, Button } from '../ui';

const STATUS: Record<Project['status'], L> = { open: ['em andamento', 'in progress'], done: ['concluído ✅', 'done ✅'], failed: ['prazo estourado ❌', 'deadline missed ❌'] };

function timeLeft(deadline: number, tr: (l: L) => string) {
  const h = Math.max(0, (deadline - Date.now()) / 3_600_000);
  return h >= 1 ? `${Math.floor(h)} h ${Math.floor((h % 1) * 60)} min` : `${Math.ceil(h * 60)} min ${tr(['(corra!)', '(hurry!)'])}`;
}

function ProjectCard({ p, members, you }: { p: Project; members: Member[]; you: string }) {
  const { tr, money } = useI18n();
  const g = useStore().game!;
  const def = COOP_PROJECT[p.template];
  const name = (who: string) => members.find((m) => m.who === who)?.name ?? '?';
  const mine = hoursOf(p, you);
  const team = Math.max(1, contributors(p));
  const estimate = coopReward(mine, team, true);
  return (
    <article className="card coop">
      <div className="row"><b>🤝 {tr(def?.title ?? ['Projeto em equipe', 'Team project'])}</b><small>{tr(COOP_SIZES[p.size])} · {tr(STATUS[p.status])}</small></div>
      {def && <small>{tr(def.description)}</small>}
      {p.status === 'open' && <small>⏳ {tr(['Prazo', 'Deadline'])}: {timeLeft(p.deadline, tr)}</small>}
      {p.phases.map((ph, i) => {
        const working = g.coopTask?.project === p.id && g.coopTask.phase === i && g.activity === 'work';
        const who = Object.entries(ph.done).filter(([, h]) => h > 0).map(([w, h]) => `${name(w)} ${h.toFixed(1)}h`).join(' · ');
        return (
          <div key={i} className="coop-phase">
            <div className="row">
              <span>{i + 1}. {tr(COOP_PHASES[i]!)} <small>{phaseDone(p, i).toFixed(1)} / {ph.need}h</small></span>
              {p.status === 'open' && phaseRatio(p, i) < 1 && (working
                ? <small className="on">💻 {tr(['você está aqui', 'you are here'])}</small>
                : <Button kind="ghost" disabled={g.collapsed} onClick={() => { act((s) => startCoopTask(s, p.id, i)); store.set({ panel: null }); }}>{tr(['Trabalhar aqui', 'Work here'])}</Button>)}
            </div>
            <Bar value={phaseRatio(p, i) * 100} color={phaseRatio(p, i) >= 1 ? '#7ee787' : '#4cc9f0'} />
            {who && <small>{who}</small>}
            {p.status === 'open' && phaseBlocked(p, i) && <small className="warn">⏸ {tr(['Esperando a fase anterior avançar.', 'Waiting for the previous phase to move ahead.'])}</small>}
          </div>
        );
      })}
      <small>{tr(['Suas horas', 'Your hours'])}: {mine.toFixed(1)}h{p.status !== 'failed' && mine > 0 && ` · ${tr(p.status === 'done' ? ['recebido', 'received'] : ['se concluir', 'if finished'])}: ${money(estimate.money)} + ${estimate.xp} XP`}</small>
    </article>
  );
}

/** Quadro de projetos em equipe do escritório: propor, escolher fase e acompanhar. */
export function CoopProjects() {
  const { tr } = useI18n();
  const g = useStore().game!;
  const office = useOffice();
  const options = COOP_PROJECTS.filter((p) => p.minLevel <= g.level);
  const [choice, setChoice] = useState(options[0]?.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const open = office.projects.filter((p) => p.status === 'open');
  const def = COOP_PROJECT[choice];
  const propose = async () => {
    setError(null);
    const r = await proposeProject(g, choice, def!.size);
    if (typeof r === 'string') setError(r);
  };
  return (
    <div className="grid gap-3">
      <p className="note">{tr([
        `Projetos grandes, feitos a várias mãos. Cada um trabalha no próprio jogo, na fase que escolher; as horas somam no servidor. As fases andam em fila: uma não passa à frente da anterior. Prazo de 48 horas reais. Pagamento por hora trabalhada (R$ ${COOP.moneyPerHour}/h) com bônus de ${COOP.teamBonus * 100}% por colega que também trabalhou.`,
        `Big projects, built together. Each person works in their own game, on the phase they choose; hours add up on the server. Phases run in order: none can get ahead of the previous one. 48 real hours to finish. Paid per hour worked (R$ ${COOP.moneyPerHour}/h) with a ${COOP.teamBonus * 100}% bonus per colleague who also worked.`,
      ])}</p>
      {office.projects.map((p) => <ProjectCard key={p.id} p={p} members={office.members} you={office.you ?? ''} />)}
      {open.length < 2 && options.length > 0 && (
        <article className="card"><b>➕ {tr(['Propor projeto', 'Propose a project'])}</b>
          <select className="select" value={choice} onChange={(e) => setChoice(e.target.value)} aria-label={tr(['Projeto', 'Project'])}>
            {options.filter((p) => !open.some((o) => o.template === p.id)).map((p) => <option key={p.id} value={p.id}>{tr(p.title)} · {tr(COOP_SIZES[p.size])}</option>)}
          </select>
          {def && <small>{tr(def.description)}</small>}
          <Button kind="good" disabled={!office.connected || !def || open.some((o) => o.template === choice)} onClick={() => void propose()}>{tr(['Abrir projeto (48 h)', 'Start project (48 h)'])}</Button>
          {error && <small className="warn">{tr(error.includes('demais') ? ['Já há dois projetos em andamento.', 'There are already two projects running.'] : ['Não deu certo agora. Tente de novo.', 'That did not work. Try again.'])}</small>}
        </article>
      )}
    </div>
  );
}
