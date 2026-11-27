import type { GameState, L } from '../types';

export interface TutorialStep { title: L; text: L; done?: (s: GameState) => boolean }
const stage = (s: GameState, ...list: string[]) => !!s.ticket && list.includes(s.ticket.stage);
const delivered = (s: GameState) => s.stats.completed > 0;

export const TUTORIAL: TutorialStep[] = [
  { title: ['Seu primeiro chamado', 'Your first ticket'], text: ['Abra “Chamados” e aceite o Hello World.', 'Open “Tickets” and accept Hello World.'], done: (s) => !!s.ticket || delivered(s) },
  { title: ['Mãos no teclado', 'Hands on keyboard'], text: ['Clique em “Trabalhar” (ou no computador) para começar.', 'Click “Work” (or the computer) to start.'], done: (s) => s.activity === 'work' || delivered(s) },
  { title: ['Controle o tempo', 'Control time'], text: ['Use os botões do topo (ou teclas 1–4 e espaço). Escolha 2x.', 'Use the top buttons (or keys 1–4 and space). Pick 2x.'], done: (s) => s.speed >= 2 || delivered(s) || stage(s, 'UNIT_TEST', 'DEV_COMPLETE') },
  { title: ['Teste antes de confiar', 'Test before trusting'], text: ['Quando o código ficar pronto, escolha um teste no painel à direita.', 'When the code is ready, pick a test in the right panel.'], done: (s) => delivered(s) || stage(s, 'DEV_COMPLETE', 'QAS', 'UAT', 'PRD') || !!s.ticket?.testLevel },
  { title: ['Transporte a request', 'Transport the request'], text: ['Com o desenvolvimento concluído, envie para QAS.', 'Once development is complete, send it to QAS.'], done: (s) => delivered(s) || stage(s, 'QAS', 'UAT', 'PRD') },
  { title: ['Rumo à produção', 'Off to production'], text: ['QAS e usuários validam sozinhos. Depois, transporte para PRD.', 'QAS and users validate on their own. Then transport to PRD.'], done: (s) => delivered(s) || stage(s, 'PRD') },
  { title: ['Receba a recompensa', 'Collect your reward'], text: ['Aguarde a estabilização em produção.', 'Wait for production to stabilize.'], done: delivered },
  { title: ['Invista em você', 'Invest in yourself'], text: ['Abra “Habilidades” e comece a estudar algo.', 'Open “Skills” and start studying something.'], done: (s) => !!s.studying || s.skills.length > 1 },
  { title: ['Descanse', 'Rest'], text: ['Energia baixa gera erros. Clique em “Descansar”.', 'Low energy causes mistakes. Click “Rest”.'], done: (s) => ['rest', 'sleep', 'leisure'].includes(s.activity) },
];
export function advanceTutorial(s: GameState) {
  while (s.tutorial >= 0 && TUTORIAL[s.tutorial]?.done?.(s)) {
    s.tutorial = s.tutorial + 1 >= TUTORIAL.length ? -1 : s.tutorial + 1;
  }
}
