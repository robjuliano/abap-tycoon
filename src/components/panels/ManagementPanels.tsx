import { useState } from 'react';
import { COFFEE, EXAM, INDEPENDENT, LEISURE_COST_PER_HOUR } from '../../config/balance';
import { ACHIEVEMENTS } from '../../data/achievements';
import { CAREER, MAX_PLAYABLE } from '../../data/career';
import { CERTIFICATIONS, TRACKS } from '../../data/certifications';
import { EQUIPMENT } from '../../data/equipment';
import { BOOSTS, CONSUMABLES, SUBSCRIPTIONS } from '../../data/services';
import { buyEquipment, consumableBlock, examPassMark, independent, independentCosts, slowMonth, monthlyExpenses, salary, subscribe, subscriptionCost, unsubscribe, useConsumable } from '../../engine/economy-engine';
import { drawExam, drinkCoffee, setActivity } from '../../engine/game-engine';
import { averageRating, certificationBlock, examPrice, promote, promotionRequirements } from '../../engine/progression-engine';
import { calendar } from '../../engine/time-engine';
import { useI18n } from '../../i18n';
import { act, store, useStore } from '../../store/game-store';
import type { ActivityKind, L } from '../../types';
import { ticketName } from '../ActivityPanel';
import { Bar, Button } from '../ui';
import { SupportButton } from '../SupportButton';

export function RestPanel() {
  const { tr, money } = useI18n();
  const g = useStore().game!;
  const go = (a: ActivityKind) => { act((s) => setActivity(s, a)); store.set({ panel: null }); };
  const options: [ActivityKind, string, L, L][] = [
    ['rest', '🛋️', ['Descansar', 'Rest'], ['Recupera energia e alivia um pouco o estresse.', 'Restores energy and eases some stress.']],
    ['sleep', '😴', ['Dormir', 'Sleep'], ['Melhor recuperação; o tempo passa 4× mais rápido.', 'Best recovery; time runs 4× faster.']],
    ['leisure', '🎮', ['Lazer', 'Leisure'], [`Derruba o estresse. Custa ${money(LEISURE_COST_PER_HOUR)}/h.`, `Crushes stress. Costs ${money(LEISURE_COST_PER_HOUR)}/h.`]],
  ];
  return (
    <div className="grid gap-3">
      {options.map(([a, icon, name, desc]) => <article key={a} className="card"><b>{icon} {tr(name)}</b><p>{tr(desc)}</p><Button kind="good" disabled={g.collapsed} onClick={() => go(a)}>{tr(name)}</Button></article>)}
      <article className="card"><b>☕ {tr(['Café', 'Coffee'])}</b>
        <p>{tr([`Energia e produtividade temporárias. Mais de ${COFFEE.safePerDay} por dia faz mal.`, `Temporary energy and productivity. More than ${COFFEE.safePerDay} a day backfires.`])}</p>
        <small>{tr(['Hoje', 'Today'])}: {g.coffeeToday} · {g.equipment.includes('coffee') ? tr(['cafeteira própria', 'own machine']) : money(COFFEE.price)}</small>
        <Button onClick={() => { act(drinkCoffee); store.set({ panel: null }); }}>{tr(['Tomar café', 'Drink coffee'])}</Button>
      </article>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={g.overnight} onChange={(e) => act((s) => { s.overnight = e.target.checked; if (s.overnight && s.activity === 'sleep') s.activity = s.resume === 'sleep' ? 'idle' : s.resume; })} />
        {tr(['Virar a noite (sem sono automático às 23h; hora extra cansa e estressa mais)', 'All-nighters (no automatic sleep at 11 PM; overtime hurts more)'])}
      </label>
    </div>
  );
}

export function ShopPanel() {
  const { tr, money } = useI18n();
  const g = useStore().game!;
  const icons: Record<string, string> = { ssd: '💾', monitor: '🖥️', ram: '🧠', fiber: '📶', coffee: '☕', chair: '🪑', desk: '🗄️', ac: '❄️', laptop: '💻', workstation: '🚀', plants: '🪴', keyboard: '⌨️', headphones: '🎧', cat: '🐈', camkit: '🎥', nobreak: '🔋', fridge: '🧃', standing: '🧍', suit: '👔', car: '🚗', apartment: '🏙️' };
  type Tab = 'gear' | 'now' | 'monthly' | 'life';
  const [tab, setTab] = useState<Tab>('gear');
  const tabs: [Tab, L][] = [['gear', ['🖥️ Equipamentos', '🖥️ Equipment']], ['now', ['🍕 Consumíveis', '🍕 Consumables']], ['monthly', ['📅 Assinaturas', '📅 Subscriptions']], ['life', ['✨ Estilo de vida', '✨ Lifestyle']]];
  // Estilo de vida: patrimônio (terno, carro, apartamento), a conferência e o perfil premium.
  const LIFE = new Set(['conference', 'proprofile']);
  const role = (level: number) => tr(CAREER[level]!.title);
  const gearCard = (e: (typeof EQUIPMENT)[number]) => {
    const owned = g.equipment.includes(e.id);
    const locked = g.level < (e.minLevel ?? 0);
    return (
      <article key={e.id} className={`card ${owned ? 'owned' : ''}`}>
        <b>{icons[e.id]} {tr(e.name)}</b><p>{tr(e.benefit)}</p>
        <small>{locked ? `🔒 ${tr(['A partir de', 'From'])} ${role(e.minLevel!)}` : e.upkeep ? `${tr(['Custo mensal', 'Monthly cost'])} ${money(e.upkeep)}` : tr(['Sem custo mensal', 'No monthly cost'])}</small>
        <Button kind="good" disabled={owned || locked || g.money < e.price} onClick={() => act((s) => buyEquipment(s, e.id))}>{owned ? tr(e.lifestyle ? ['Seu ✓', 'Yours ✓'] : ['Instalado ✓', 'Installed ✓']) : money(e.price)}</Button>
      </article>
    );
  };
  const active = Object.entries(g.boosts).filter(([, until]) => until > g.time);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map(([id, name]) => <Button key={id} kind={tab === id ? 'primary' : 'ghost'} onClick={() => setTab(id)}>{tr(name)}</Button>)}
        <span className="note ml-auto">{tr(['Saldo', 'Balance'])}: <b>{money(g.money)}</b>{g.subscriptions.length > 0 && <> · {tr(['Assinaturas', 'Subscriptions'])}: <b>{money(subscriptionCost(g))}</b>/{tr(['mês', 'mo'])}</>}</span>
      </div>
      {active.length > 0 && <p className="note">{active.map(([id, until]) => `✨ ${tr(BOOSTS[id]!.name)} (${Math.ceil((until - g.time) / 60)}h)`).join(' · ')}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tab === 'gear' && EQUIPMENT.filter((e) => !e.lifestyle).map(gearCard)}
        {tab === 'life' && EQUIPMENT.filter((e) => e.lifestyle).map(gearCard)}
        {(tab === 'now' || tab === 'life') && CONSUMABLES.filter((c) => LIFE.has(c.id) === (tab === 'life')).map((c) => {
          const block = consumableBlock(g, c.id);
          return (
            <article key={c.id} className="card">
              <b>{c.icon} {tr(c.name)}</b><p>{tr(c.benefit)}</p>
              <small>{block ? tr(block) : tr(['Disponível', 'Available'])}</small>
              <Button kind="good" disabled={!!block} onClick={() => act((s) => useConsumable(s, c.id))}>{money(c.price)}</Button>
            </article>
          );
        })}
        {(tab === 'monthly' || tab === 'life') && SUBSCRIPTIONS.filter((x) => LIFE.has(x.id) === (tab === 'life')).map((sub) => {
          const on = g.subscriptions.includes(sub.id);
          return (
            <article key={sub.id} className={`card ${on ? 'owned' : ''}`}>
              <b>{sub.icon} {tr(sub.name)}</b><p>{tr(sub.benefit)}</p>
              <small>{money(sub.price)}/{tr(['mês', 'month'])} · {tr(['cobrado ao assinar e no dia de pagamento', 'charged on signup and on payday'])}</small>
              {on
                ? <Button kind="ghost" onClick={() => act((s) => unsubscribe(s, sub.id))}>{tr(['Cancelar assinatura', 'Cancel subscription'])}</Button>
                : <Button kind="good" disabled={g.money < sub.price} onClick={() => act((s) => subscribe(s, sub.id))}>{tr(['Assinar', 'Subscribe'])} · {money(sub.price)}</Button>}
            </article>
          );
        })}
      </div>
    </>
  );
}

export function CareerPanel() {
  const { tr, money, lang } = useI18n();
  const g = useStore().game!;
  const reqs = promotionRequirements(g);
  const startExam = (id: string) => {
    const ids = act((s) => drawExam(s, id)) ?? [];
    store.set({ exam: `${id}:${ids.join(',')}`, panel: null });
  };
  return (
    <>
      <ol className="ladder">{CAREER.map((c, i) => <li key={c.title[1]} className={i === g.level ? 'now' : i < g.level ? 'past' : c.playable ? '' : 'future'}>{tr(c.title)}{!c.playable && <small> · {tr(['em breve', 'coming soon'])}</small>}</li>)}</ol>
      <div className="mb-3 flex justify-end"><Button kind="ghost" onClick={() => store.set({ panel: 'ranking' })}>🏆 {tr(['Ver ranking geral', 'View global ranking'])}</Button></div>
      <div className="grid gap-3 md:grid-cols-2">
        <article className="card">
          {g.level >= MAX_PLAYABLE ? <><b>🏆 {tr(['Objetivo alcançado', 'Goal reached'])}</b><p>{tr([`Você é ${CAREER[g.level]!.title[0]}. Fundador de consultoria e CEO chegam em futuras expansões.`, `You are ${CAREER[g.level]!.title[1]}. Consultancy founder and CEO arrive in future expansions.`])}</p><p>{tr(['Curtiu chegar até aqui? Apoie o jogo para ajudar a criar os próximos cargos.', 'Enjoyed getting here? Support the game to help build the next roles.'])}</p><SupportButton /></> : (
            <>
              <b>{tr(['Próxima promoção', 'Next promotion'])}: {tr(CAREER[g.level + 1]!.title)}</b>
              {reqs.map((r) => <div key={r.label[0]}><div className="row"><span>{r.ok ? '✅' : '⬜'} {tr(r.label)}</span><b>{Math.floor(r.have * 10) / 10} / {r.need}</b></div><Bar value={(r.have / r.need) * 100} color={r.ok ? '#7ee787' : '#ffd166'} /></div>)}
              {g.level + 1 === INDEPENDENT.level && <p className="note">{tr(['Próximo passo: sair da empresa e abrir a sua. Sem salário, você vive dos contratos que fechar, paga imposto e escolhe os clientes.', 'Next step: leave the company and start your own. No salary: you live off the contracts you close, pay taxes and choose your clients.'])}</p>}
              <Button kind="good" disabled={reqs.some((r) => !r.ok)} onClick={() => { act(promote); store.set({ panel: null }); }}>{g.level + 1 === INDEPENDENT.level ? tr(['Pedir demissão e abrir a empresa', 'Resign and start your company']) : tr(['Pedir promoção', 'Request promotion'])}</Button>
              <small>{tr(['Salário atual', 'Current salary'])}: {money(salary(g))}</small>
            </>
          )}
        </article>
        <article className="card"><b>🎓 {tr(['Certificações', 'Certifications'])}</b>
          <p>{tr([
            `Prova de ${EXAM.questions} perguntas; passa com ${examPassMark(EXAM.questions)}. Reprovou? Nova tentativa em ${EXAM.retryDays} dias, pela metade do preço. Cada certificação valoriza o freelance e libera chamados exclusivos.`,
            `${EXAM.questions}-question exam; pass with ${examPassMark(EXAM.questions)}. Failed? Retake in ${EXAM.retryDays} days at half price. Each certification boosts freelance pay and unlocks exclusive tickets.`,
          ])}</p>
          {TRACKS.map((track) => (
            <div key={track.id} className="track">
              <small className="track-name">{track.icon} {tr(track.name)}</small>
              {CERTIFICATIONS.filter((c) => c.track === track.id).map((c) => {
                const done = g.certifications.includes(c.id);
                const block = certificationBlock(g, c.id);
                const price = examPrice(g, c.id);
                return (
                  <div key={c.id} className="row">
                    <span>{tr(c.name)}<small>{done ? tr(['Conquistada', 'Earned']) : block ? tr(block) : `+${c.xp} XP`}</small></span>
                    <Button disabled={!!block} onClick={() => startExam(c.id)}>{done ? '✓' : `${tr(['Prova', 'Exam'])} ${money(price)}`}</Button>
                  </div>
                );
              })}
            </div>
          ))}
        </article>
      </div>
      <h3>{tr(['Histórico', 'History'])} · {g.stats.completed} {tr(['entregas', 'deliveries'])} · ★ {averageRating(g).toFixed(2)}</h3>
      {g.history.slice(0, 12).map((t) => <div key={t.uid} className="row"><span>{ticketName(t, lang === 'pt' ? 0 : 1).title} <small>{t.client}</small></span><b>★ {t.rating}</b></div>)}
    </>
  );
}

export function FinancePanel() {
  const { tr, money } = useI18n();
  const g = useStore().game!;
  const cards: [L, string][] = [
    [['Saldo', 'Balance'], money(g.money)],
    independent(g) ? [['Faturado no mês', 'Billed this month'], money(g.monthBilled)] : [['Salário mensal', 'Monthly salary'], money(salary(g))],
    [['Despesas mensais', 'Monthly expenses'], money(monthlyExpenses(g))], [['Próximo pagamento', 'Next payday'], `${calendar(g.time).daysToPay} ${tr(['dia(s)', 'day(s)'])}`],
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-4">{cards.map(([label, v]) => <article key={label[0]} className="card"><small>{tr(label)}</small><b>{v}</b></article>)}</div>
      <p className="note">{independent(g)
        ? tr([`Consultor independente: sem salário. Cada contrato entra inteiro; no dia de pagamento saem ${INDEPENDENT.tax * 100}% de impostos sobre o faturado (agora ${money(independentCosts(g).tax)}), ${money(INDEPENDENT.fixedCosts)} de custos da empresa e as despesas.${slowMonth(g) ? ' Este é um mês fraco.' : ''}`,
          `Independent consultant: no salary. Each contract comes in whole; on payday, ${INDEPENDENT.tax * 100}% tax on billing (now ${money(independentCosts(g).tax)}), ${money(INDEPENDENT.fixedCosts)} in company costs and your expenses go out.${slowMonth(g) ? ' This is a slow month.' : ''}`])
        : tr(['Empregado: salário + bônus por entrega (40% do valor) e bônus mensal com média ★4. Freelances pagam o valor integral. Dívidas abaixo de −R$ 1.500 são renegociadas, com perda de reputação.', 'Employed: salary + delivery bonus (40% of value) and a monthly bonus at ★4 average. Freelance pays in full. Debt below −R$ 1,500 is renegotiated at a reputation cost.'])}</p>
      <div className="row"><span>{tr(['Total recebido', 'Total earned'])}</span><b>{money(g.stats.earned)}</b></div>
      <div className="row"><span>{tr(['Total gasto', 'Total spent'])}</span><b>{money(g.stats.spent)}</b></div>
      <h3>{tr(['Extrato', 'Statement'])}</h3>
      {g.ledger.slice(0, 30).map((e, i) => <div key={i} className="row"><span><small>D{e.day}</small> {tr(e.label)}</span><b className={e.amount < 0 ? 'text-red-300' : 'text-green-300'}>{money(e.amount)}</b></div>)}
      {!g.ledger.length && <p className="note">{tr(['Sem movimentações ainda.', 'No transactions yet.'])}</p>}
    </>
  );
}

export function AchievementsPanel() {
  const { tr } = useI18n();
  const g = useStore().game!;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {ACHIEVEMENTS.map((a) => {
        const got = g.achievements.includes(a.id);
        return <article key={a.id} className={`card ${got ? 'owned' : 'opacity-60'}`}><b>{got ? '🏅' : '🔒'} {tr(a.name)}</b><p>{tr(a.desc)}</p></article>;
      })}
    </div>
  );
}
