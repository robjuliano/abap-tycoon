import { COMPANY_BONUS_SHARE, TICKETS } from '../../config/balance';
import { CERT } from '../../data/certifications';
import { SKILL } from '../../data/skills';
import { TEMPLATE, TICKET_TEMPLATES } from '../../data/tickets';
import { acceptTicket, bugProbability, isEligible, payout, refuseTicket } from '../../engine/ticket-engine';
import { useI18n } from '../../i18n';
import { act, store, useStore } from '../../store/game-store';
import { COMPLEXITY, ticketName } from '../ActivityPanel';
import { Button } from '../ui';

export function TicketsPanel() {
  const { tr, money, lang } = useI18n();
  const g = useStore().game!;
  const locked = TICKET_TEMPLATES.filter((t) => !isEligible(g, t));
  const risk = (p: number) => (p < 0.25 ? tr(['baixo', 'low']) : p < 0.5 ? tr(['médio', 'medium']) : tr(['alto', 'high']));
  return (
    <>
      {g.ticket && <p className="note">{tr(['Termine o chamado atual antes de aceitar outro.', 'Finish your current ticket before taking another.'])}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {g.offers.map((t) => {
          const n = ticketName(t, lang === 'pt' ? 0 : 1);
          const tpl = TEMPLATE[t.templateId]!;
          return (
            <article key={t.uid} className="card">
              <small style={{ color: COMPLEXITY[t.complexity][1] }}>{tr(COMPLEXITY[t.complexity][0])}{n.module && ` · ${n.module}`} · {n.twist}{t.freelance && ' · 💼 Freelance'}{tpl.cert && ` · 🎓 ${tr(CERT[tpl.cert]!.name)}`}</small>
              <b>{n.title}</b><small>{t.client}{n.sector && ` · ${n.sector}`}{t.international ? ' 🌎' : ''}</small><p>{n.description}</p>{n.requester && <p className="quote">“{n.quote}” <small>— {n.requester}</small></p>}
              <dl className="facts">
                <dt>{tr(['Prazo', 'Deadline'])}</dt><dd>{t.deadlineDays} {tr(['dias', 'days'])}</dd>
                <dt>{tr(['Esforço estimado', 'Estimated effort'])}</dt><dd>~{t.effort}h</dd>
                <dt>{t.freelance ? tr(['Pagamento', 'Payment']) : tr(['Bônus', 'Bonus'])}</dt><dd>{money(payout(t))}</dd>
                <dt>XP / {tr(['Reputação', 'Reputation'])}</dt><dd>{t.xp} / ±{t.repGain}</dd>
                <dt>{tr(['Chance de bugs', 'Bug chance'])}</dt><dd>{risk(bugProbability(g, t))}</dd>
                <dt>{tr(['Multa por dia de atraso', 'Late fee per day'])}</dt><dd>{money(t.latePenalty * (t.freelance ? 1 : COMPANY_BONUS_SHARE))}</dd>
                <dt>{tr(['Conhecimentos', 'Skills'])}</dt><dd>{tpl.skills.length ? tpl.skills.map((s) => tr(SKILL[s]!.name)).join(', ') : '—'} · ABAP {TICKETS[t.complexity].knowledge}</dd>
              </dl>
              <details><summary>{tr(['Critérios de aceite', 'Acceptance criteria'])}</summary><ul>{tpl.criteria.map((c) => <li key={c[0]}>✔ {tr(c)}</li>)}</ul></details>
              <div className="flex gap-2">
                <Button kind="good" disabled={!!g.ticket} onClick={() => { act((s) => acceptTicket(s, t.uid)); store.set({ panel: null }); }}>{tr(['Aceitar', 'Accept'])}</Button>
                <Button kind="ghost" disabled={g.tutorial >= 0 && g.stats.completed === 0} onClick={() => act((s) => refuseTicket(s, t.uid))}>{tr(['Recusar', 'Decline'])}</Button>
              </div>
            </article>
          );
        })}
        {!g.offers.length && <p className="note">{tr(['Fila vazia. Novos chamados chegam às 8h.', 'Queue empty. New tickets arrive at 8 AM.'])}</p>}
      </div>
      <h3>{tr(['Ainda bloqueados', 'Still locked'])} ({locked.length})</h3>
      <div className="flex flex-wrap gap-2">
        {locked.map((t) => {
          const miss = t.skills.filter((s) => !g.skills.includes(s)).map((s) => tr(SKILL[s]!.name));
          if (t.cert && !g.certifications.includes(t.cert)) miss.push(`🎓 ${tr(CERT[t.cert]!.name)}`);
          if (g.reputation < TICKETS[t.complexity].minRep) miss.push(`${tr(['reputação', 'reputation'])} ${TICKETS[t.complexity].minRep}`);
          return <span key={t.id} className="tag">🔒 {tr(t.title)} <small>({miss.join(', ')})</small></span>;
        })}
      </div>
    </>
  );
}
