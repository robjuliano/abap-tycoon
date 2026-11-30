import { LuBriefcase, LuDollarSign, LuFrown, LuPause, LuStar, LuZap } from 'react-icons/lu';
import { CAREER } from '../data/career';
import { canPromote } from '../engine/progression-engine';
import { calendar, clockLabel, WEEKDAYS } from '../engine/time-engine';
import { useI18n } from '../i18n';
import { setSpeed, store, useStore } from '../store/game-store';
import type { Speed } from '../types';
import { Bar } from './ui';

export function TopBar() {
  const { tr, money } = useI18n();
  const g = useStore().game!;
  const c = calendar(g.time);
  const next = CAREER[g.level + 1];
  const xpGoal = next?.req?.xp ?? 0;
  const repTarget = next?.playable ? next.req?.reputation ?? 0 : 0;
  return (
    <header className="hud">
      <div className="chip" title={tr(['Dinheiro em conta', 'Money'])}><LuDollarSign color="#7ee787" /><b className={g.money < 0 ? 'text-red-400' : ''}>{money(g.money)}</b></div>
      <button type="button" className="chip chip-btn" onClick={() => store.set({ panel: 'career' })} title={tr(['Abrir carreira', 'Open career'])}>
        <LuBriefcase color="#ffd166" />
        <span className="min-w-36">
          <b>{tr(CAREER[g.level]!.title)}</b>
          <small>Lv {g.level + 1} · {Math.round(g.xp)}{xpGoal ? `/${xpGoal}` : ''} XP {canPromote(g) && <em>▲ {tr(['promoção!', 'promotion!'])}</em>}</small>
          {xpGoal > 0 && <Bar value={(g.xp / xpGoal) * 100} color="#ffd166" label="XP" />}
        </span>
      </button>
      <div className="chip" title={c.holiday ? tr(c.holiday.name) : c.overtime ? tr(['Fora do expediente: cansa mais', 'Off hours: more tiring']) : tr(['Horário comercial', 'Business hours'])}>
        <span><b>{tr(WEEKDAYS[c.weekday]!)} {clockLabel(g.time)}</b><small>{tr(['Dia', 'Day'])} {c.day} · {c.holiday ? tr(['feriado', 'holiday']) : c.overtime ? tr(['extra', 'off hours']) : tr(['expediente', 'working'])}</small></span>
      </div>
      <Meter icon={<LuZap color="#ffe066" />} label={tr(['Energia', 'Energy'])} value={g.energy} color={g.energy < 30 ? '#ff6b6b' : '#ffe066'} hint={tr(['Abaixo de 50 reduz velocidade; baixa gera bugs.', 'Below 50 slows you down; low energy causes bugs.'])} />
      <Meter icon={<LuFrown color="#ff8fa3" />} label={tr(['Estresse', 'Stress'])} value={g.stress} color={g.stress > 70 ? '#ff4d6d' : '#ff8fa3'} hint={tr(['Alto atrai problemas; acima de 60 reduz velocidade.', 'High stress attracts trouble; above 60 slows you.'])} />
      <Meter icon={<LuStar color="#79c0ff" />} label={tr(['Reputação', 'Reputation'])} value={g.reputation} color="#79c0ff" bar={repTarget ? (g.reputation / repTarget) * 100 : 100}
        hint={repTarget
          ? tr([`Sem limite. Desbloqueia chamados melhores e promoções; a próxima promoção pede ${repTarget}.`, `No cap. Unlocks better tickets and promotions; the next promotion needs ${repTarget}.`])
          : tr(['Sem limite. Desbloqueia chamados melhores e promoções.', 'No cap. Unlocks better tickets and promotions.'])} />
      <div className="speeds" role="group" aria-label={tr(['Velocidade', 'Speed'])}>
        {([0, 1, 2, 4, 8] as Speed[]).map((s) => (
          <button type="button" key={s} className={g.speed === s ? 'on' : ''} onClick={() => setSpeed(s)} aria-pressed={g.speed === s} title={s ? `${s}x` : tr(['Pausar (espaço)', 'Pause (space)'])}>
            {s ? `${s}x` : <LuPause />}
          </button>
        ))}
      </div>
    </header>
  );
}
function Meter({ icon, label, value, color, hint, bar }: { icon: React.ReactNode; label: string; value: number; color: string; hint: string; bar?: number }) {
  return (
    <div className="chip meter" title={hint}>{icon}<span><small>{label} <b>{Math.round(value)}</b></small><Bar value={bar ?? value} color={color} label={label} /></span></div>
  );
}
