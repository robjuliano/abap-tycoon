import { useEffect, useState, type ReactNode } from 'react';
import { LuAward, LuBed, LuBriefcase, LuCode, LuGraduationCap, LuNetwork, LuSettings, LuShoppingCart, LuTicket, LuUsers, LuWallet } from 'react-icons/lu';
import { EMOTES, goTo, inTheRoom, useOffice } from '../services/office';
import { animation, drinkCoffee, isWorking, setActivity, waterPlant } from '../engine/game-engine';
import { canPromote } from '../engine/progression-engine';
import { calendar } from '../engine/time-engine';
import type { Hotspot } from '../game/scenes/office-scene';
import { useI18n } from '../i18n';
import { act, setSpeed, store, useStore, type Panel } from '../store/game-store';
import type { L } from '../types';
import { ActivityPanel } from './ActivityPanel';
import { TopBar } from './Hud';
import { OfficeCanvas } from './OfficeCanvas';
import { Celebration, ChallengeModal, EventModal, ExamModal, TutorialCard } from './Overlays';

/** "Trabalhar": sem chamado ativo leva à fila. */
export function work() {
  const g = store.get().game!;
  if (g.coopTask) act((s) => setActivity(s, 'work'));
  else if (!g.ticket) store.set({ panel: 'tickets' });
  else act((s) => setActivity(s, 'work'));
}
export function GameScreen() {
  const { tr } = useI18n();
  const { game, panel } = useStore();
  const g = game!;
  const t = g.ticket;
  const office = useOffice();
  // O botão Equipe acende quando um colega posta no mural depois da última vez que você olhou.
  const [seenFeed, setSeenFeed] = useState(() => Date.now());
  useEffect(() => { if (panel === 'office') setSeenFeed(Date.now()); }, [panel, office.feed.length]);
  // Em casa você trabalha sozinho; no escritório da equipe aparecem os colegas que também estão lá.
  const place = g.office && office.place === 'office' ? 'office' : 'home';
  const colleagues = inTheRoom(office)
    .map((m) => ({
      character: { name: m.name, company: m.company, ...m.look }, activity: m.status?.activity ?? 'idle', label: m.name,
      emote: EMOTES[office.emotes.find((e) => e.who === m.who)?.emote ?? ''] ?? null,
    }));
  const pick = (id: Hotspot) => {
    const open = (p: Panel) => store.set({ panel: p });
    ({
      computer: work, books: () => open('study'), coffee: () => act(drinkCoffee), sofa: () => open('rest'), plant: () => act(waterPlant),
      window: () => act((s) => setActivity(s, 'leisure')), clock: () => setSpeed(g.speed ? 0 : 1), door: () => act((s) => setActivity(s, 'leisure')), board: () => open('career'),
      team: () => open('office'), home: () => goTo(g, 'home'),
    })[id]();
  };
  const labels: Record<Hotspot, string> = {
    computer: tr(['Computador: trabalhar', 'Computer: work']), books: tr(['Estante: estudar', 'Bookshelf: study']), coffee: tr(['Tomar café', 'Drink coffee']),
    sofa: tr(['Sofá: descansar', 'Sofa: rest']), plant: tr(['Regar a planta (1×/dia)', 'Water the plant (daily)']), window: tr(['Olhar lá fora (lazer, pago)', 'Look outside (leisure, paid)']),
    clock: tr(['Relógio: pausar/retomar', 'Clock: pause/resume']), door: tr(['Sair para espairecer (lazer, pago)', 'Step out (leisure, paid)']), board: tr(['Quadro: carreira', 'Board: career']),
    team: tr(['Quadro da equipe', 'Team board']), home: tr(['Porta: voltar para o home office', 'Door: back to working from home']),
  };
  const actions: [string, L, ReactNode, () => void, boolean, boolean?][] = [
    ['work', ['Trabalhar', 'Work'], <LuCode />, work, g.activity === 'work'],
    ['tickets', ['Chamados', 'Tickets'], <LuTicket />, () => store.set({ panel: 'tickets' }), panel === 'tickets', !t && g.offers.length > 0],
    ['study', ['Estudar', 'Study'], <LuGraduationCap />, () => store.set({ panel: 'study' }), g.activity === 'study'],
    ['rest', ['Descansar', 'Rest'], <LuBed />, () => store.set({ panel: 'rest' }), ['rest', 'sleep', 'leisure'].includes(g.activity), g.energy < 30 || g.stress > 70],
    ['shop', ['Loja', 'Shop'], <LuShoppingCart />, () => store.set({ panel: 'shop' }), panel === 'shop'],
    ['career', ['Carreira', 'Career'], <LuBriefcase />, () => store.set({ panel: 'career' }), panel === 'career', canPromote(g)],
    ['skills', ['Habilidades', 'Skills'], <LuNetwork />, () => store.set({ panel: 'skills' }), panel === 'skills'],
    ['finance', ['Finanças', 'Finances'], <LuWallet />, () => store.set({ panel: 'finance' }), panel === 'finance'],
    ['achievements', ['Conquistas', 'Awards'], <LuAward />, () => store.set({ panel: 'achievements' }), panel === 'achievements'],
    ['office', ['Equipe', 'Team'], <LuUsers />, () => store.set({ panel: 'office' }), panel === 'office', office.feed[0] ? office.feed[0].at > seenFeed && office.feed[0].who !== office.you : false],
    ['settings', ['Configurações', 'Settings'], <LuSettings />, () => store.set({ panel: 'settings' }), panel === 'settings'],
  ];
  const c = calendar(g.time);
  const progress = isWorking(g) && t?.need ? t.done / t.need : null;
  return (
    <main className="game">
      <TopBar />
      <div className="stage">
        <div className="company">{g.character.company}<small>{g.character.name}</small></div>
        <OfficeCanvas labels={labels} onPick={pick} view={{ minuteOfDay: c.minuteOfDay, weekend: c.weekend, level: g.level, equipment: g.equipment, skills: g.skills.length, anim: animation(g), character: g.character, progress, watered: g.wateredDay === c.day, speed: g.speed, place, colleagues, conference: 'conference' in g.cooldowns }} />
        {g.office && (
          <button type="button" className="place-toggle" disabled={!office.connected} onClick={() => goTo(g, place === 'office' ? 'home' : 'office')}>
            {place === 'office'
              ? `🏠 ${tr(['Voltar para o home office', 'Back to working from home'])}`
              : `🏢 ${tr(['Ir ao escritório da equipe', 'Go to the team office'])}${inTheRoom(office).length ? ` (${inTheRoom(office).length})` : ''}`}
          </button>
        )}
        {!g.speed && <div className="paused">❚❚ {tr(['PAUSADO', 'PAUSED'])}</div>}
        <TutorialCard />
      </div>
      <ActivityPanel />
      <nav className="actions">
        {actions.map(([id, label, icon, run, on, alert]) => (
          <button type="button" key={id} className={on ? 'on' : ''} onClick={run} title={tr(label)}>{icon}<span>{tr(label)}</span>{alert && <i />}</button>
        ))}
      </nav>
      <EventModal /><ChallengeModal /><ExamModal /><Celebration />
    </main>
  );
}
