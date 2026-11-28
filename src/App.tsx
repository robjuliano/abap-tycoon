import { useEffect } from 'react';
import { AchievementsPanel, CareerPanel, FinancePanel, RestPanel, ShopPanel } from './components/panels/ManagementPanels';
import { OfficePanel } from './components/panels/OfficePanel';
import { RankingPanel } from './components/panels/RankingPanel';
import { SkillsPanel, StudyPanel } from './components/panels/SkillsPanel';
import { CreditsPanel, HelpPanel, SettingsPanel } from './components/panels/SystemPanels';
import { TicketsPanel } from './components/panels/TicketsPanel';
import { GameScreen } from './components/GameScreen';
import { Toasts } from './components/Overlays';
import { NewGameScreen, TitleScreen } from './components/TitleScreen';
import { Modal } from './components/ui';
import { useI18n } from './i18n';
import { audio } from './services/audio';
import { frame, save, setSpeed, store, useStore, type Panel } from './store/game-store';
import type { L, Speed } from './types';

const PANELS: Record<Exclude<Panel, null>, [L, () => React.JSX.Element]> = {
  tickets: [['Chamados', 'Tickets'], TicketsPanel], study: [['Estudar', 'Study'], StudyPanel], skills: [['Habilidades', 'Skills'], SkillsPanel],
  shop: [['Loja', 'Shop'], ShopPanel], career: [['Carreira', 'Career'], CareerPanel], finance: [['Finanças', 'Finances'], FinancePanel],
  achievements: [['Conquistas', 'Achievements'], AchievementsPanel], rest: [['Descansar', 'Rest'], RestPanel],
  settings: [['Configurações', 'Settings'], SettingsPanel], help: [['Como jogar', 'How to play'], HelpPanel], credits: [['Créditos', 'Credits'], CreditsPanel],
  ranking: [['Ranking geral', 'Global ranking'], RankingPanel], office: [['Escritório compartilhado', 'Shared office'], OfficePanel],
};

export function App() {
  const { tr, lang } = useI18n();
  const { screen, panel, settings } = useStore();

  useEffect(() => {
    audio.setVolumes(settings);
    let last = performance.now();
    // Um único relógio alimenta o motor; lacunas longas são limitadas.
    const timer = setInterval(() => { const now = performance.now(); frame(Math.min(0.5, (now - last) / 1000)); last = now; }, 100);
    const unlock = () => audio.unlock();
    const persist = () => { if (store.get().settings.autosave && store.get().screen === 'game') save(); };
    const keys = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') store.set({ panel: null });
      const g = store.get().game;
      if (store.get().screen !== 'game' || !g || store.get().panel) return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) setSpeed(g.speed ? 0 : 1); }
      const speed = ({ '1': 1, '2': 2, '3': 4, '4': 8 } as Record<string, Speed>)[e.key];
      if (speed) setSpeed(speed);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('keydown', keys);
    window.addEventListener('pagehide', persist);
    document.addEventListener('visibilitychange', persist);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); window.removeEventListener('keydown', keys);
      window.removeEventListener('pagehide', persist); document.removeEventListener('visibilitychange', persist);
    };
  }, []);
  useEffect(() => { document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'; }, [lang]);

  const open = panel && (screen === 'game' || ['settings', 'help', 'credits', 'ranking'].includes(panel)) ? PANELS[panel] : null;
  const Body = open?.[1];
  return (
    <>
      {screen === 'title' && <TitleScreen />}
      {screen === 'new' && <NewGameScreen />}
      {screen === 'game' && <GameScreen />}
      {open && Body && <Modal wide={!['help', 'credits', 'study', 'rest'].includes(panel!)} title={tr(open[0])} onClose={() => store.set({ panel: null })}><Body /></Modal>}
      <Toasts />
    </>
  );
}
