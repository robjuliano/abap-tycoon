/** Todas as constantes de balanceamento do jogo ficam aqui. */
import type { Approach, Attributes, Complexity, Difficulty, TestLevel } from '../types';

export const VERSION = '0.1.0';

export const TIME = {
  realSecondsPerDay: 60,
  stepMinutes: 10,
  workStart: 9,
  workEnd: 18,
  wakeHour: 7,
  bedHour: 23,
  startHour: 8,
  /** Aceleração extra enquanto o personagem dorme (evita tempo ocioso). */
  sleepBoost: 4,
  monthDays: 14,
  /** Feriados fictícios (dia do ano virtual de 168 dias). */
  yearDays: 168,
  holidays: [
    { day: 19, name: ['Dia do Debug', 'Debug Day'] },
    { day: 47, name: ['Festa do Transporte', 'Transport Festival'] },
    { day: 94, name: ['Dia Sem SELECT *', 'No SELECT * Day'] },
    { day: 138, name: ['Aniversário da EpikoLabs', 'EpikoLabs Anniversary'] },
  ] as const,
};

export const START = {
  money: 1500,
  energy: 100,
  stress: 0,
  reputation: 5,
  skills: ['syntax'],
  attributes: {
    abap: 10, functional: 5, english: 10, productivity: 10, quality: 10,
    communication: 5, negotiation: 3, leadership: 0,
  } as Attributes,
};

/** Variação por hora virtual. */
export const VITALS: Record<string, { energy: number; stress: number }> = {
  idle: { energy: 2, stress: -1.2 },
  work: { energy: -4.6, stress: 1.5 },
  study: { energy: -3.8, stress: 0.6 },
  rest: { energy: 10, stress: -2.6 },
  sleep: { energy: 12, stress: -3 },
  leisure: { energy: 2, stress: -8 },
};
export const OVERTIME = { energy: 1.35, stress: 1.8 };
export const LEISURE_COST_PER_HOUR = 12;
export const COLLAPSE = { recoverTo: 40, stressRecoverTo: 70, repLoss: 1 };
export const COFFEE = { price: 6, energy: 10, machineEnergy: 16, boostHours: 3, boost: 1.18, safePerDay: 2, excessStress: 12, excessEnergy: -6 };

export const DIFFICULTY: Record<Difficulty, { reward: number; bugs: number; deadline: number; expenses: number; events: number }> = {
  relaxed: { reward: 1.25, bugs: 0.75, deadline: 1.35, expenses: 0.75, events: 0.8 },
  normal: { reward: 1, bugs: 1, deadline: 1, expenses: 1, events: 1 },
  hard: { reward: 0.85, bugs: 1.25, deadline: 0.85, expenses: 1.2, events: 1.25 },
};

export const TICKETS: Record<Complexity, { reward: number; xp: number; rep: number; bugChance: number; days: number; knowledge: number; minRep: number }> = {
  easy: { reward: 320, xp: 45, rep: 2, bugChance: 0.3, days: 3, knowledge: 10, minRep: 0 },
  medium: { reward: 700, xp: 95, rep: 3, bugChance: 0.45, days: 4, knowledge: 25, minRep: 10 },
  hard: { reward: 1500, xp: 190, rep: 4, bugChance: 0.6, days: 6, knowledge: 45, minRep: 25 },
  advanced: { reward: 2800, xp: 330, rep: 6, bugChance: 0.7, days: 8, knowledge: 62, minRep: 40 },
  epic: { reward: 6500, xp: 700, rep: 10, bugChance: 0.85, days: 14, knowledge: 75, minRep: 55 },
};
export const COMPANY_BONUS_SHARE = 0.4;
export const OFFERS = { max: 5, expiresDays: 3 };
export const APPROACH: Record<Approach, { speed: number; bugs: number }> = {
  rush: { speed: 1.35, bugs: 1.55 },
  balanced: { speed: 1, bugs: 1 },
  careful: { speed: 0.75, bugs: 0.55 },
};
export const PHASES = { analysisShare: 0.18, testShare: { quick: 0.15, thorough: 0.4 } as Record<TestLevel, number>, clarifyHours: 1.5, qasHours: 3, uatHours: 3, prdHours: 1, reworkHoursPerBug: 1 };
export const DETECTION = { quick: 0.45, thorough: 0.78, qas: 0.55, uat: 0.3, prd: 0.7 };
export const LATE = { repPerDay: 1, cancelAfterDays: 3 };

export const ECONOMY = {
  // Consultor independente (cargo 9) não tem salário: vive dos contratos (ver INDEPENDENT).
  salary: [1500, 2600, 3400, 4600, 5800, 7600, 9500, 12000, 14800, 0],
  livingCost: 900,
  livingCostPerLevel: 220,
  debtLimit: -1500,
  rescueBalance: 200,
  rescueRepLoss: 3,
  courseMultiplier: 2.2,
  coursePrice: [0, 250, 600, 1100, 1800],
};

export const STUDY_HOURS = [0, 5, 10, 16, 24];

export const EVENTS = { hourlyChance: 0.035, minGapHours: 18, fridayChance: 0.35 };
export const CHALLENGES = { perDay: 3, xp: 30, focusHours: 6, focusBoost: 1.15, knownChance: 0.7 };
/** Provas de certificação: 10 questões, aprovação com 70%, nova tentativa 7 dias depois pela metade do preço. */
/**
 * Projetos em equipe (multiplayer B2). Pagamento por hora posta no projeto, um pouco acima de um épico
 * pela empresa, com bônus por colega que também trabalhou. `minSend`: horas mínimas por envio ao servidor.
 */
/**
 * Consultor independente (PJ). O cliente paga `rate` do valor de tabela do chamado (o resto fica com quem
 * intermedia), mais `perClientRep` por ponto de relacionamento com o cliente. Todo mês: `tax` sobre o
 * faturado e `fixedCosts` (contador, pró-labore, ferramentas). Leads por dia: `leads`, ou `slowLeads` num
 * mês fraco, que vem com chance `slowChance` a cada virada de mês e dura `slowDays`.
 */
export const INDEPENDENT = {
  level: 9, rate: 0.85, perClientRep: 0.015, clientRepMin: -5, clientRepMax: 10, tax: 0.11, fixedCosts: 1200,
  leads: 4, slowLeads: 2, slowChance: 0.25, slowDays: 30,
  negotiate: { base: 0.3, perNegotiation: 1 / 180, perClientRep: 0.03, gainMin: 0.1, gainMax: 0.25, walkAway: 0.35 },
};
export const COOP = { moneyPerHour: 95, xpPerHour: 16, rep: 4, teamBonus: 0.1, minSend: 0.25 };
export const EXAM = { questions: 10, passShare: 0.7, retryDays: 7, retryPriceShare: 0.5, freelanceBonusPerCert: 0.04 };
