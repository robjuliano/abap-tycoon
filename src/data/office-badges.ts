import type { L } from '../types';

/** Conquistas da equipe do escritório compartilhado. O servidor (scripts/office.mjs, BADGES) decide quando saem. */
export interface OfficeBadge { id: string; icon: string; name: L; desc: L }

export const OFFICE_BADGES: OfficeBadge[] = [
  { id: 'firstproject', icon: '🚀', name: ['Primeiro go-live', 'First go-live'], desc: ['Concluir o primeiro projeto em equipe.', 'Finish the first team project.'] },
  { id: 'fullhouse', icon: '🏢', name: ['Casa cheia', 'Full house'], desc: ['Ter 4 pessoas no escritório.', 'Have 4 people in the office.'] },
  { id: 'standup', icon: '🧍', name: ['Daily em pé', 'Stand-up meeting'], desc: ['3 colegas online ao mesmo tempo.', '3 colleagues online at the same time.'] },
  { id: 'allhands', icon: '🤝', name: ['Todo mundo junto', 'All hands'], desc: ['Concluir um projeto com os 4 trabalhando nele.', 'Finish a project with all 4 working on it.'] },
  { id: 'xl', icon: '🏗️', name: ['Projetão', 'Big one'], desc: ['Concluir um projeto gigante.', 'Finish a huge project.'] },
  { id: 'hours500', icon: '⏱️', name: ['500 horas de equipe', '500 team hours'], desc: ['Somar 500 horas em projetos em equipe.', 'Log 500 hours on team projects.'] },
  { id: 'fiveprojects', icon: '📦', name: ['Fábrica de entregas', 'Delivery machine'], desc: ['Concluir 5 projetos em equipe.', 'Finish 5 team projects.'] },
  { id: 'hours2000', icon: '🏆', name: ['Consultoria de respeito', 'Serious consultancy'], desc: ['Somar 2.000 horas em projetos em equipe.', 'Log 2,000 hours on team projects.'] },
];
export const OFFICE_BADGE: Record<string, OfficeBadge> = Object.fromEntries(OFFICE_BADGES.map((b) => [b.id, b]));
