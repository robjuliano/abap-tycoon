import { APPROACH, COMPANY_BONUS_SHARE, DETECTION, DIFFICULTY, EXAM, INDEPENDENT, LATE, OFFERS, PHASES, TICKETS } from '../config/balance';
import {
  BUSINESS_MODULES, CLIENTS, NAMES_BR, NAMES_INTL, QUOTES, ROLES, SUBJECTS_BY_MODULE, TEMPLATE, TICKET_TEMPLATES, TUTORIAL_TICKET, TWISTS,
} from '../data/tickets';
import { SUBSCRIPTION } from '../data/services';
import type { Approach, GameState, TestLevel, Ticket, TicketTemplate } from '../types';
import { clamp, pick, random } from '../utils/rng';
import { extraLeads, independent, registerLead, slowMonth, transact } from './economy-engine';
import { join, notify } from './feedback';
import { attributes, buffFactor, energyFactor, gear, stressFactor } from './progression-engine';
import { DAY } from './time-engine';

const BUG_SLOTS = { easy: 2, medium: 3, hard: 4, advanced: 5, epic: 7 };
const WORK_STAGES = ['ANALYSIS', 'DEVELOPMENT', 'UNIT_TEST'];
const WAIT_STAGES = ['QAS', 'UAT', 'PRD'];
/** Quantos chamados entregues por último ficam fora das novas ofertas. */
export const RECENT_TICKETS = 4;

export const isEligible = (s: GameState, t: TicketTemplate) =>
  t.skills.every((id) => s.skills.includes(id)) && s.reputation >= TICKETS[t.complexity].minRep && (!t.cert || s.certifications.includes(t.cert)) && s.level >= (t.minLevel ?? 0);

/** Monta a variação do chamado: tipo, módulo, assunto do módulo, quem pediu e a fala. */
function variantOf(s: GameState, tpl: TicketTemplate, twist: (typeof TWISTS)[number], international: boolean): Ticket['variant'] {
  const modules = tpl.module === '*' ? BUSINESS_MODULES : tpl.module.split(',');
  const module = pick(s, modules);
  // Chamados técnicos (BC) também atendem uma área de negócio: é dela o assunto e quem pede.
  const area = SUBJECTS_BY_MODULE[module] ? module : pick(s, BUSINESS_MODULES);
  const subject = pick(s, tpl.subjects ?? SUBJECTS_BY_MODULE[area]!);
  const name = pick(s, international ? NAMES_INTL : NAMES_BR);
  const role = pick(s, ROLES);
  const quote = pick(s, twist.quotes && random(s) < 0.6 ? twist.quotes : QUOTES);
  const part = (i: 0 | 1) => [twist.name[i], subject[i], module, `${name}, ${role[i].replace('{m}', area)}`, quote[i]].join('|');
  return [part(0), part(1)];
}

export function createTicket(s: GameState, tpl: TicketTemplate, freelance = false): Ticket {
  const base = TICKETS[tpl.complexity];
  const diff = DIFFICULTY[s.difficulty];
  const tutorial = tpl.id === TUTORIAL_TICKET.id;
  // Projetos presenciais só para quem tem carro (a lista sem eles é a mesma de antes: sorteio igual).
  const twist = tutorial ? TWISTS[0]! : pick(s, TWISTS.filter((x) => !x.needs || s.equipment.includes(x.needs)));
  const client = independent(s) && !tutorial ? pickClient(s) : pick(s, CLIENTS);
  const a = attributes(s);
  const jitter = tutorial ? 1 : 0.9 + random(s) * 0.2;
  // Clientes internacionais pagam melhor quanto melhor o inglês; negociação aumenta qualquer valor.
  const foreign = client.international ? 0.9 + a.english / 150 : 1;
  // Com contador, o freelance rende mais (impostos em dia).
  // Cada certificação também valoriza o freelance.
  const taxes = freelance ? 1 + s.subscriptions.reduce((sum, id) => sum + (SUBSCRIPTION[id]?.freelanceBonus ?? 0), 0) + s.certifications.length * EXAM.freelanceBonusPerCert : 1;
  // Independente: o cliente paga uma parte do valor de tabela, mais um extra pelo relacionamento.
  const own = independent(s) ? INDEPENDENT.rate * (1 + INDEPENDENT.perClientRep * (s.clients[client.name] ?? 0)) : 1;
  const reward = Math.round(base.reward * twist.reward * jitter * diff.reward * foreign * taxes * own * (1 + a.negotiation / 250) / 10) * 10;
  const effort = Math.round(tpl.effort * twist.effort * jitter * 10) / 10;
  const days = tutorial ? 10 : Math.max(2, Math.round(base.days * twist.days * diff.deadline * (freelance ? 0.9 : 1) * (1 + a.leadership / 300)));
  return {
    uid: `t${s.nextId++}`, templateId: tpl.id, client: client.name, international: client.international, freelance,
    variant: variantOf(s, tpl, twist, client.international),
    stage: 'OPEN', complexity: tpl.complexity, effort, done: 0, need: 0, deadlineDays: days, deadline: 0,
    expires: s.time + OFFERS.expiresDays * DAY, reward,
    xp: Math.round(base.xp * twist.effort * jitter), repGain: base.rep, latePenalty: Math.round(reward * 0.15),
    bugChance: tutorial ? 0 : clamp(base.bugChance * twist.bugs * diff.bugs, 0, 0.95),
    approach: 'balanced', testLevel: null, tested: false, clarified: false, bugs: 0, foundBugs: 0, reworks: 0, emergency: false, rating: null,
  };
}

/** Cliente do próximo lead: quem gosta do seu trabalho chama mais; quem saiu queimado não chama. */
function pickClient(s: GameState) {
  const weights = CLIENTS.map((c) => { const rep = s.clients[c.name] ?? 0; return rep <= -3 ? 0 : 1 + Math.max(0, rep) * 0.4; });
  let r = random(s) * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < CLIENTS.length; i++) { r -= weights[i]!; if (r <= 0) return CLIENTS[i]!; }
  return CLIENTS[CLIENTS.length - 1]!;
}

/** Leads do consultor independente: tudo é contrato direto com o cliente; mês fraco traz menos. */
function refreshLeads(s: GameState) {
  const eligible = TICKET_TEMPLATES.filter((t) => isEligible(s, t));
  const target = (slowMonth(s) ? INDEPENDENT.slowLeads : INDEPENDENT.leads) + extraLeads(s);
  s.negotiated = s.negotiated.filter((uid) => s.offers.some((t) => t.uid === uid));
  let guard = 0;
  while (s.offers.length < target && eligible.length && guard++ < 30) {
    const weighted = eligible.flatMap((t) => Array(Math.ceil(TICKETS[t.complexity].xp / 90)).fill(t) as TicketTemplate[]);
    const tpl = pick(s, weighted);
    if (s.offers.some((t) => t.templateId === tpl.id) && guard < 15) continue;
    s.offers.push(createTicket(s, tpl, true));
  }
}

export function refreshOffers(s: GameState) {
  s.offers = s.offers.filter((t) => t.expires > s.time);
  if (independent(s)) { refreshLeads(s); return; }
  if (s.tutorial >= 0 && s.stats.completed === 0) {
    // O Hello World volta caso seja abandonado ou cancelado.
    if (!s.ticket && !s.offers.length) s.offers = [createTicket(s, TUTORIAL_TICKET)];
    return;
  }
  const eligible = TICKET_TEMPLATES.filter((t) => isEligible(s, t));
  // Evita repetir o que acabou de ser entregue, se houver opção suficiente.
  const recent = new Set(s.history.slice(0, RECENT_TICKETS).map((t) => t.templateId));
  const fresh = eligible.filter((t) => !recent.has(t.id));
  const pool = fresh.length >= OFFERS.max ? fresh : eligible;
  let guard = 0;
  while (s.offers.filter((t) => !t.freelance).length < OFFERS.max - 1 && guard++ < 40) {
    // Sorteio enviesado para os desafios mais complexos já desbloqueados.
    const weighted = pool.flatMap((t) => Array(Math.ceil(TICKETS[t.complexity].xp / 90)).fill(t) as TicketTemplate[]);
    const easy = !s.offers.some((t) => t.complexity === 'easy');
    const easyPool = pool.some((t) => t.complexity === 'easy') ? pool : eligible;
    const tpl = pick(s, easy ? easyPool.filter((t) => t.complexity === 'easy') : weighted);
    if (!tpl) break;
    if (s.offers.some((t) => t.templateId === tpl.id) && guard < 20) continue;
    s.offers.push(createTicket(s, tpl));
  }
  if (s.level >= 1 && !s.offers.some((t) => t.freelance) && random(s) < (extraLeads(s) ? 0.85 : 0.5) && pool.length) addFreelance(s);
}
export function addFreelance(s: GameState) {
  if (independent(s)) { refreshLeads(s); if (s.offers.length < INDEPENDENT.leads + 1) s.offers.push(createTicket(s, pick(s, TICKET_TEMPLATES.filter((t) => isEligible(s, t))), true)); return; }
  const pool = TICKET_TEMPLATES.filter((t) => isEligible(s, t));
  if (pool.length && s.offers.length < OFFERS.max + 1) s.offers.push(createTicket(s, pick(s, pool), true));
}

/** Valor que o jogador realmente recebe numa entrega nota 5. */
export const payout = (t: Ticket) => Math.round(t.reward * (t.freelance ? 1 : COMPANY_BONUS_SHARE));

export function acceptTicket(s: GameState, uid: string): boolean {
  const t = s.offers.find((x) => x.uid === uid);
  if (!t || s.ticket) return false;
  s.offers = s.offers.filter((x) => x.uid !== uid);
  const a = attributes(s);
  t.stage = 'ANALYSIS';
  t.deadline = s.time + t.deadlineDays * DAY;
  t.need = (t.effort * PHASES.analysisShare) / (1 + a.functional / 150);
  s.ticket = t;
  notify(s, join(`Chamado aceito: ${TEMPLATE[t.templateId]!.title[0]}`, `Ticket accepted: ${TEMPLATE[t.templateId]!.title[1]}`), 'info', 'notify');
  return true;
}
export function refuseTicket(s: GameState, uid: string) {
  s.offers = s.offers.filter((x) => x.uid !== uid);
}
export function abandonTicket(s: GameState) {
  const t = s.ticket;
  if (!t) return;
  s.reputation = clamp(s.reputation - t.repGain - 1);
  s.ticket = null;
  s.activity = 'idle';
  notify(s, join('Chamado devolvido. A reputação caiu.', 'Ticket returned. Reputation dropped.'), 'bad', 'error');
  refreshOffers(s);
}
export function setApproach(s: GameState, approach: Approach) {
  if (s.ticket && (s.ticket.stage === 'ANALYSIS' || s.ticket.stage === 'DEVELOPMENT')) s.ticket.approach = approach;
}
export function clarify(s: GameState) {
  const t = s.ticket;
  if (!t || t.stage !== 'ANALYSIS' || t.clarified) return;
  t.clarified = true;
  t.need += PHASES.clarifyHours / (1 + attributes(s).communication / 100);
}
export function startTest(s: GameState, level: TestLevel | 'skip') {
  const t = s.ticket;
  if (!t || t.stage !== 'UNIT_TEST' || t.testLevel) return;
  t.done = 0;
  if (level === 'skip') { t.stage = 'DEV_COMPLETE'; t.need = 0; return; }
  t.testLevel = level;
  t.need = Math.max(0.5, t.effort * PHASES.testShare[level]);
  s.activity = 'work';
}
function enterWait(s: GameState, t: Ticket, stage: 'QAS' | 'UAT' | 'PRD') {
  t.stage = stage;
  t.done = 0;
  t.need = stage === 'QAS' ? PHASES.qasHours : stage === 'UAT' ? PHASES.uatHours : PHASES.prdHours;
}
export const uatApproved = (t: Ticket) => t.stage === 'UAT' && t.done >= t.need;

/** Transporte manual: DEV → QAS, UAT aprovado → PRD, ou emergência DEV → PRD. */
export function transport(s: GameState, target: 'QAS' | 'PRD'): boolean {
  const t = s.ticket;
  if (!t) return false;
  if (target === 'QAS' && t.stage === 'DEV_COMPLETE') enterWait(s, t, 'QAS');
  else if (target === 'PRD' && (uatApproved(t) || t.stage === 'DEV_COMPLETE')) {
    t.emergency = t.stage === 'DEV_COMPLETE';
    enterWait(s, t, 'PRD');
  } else return false;
  s.stats.transports += 1;
  notify(s, join(`Request transportada para ${target}.`, `Request transported to ${target}.`), 'info', 'notify');
  return true;
}

export function knowledgeRatio(s: GameState, t: Ticket) {
  return clamp(attributes(s).abap / TICKETS[t.complexity].knowledge, 0.5, 1.5);
}
export function workSpeed(s: GameState, t: Ticket) {
  const a = attributes(s);
  const approach = t.stage === 'DEVELOPMENT' ? APPROACH[t.approach].speed : 1;
  return (0.7 + a.productivity / 60) * (1 + gear(s).speed) * energyFactor(s) * stressFactor(s)
    * (0.7 + 0.3 * knowledgeRatio(s, t)) * buffFactor(s) * approach;
}
/** Chance de cada "ponto de falha" virar defeito. É o risco mostrado na interface. */
export function bugProbability(s: GameState, t: Ticket) {
  const a = attributes(s);
  const tired = s.energy < 35 ? 1.35 : 1;
  return clamp(t.bugChance * APPROACH[t.approach].bugs * (1.2 - a.quality / 120) * (1.4 - 0.4 * knowledgeRatio(s, t))
    * (t.clarified ? 0.75 : 1) * tired, 0, 0.95);
}
/** Estimativa de risco visível ao jogador, sem revelar os defeitos ocultos. */
export function incidentRisk(s: GameState, t: Ticket) {
  if (t.bugChance === 0) return 0;
  let expected = BUG_SLOTS[t.complexity] * bugProbability(s, t);
  if (t.tested) expected *= 1 - DETECTION[t.testLevel ?? 'quick'];
  if (t.stage === 'UAT') expected *= 1 - DETECTION.qas;
  if (uatApproved(t)) expected *= 1 - DETECTION.uat;
  return clamp(1 - Math.exp(-expected * DETECTION.prd), 0, 0.99);
}

function binomial(s: GameState, n: number, p: number) {
  let hits = 0;
  for (let i = 0; i < n; i++) if (random(s) < p) hits++;
  return hits;
}
function rework(s: GameState, t: Ticket, found: number, source: string) {
  t.bugs -= found;
  t.reworks += 1;
  t.stage = 'DEVELOPMENT';
  t.done = 0;
  t.need = Math.max(1, found * PHASES.reworkHoursPerBug);
  t.tested = false;
  t.testLevel = null;
  notify(s, join(`${source} devolveu o chamado: ${found} problema(s).`, `${source} returned the ticket: ${found} issue(s).`), 'bad', 'error');
}

export function progressWork(s: GameState, hours: number) {
  const t = s.ticket;
  if (!t || !WORK_STAGES.includes(t.stage) || (t.stage === 'UNIT_TEST' && !t.testLevel)) return;
  t.done += hours * workSpeed(s, t);
  if (t.done < t.need) return;
  if (t.stage === 'ANALYSIS') {
    t.stage = 'DEVELOPMENT'; t.done = 0; t.need = t.effort;
  } else if (t.stage === 'DEVELOPMENT') {
    const slots = t.reworks ? 1 : BUG_SLOTS[t.complexity];
    t.bugs += binomial(s, slots, bugProbability(s, t) * (t.reworks ? 0.6 : 1));
    t.stage = 'UNIT_TEST'; t.done = 0; t.need = 0; t.testLevel = null; t.tested = false;
    notify(s, join('Código pronto. Decida como testar.', 'Code ready. Decide how to test.'), 'info', 'notify');
  } else if (!t.tested) {
    t.tested = true;
    const skill = 0.9 + attributes(s).quality / 300 + (s.skills.includes('debugging') ? 0.08 : 0);
    const found = binomial(s, t.bugs, Math.min(0.95, DETECTION[t.testLevel!] * skill));
    t.bugs -= found; t.foundBugs += found;
    if (found) {
      t.done = 0; t.need = found * PHASES.reworkHoursPerBug * 0.7;
      notify(s, join(`Teste encontrou ${found} defeito(s). Corrigindo.`, `Testing found ${found} defect(s). Fixing.`), 'info');
    } else finishTest(s, t);
  } else finishTest(s, t);
}
function finishTest(s: GameState, t: Ticket) {
  t.stage = 'DEV_COMPLETE'; t.done = 0; t.need = 0;
  notify(s, join('Desenvolvimento concluído. Hora de transportar.', 'Development complete. Time to transport.'), 'good', 'success');
}

/** Fases automáticas e prazos correm independentemente da atividade do personagem. */
export function progressPipeline(s: GameState, hours: number) {
  const t = s.ticket;
  if (!t) return;
  if (t.stage !== 'PRD' && s.time > t.deadline + LATE.cancelAfterDays * DAY) {
    s.reputation = clamp(s.reputation - t.repGain - 2);
    s.ticket = null;
    notify(s, join('O cliente cancelou o chamado atrasado.', 'The client cancelled the overdue ticket.'), 'bad', 'error');
    refreshOffers(s);
    return;
  }
  if (!WAIT_STAGES.includes(t.stage) || uatApproved(t)) return;
  t.done += hours;
  if (t.done < t.need) return;
  if (t.stage === 'QAS') {
    const found = binomial(s, t.bugs, DETECTION.qas);
    if (found) rework(s, t, found, 'QAS');
    else { enterWait(s, t, 'UAT'); notify(s, join('QAS aprovado. Usuários homologando.', 'QAS passed. Users are validating.'), 'info'); }
  } else if (t.stage === 'UAT') {
    const misunderstanding = t.bugChance > 0 && !t.clarified && random(s) < 0.18 * (1 - attributes(s).functional / 100);
    const found = binomial(s, t.bugs, DETECTION.uat);
    if (found || misunderstanding) {
      if (misunderstanding && !found) t.bugs += 1;
      rework(s, t, Math.max(found, 1), 'UAT');
    } else notify(s, join('UAT aprovado! Pode transportar para PRD.', 'UAT approved! Ready for PRD.'), 'good', 'success');
  } else completeTicket(s, t);
}

export function completeTicket(s: GameState, t: Ticket) {
  const incidents = binomial(s, t.bugs, t.emergency ? 0.9 : DETECTION.prd);
  const lateDays = Math.max(0, Math.ceil((s.time - t.deadline) / DAY));
  const rating = clamp(Math.round((5 - t.reworks * 0.7 - incidents * 1.4 - lateDays * 0.7
    - (t.approach === 'rush' ? 0.4 : 0) - (t.emergency ? 0.3 : 0) - (t.approach !== 'careful' && !t.tested ? 0.2 : 0)) * 10) / 10, 1, 5);
  t.rating = rating;
  t.stage = 'COMPLETED';
  const tpl = TEMPLATE[t.templateId]!;
  const money = Math.max(0, payout(t) * (0.6 + rating * 0.08) - t.latePenalty * lateDays * (t.freelance ? 1 : COMPANY_BONUS_SHARE));
  const xp = Math.round(t.xp * (0.6 + rating * 0.08));
  const rep = Math.round((t.repGain * (rating - 2.5)) / 2.5) - lateDays * LATE.repPerDay - incidents;
  const own = independent(s);
  transact(s, money, own ? join(`Contrato ${t.client}: ${tpl.title[0]}`, `Contract ${t.client}: ${tpl.title[1]}`) : join(`${t.freelance ? 'Freelance' : 'Bônus'}: ${tpl.title[0]}`, `${t.freelance ? 'Freelance' : 'Bonus'}: ${tpl.title[1]}`));
  if (own) {
    s.monthBilled += money;
    // Relacionamento: entrega boa fideliza; atraso e incidente queimam.
    const delta = (rating >= 4.5 ? 2 : rating >= 3.5 ? 1 : rating < 2.5 ? -2 : 0) - incidents - (lateDays > 0 ? 1 : 0);
    s.clients[t.client] = clamp((s.clients[t.client] ?? 0) + delta, INDEPENDENT.clientRepMin, INDEPENDENT.clientRepMax);
  }
  s.xp += xp;
  s.reputation = clamp(s.reputation + rep);
  // Aprender fazendo.
  const growth = { easy: 0.5, medium: 0.7, hard: 0.9, advanced: 1.1, epic: 1.6 }[t.complexity];
  s.base.abap += growth;
  s.base.quality += growth * (t.tested ? 0.7 : 0.2);
  s.base.productivity += growth * 0.5;
  s.base.functional += growth * 0.4;
  s.base.communication += t.clarified ? 0.6 : 0.2;
  if (t.international) s.base.english += 0.5;
  s.stats.completed += 1;
  if (t.complexity === 'epic') s.stats.epics += 1;
  s.stats.ratingSum += rating;
  s.stats.incidents += incidents;
  if (!incidents && !t.reworks) s.stats.zeroDefect += 1;
  if (tpl.tags.includes('dump')) s.stats.dumps += 1;
  if (tpl.tags.includes('performance')) s.stats.performance += 1;
  if (tpl.tags.includes('cleancore')) s.stats.cleancore += 1;
  if (incidents) {
    s.stress = clamp(s.stress + 8 * incidents);
    s.emote = { anim: 'incident', until: s.time + 120 };
    notify(s, join(`Incidente em produção! ${incidents} defeito(s) escaparam.`, `Production incident! ${incidents} defect(s) escaped.`), 'bad', 'error');
  } else s.emote = { anim: 'celebrate', until: s.time + 120 };
  notify(s, join(`Entregue ★${rating}: +R$ ${Math.round(money)}, +${xp} XP, reputação ${rep >= 0 ? '+' : ''}${rep}`,
    `Delivered ★${rating}: +R$ ${Math.round(money)}, +${xp} XP, reputation ${rep >= 0 ? '+' : ''}${rep}`), 'good', 'success');
  s.history = [t, ...s.history].slice(0, 40);
  s.ticket = null;
  s.activity = 'idle';
  refreshOffers(s);
}

/** Chance de a negociação de uma proposta dar certo (independente). */
export function negotiationChance(s: GameState, t: Ticket) {
  const n = INDEPENDENT.negotiate;
  return clamp(n.base + attributes(s).negotiation * n.perNegotiation + (s.clients[t.client] ?? 0) * n.perClientRep, 0.05, 0.92);
}
/**
 * Pede mais pela proposta. Deu certo: o valor sobe de 10% a 25%. Não deu: às vezes o cliente desiste
 * (a proposta some); senão, fica tudo como estava. Uma tentativa por proposta.
 */
export function negotiate(s: GameState, uid: string): 'up' | 'same' | 'lost' | null {
  const t = s.offers.find((x) => x.uid === uid);
  if (!t || !independent(s) || s.negotiated.includes(uid)) return null;
  s.negotiated.push(uid);
  const n = INDEPENDENT.negotiate;
  if (random(s) < negotiationChance(s, t)) {
    const gain = n.gainMin + random(s) * (n.gainMax - n.gainMin);
    t.reward = Math.round(t.reward * (1 + gain) / 10) * 10;
    t.latePenalty = Math.round(t.reward * 0.15);
    notify(s, join(`${t.client} aceitou: +${Math.round(gain * 100)}% no contrato.`, `${t.client} agreed: +${Math.round(gain * 100)}% on the contract.`), 'good', 'success');
    return 'up';
  }
  if (random(s) < n.walkAway) {
    s.offers = s.offers.filter((x) => x.uid !== uid);
    notify(s, join(`${t.client} achou caro e fechou com outro consultor.`, `${t.client} found it too expensive and hired someone else.`), 'bad', 'error');
    return 'lost';
  }
  notify(s, join(`${t.client} não aceitou o reajuste, mas a proposta segue de pé.`, `${t.client} turned down the raise, but the offer still stands.`), 'info');
  return 'same';
}

/** Contato de conferência: uma proposta boa (avançada ou épica, se der) entra na fila. */
registerLead((s) => {
  const pool = TICKET_TEMPLATES.filter((t) => isEligible(s, t));
  const good = pool.filter((t) => t.complexity === 'advanced' || t.complexity === 'epic');
  const list = good.length ? good : pool;
  if (list.length) s.offers.push(createTicket(s, pick(s, list), true));
});
