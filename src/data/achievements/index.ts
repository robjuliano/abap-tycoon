import type { AchievementDef, GameState } from '../../types';
import { TEMPLATE } from '../tickets';

type Def = AchievementDef & { when: (s: GameState) => boolean };
const a = (id: string, name: string, pt: string, en: string, when: Def['when']): Def =>
  ({ id, name: [name, name], desc: [pt, en], when });
const done = (s: GameState, tag: string) => s.history.some((h) => TEMPLATE[h.templateId]?.tags.includes(tag as never));
export const has = (s: GameState, id: string) => s.achievements.includes(id);

export const ACHIEVEMENTS: Def[] = [
  a('hello', 'Hello World', 'Entregue o primeiro programa.', 'Deliver your first program.', (s) => s.stats.completed >= 1),
  a('zdev', 'Z Developer', 'Entregue o primeiro objeto Z.', 'Deliver your first Z object.', (s) => done(s, 'zobject')),
  a('transport', 'First Transport', 'Libere a primeira request.', 'Release your first request.', (s) => s.stats.transports >= 1),
  a('dumps', 'Dump Hunter', 'Corrija 10 dumps.', 'Fix 10 dumps.', (s) => s.stats.dumps >= 10),
  a('perf', 'Performance Master', 'Resolva 5 problemas de performance.', 'Solve 5 performance problems.', (s) => s.stats.performance >= 5),
  a('noselect', 'No SELECT in LOOP', 'Vença um desafio de otimização.', 'Win an optimization challenge.', () => false),
  a('friday', 'Friday Survivor', 'Resolva um incidente na sexta-feira.', 'Resolve a Friday incident.', () => false),
  a('zero', 'Zero Defects', '10 chamados sem defeitos.', '10 tickets with zero defects.', (s) => s.stats.zeroDefect >= 10),
  a('debug', 'Debugging Legend', 'Acerte 25 desafios técnicos.', 'Solve 25 technical challenges.', (s) => s.stats.challenges >= 25),
  a('cleancore', 'Clean Core Guardian', 'Conclua 2 remediações Clean Core.', 'Finish 2 Clean Core remediations.', (s) => s.stats.cleancore >= 2),
  a('senior', 'ABAP Senior', 'Alcance o nível sênior.', 'Reach senior level.', (s) => s.level >= 5),
  a('coffee', 'Coffee Driven Development', 'Use a cafeteira 10 vezes.', 'Use the coffee machine 10 times.', (s) => s.equipment.includes('coffee') && s.stats.coffees >= 10),
  a('ecc', 'It Worked in ECC', 'Resolva uma incompatibilidade de migração.', 'Solve a migration incompatibility.', (s) => done(s, 'migration')),
  a('specialist', 'Go-to Specialist', 'Chegue a Especialista ABAP.', 'Reach ABAP Specialist.', (s) => s.level >= 7),
  a('architect', 'Big Picture', 'Chegue a Arquiteto SAP.', 'Reach SAP Architect.', (s) => s.level >= 8),
  a('epics', 'Epic Builder', 'Entregue 5 chamados épicos.', 'Deliver 5 epic tickets.', (s) => s.stats.epics >= 5),
  a('ownboss', 'Own Boss', 'Vire consultor independente.', 'Become an independent consultant.', (s) => s.level >= 9),
  a('teamwork', 'Squad Goals', 'Conclua um projeto em equipe.', 'Finish a team project.', (s) => s.stats.coop >= 1),
];
