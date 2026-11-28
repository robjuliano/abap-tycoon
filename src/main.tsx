import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startPlayClock, track } from './services/analytics';
import { store } from './store/game-store';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

track({ kind: 'open', mobile: matchMedia('(pointer: coarse)').matches, lang: store.get().settings.lang });
startPlayClock(() => {
  const { screen, game } = store.get();
  return screen === 'game' && !!game && game.speed > 0;
});
