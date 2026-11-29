import type { Attributes, L } from '../../types';
import type { EquipmentEffect } from '../equipment';

/** Efeito de assinaturas e de efeitos temporários: o mesmo dos equipamentos, mais estudo. */
export interface ServiceEffect extends EquipmentEffect {
  /** Estudo mais rápido em qualquer habilidade (0.15 = +15%). */
  study?: number;
  /** Estudo mais rápido só no ramo moderno. */
  modernStudy?: number;
}
interface Base { id: string; name: L; benefit: L; price: number; icon: string }

/** Assinatura mensal: cobra ao assinar e em todo dia de pagamento; cancela quando quiser. */
export interface Subscription extends Base {
  effect: ServiceEffect; bonus?: Partial<Attributes>; blocks?: string[]; freelanceBonus?: number;
  /** Mais propostas: freelance mais frequente (empregado) e leads a mais por dia (independente). */
  leads?: number;
}

/** Consumível: efeito na hora, às vezes um efeito temporário, e um tempo de espera para comprar de novo. */
export interface Consumable extends Base {
  energy?: number;
  stress?: number;
  /** Minutos em que a pessoa fica ocupada (sem trabalhar nem estudar). */
  busy?: number;
  /** Efeito temporário que começa na compra. */
  boost?: { id: string; hours: number };
  /** Horas até poder comprar de novo. */
  cooldown: number;
  /** Só pode comprar sem chamado em andamento. */
  noTicket?: boolean;
  xp?: number;
  rep?: number;
  /** Um contato traz uma proposta de projeto (freelance ou lead). */
  lead?: boolean;
  /** Cargo mínimo. */
  minLevel?: number;
}

/** Efeitos temporários. */
export const BOOSTS: Record<string, { name: L; effect: ServiceEffect }> = {
  jitter: { name: ['Agitação do energético', 'Energy drink jitters'], effect: { workStress: 0.25 } },
  rested: { name: ['Descansado da viagem', 'Rested from the trip'], effect: { workStress: -0.25, productivity: 6, workEnergy: -0.1 } },
};

export const CONSUMABLES: Consumable[] = [
  { id: 'energydrink', icon: '🥤', price: 12, name: ['Energético', 'Energy drink'], benefit: ['Energia +20 agora; trabalho estressa 25% mais por 6h', 'Energy +20 now; work is 25% more stressful for 6h'], energy: 20, boost: { id: 'jitter', hours: 6 }, cooldown: 4 },
  { id: 'delivery', icon: '🍕', price: 45, name: ['Pedir comida', 'Order food'], benefit: ['Energia +15, estresse −5', 'Energy +15, stress −5'], energy: 15, stress: -5, cooldown: 5 },
  { id: 'massage', icon: '💆', price: 180, name: ['Sessão de massagem', 'Massage session'], benefit: ['Estresse −25 (leva 1h30)', 'Stress −25 (takes 1.5h)'], stress: -25, busy: 90, cooldown: 72 },
  { id: 'conference', icon: '🎤', price: 6000, name: ['Conferência internacional de ABAP', 'International ABAP conference'], benefit: ['Dois dias de palestras: +600 XP, reputação +6 e um contato que traz um projeto. Sem chamado em andamento.', 'Two days of talks: +600 XP, reputation +6 and a contact who brings a project. No ticket in progress.'], busy: 2 * 1440, xp: 600, rep: 6, lead: true, cooldown: 24 * 60, noTicket: true, minLevel: 4 },
  { id: 'getaway', icon: '🏖️', price: 2500, name: ['Viagem de fim de semana', 'Weekend getaway'], benefit: ['Energia cheia, estresse zerado e 5 dias rendendo mais. Sem chamado em andamento.', 'Full energy, zero stress and 5 days of better work. No ticket in progress.'], energy: 100, stress: -100, boost: { id: 'rested', hours: 120 }, cooldown: 24 * 30, noTicket: true },
];

export const SUBSCRIPTIONS: Subscription[] = [
  { id: 'proprofile', icon: '🌐', price: 180, name: ['Perfil profissional premium', 'Premium professional profile'], benefit: ['Recrutadores e clientes te acham: mais propostas de freelance (e +1 lead por dia como independente)', 'Recruiters and clients find you: more freelance offers (and +1 lead a day as an independent)'], effect: {}, leads: 1 },
  { id: 'learnplat', icon: '🎓', price: 90, name: ['Plataforma de cursos', 'Course platform'], benefit: ['Estudo +15% em tudo', 'Studying +15% on everything'], effect: { study: 0.15 } },
  { id: 'gym', icon: '🏋️', price: 120, name: ['Academia', 'Gym'], benefit: ['Cansaço no trabalho −8%, descanso +10%', 'Work fatigue −8%, rest +10%'], effect: { workEnergy: -0.08, restEnergy: 0.1 } },
  { id: 'sandbox', icon: '🧪', price: 150, name: ['Sistema próprio para praticar', 'Personal practice system'], benefit: ['Estudo de ABAP moderno +30%', 'Modern ABAP studying +30%'], effect: { modernStudy: 0.3 } },
  { id: 'englishclass', icon: '🗣️', price: 250, name: ['Aulas de inglês', 'English classes'], benefit: ['Inglês +10', 'English +10'], effect: {}, bonus: { english: 10 } },
  { id: 'accountant', icon: '🧾', price: 300, name: ['Contador', 'Accountant'], benefit: ['Freelances pagam 12% a mais (impostos em dia)', 'Freelance pays 12% more (taxes in order)'], effect: {}, freelanceBonus: 0.12 },
  { id: 'therapy', icon: '🛋️', price: 400, name: ['Terapia', 'Therapy'], benefit: ['Estresse no trabalho −15%', 'Work stress −15%'], effect: { workStress: -0.15 } },
  { id: 'coworking', icon: '🏢', price: 600, name: ['Coworking', 'Coworking'], benefit: ['Produtividade +4, comunicação +4; sem queda de VPN ou de energia', 'Productivity +4, communication +4; no VPN drops or power outages'], effect: { productivity: 4 }, bonus: { communication: 4 }, blocks: ['vpn', 'power'] },
];

export const CONSUMABLE = Object.fromEntries(CONSUMABLES.map((x) => [x.id, x])) as Record<string, Consumable>;
export const SUBSCRIPTION = Object.fromEntries(SUBSCRIPTIONS.map((x) => [x.id, x])) as Record<string, Subscription>;
