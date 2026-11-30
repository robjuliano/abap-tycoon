import { DIFFICULTY, ECONOMY, EXAM, INDEPENDENT } from '../config/balance';
import { CERT } from '../data/certifications';
import { GEAR } from '../data/equipment';
import { CONSUMABLE, SUBSCRIPTION } from '../data/services';
import { SKILL } from '../data/skills';
import type { GameState, L } from '../types';
import { clamp, random } from '../utils/rng';
import { join, notify } from './feedback';
import { averageRating, certificationBlock, coursePrice, examPrice } from './progression-engine';
import { addReputation } from '../utils/reputation';

export function transact(s: GameState, amount: number, label: L) {
  if (!amount) return;
  const value = Math.round(amount);
  s.money += value;
  if (value > 0) s.stats.earned += value;
  else s.stats.spent -= value;
  s.ledger = [{ day: Math.floor(s.time / 1440) + 1, label, amount: value }, ...s.ledger].slice(0, 60);
}
export const independent = (s: GameState) => s.level >= INDEPENDENT.level;
export const salary = (s: GameState) => (independent(s) ? 0 : ECONOMY.salary[s.level]! + s.salaryBonus);
export const slowMonth = (s: GameState) => independent(s) && s.slowUntil > s.time;
/** Imposto e custos fixos que o consultor independente paga no próximo dia de pagamento. */
export const independentCosts = (s: GameState) => ({ tax: Math.round(s.monthBilled * INDEPENDENT.tax), fixed: INDEPENDENT.fixedCosts });
export function monthlyExpenses(s: GameState) {
  const living = ECONOMY.livingCost + ECONOMY.livingCostPerLevel * s.level;
  const upkeep = s.equipment.reduce((sum, id) => sum + (GEAR[id]?.upkeep ?? 0), 0);
  return Math.round((living + upkeep) * DIFFICULTY[s.difficulty].expenses);
}
/** Soma das assinaturas ativas (cobradas todo dia de pagamento). */
export const subscriptionCost = (s: GameState) => s.subscriptions.reduce((sum, id) => sum + (SUBSCRIPTION[id]?.price ?? 0), 0);
export function payday(s: GameState) {
  if (independent(s)) { independentPayday(s); return; }
  transact(s, salary(s), ['Salário', 'Salary']);
  const recent = s.history.slice(0, 6);
  if (recent.length >= 3 && recent.reduce((a, t) => a + (t.rating ?? 0), 0) / recent.length >= 4 && averageRating(s) > 0) {
    transact(s, salary(s) * 0.2, ['Bônus de desempenho', 'Performance bonus']);
  }
  transact(s, -monthlyExpenses(s), ['Despesas do mês', 'Monthly expenses']);
  if (s.subscriptions.length) transact(s, -subscriptionCost(s), ['Assinaturas', 'Subscriptions']);
  notify(s, join('Dia de pagamento: salário e despesas processados.', 'Payday: salary and expenses processed.'), 'info', 'buy');
}
/** Sem salário: paga imposto sobre o faturado, os custos da empresa e as despesas; sorteia o próximo mês. */
function independentPayday(s: GameState) {
  const { tax, fixed } = independentCosts(s);
  if (tax) transact(s, -tax, [`Impostos (${INDEPENDENT.tax * 100}% do faturado)`, `Taxes (${INDEPENDENT.tax * 100}% of billing)`]);
  transact(s, -fixed, ['Custos da empresa (contador, pró-labore)', 'Company costs (accountant, owner’s pay)']);
  transact(s, -monthlyExpenses(s), ['Despesas do mês', 'Monthly expenses']);
  if (s.subscriptions.length) transact(s, -subscriptionCost(s), ['Assinaturas', 'Subscriptions']);
  const billed = s.monthBilled;
  s.monthBilled = 0;
  if (random(s) < INDEPENDENT.slowChance) {
    s.slowUntil = s.time + INDEPENDENT.slowDays * 1440;
    notify(s, join(`Fechamento: R$ ${Math.round(billed)} faturados. O mercado esfriou: este mês deve chegar menos cliente.`, `Month closed: R$ ${Math.round(billed)} billed. The market cooled down: fewer clients this month.`), 'bad', 'error');
  } else notify(s, join(`Fechamento do mês: R$ ${Math.round(billed)} faturados, impostos e custos pagos.`, `Month closed: R$ ${Math.round(billed)} billed, taxes and costs paid.`), 'info', 'buy');
}
/** Mais propostas por assinatura (perfil premium). */
export const extraLeads = (s: GameState) => s.subscriptions.reduce((n, id) => n + (SUBSCRIPTION[id]?.leads ?? 0), 0);
/** Rede de segurança: dívidas nunca travam a partida. */
export function rescue(s: GameState) {
  if (s.money >= ECONOMY.debtLimit) return;
  transact(s, ECONOMY.rescueBalance - s.money, ['Renegociação de dívidas', 'Debt renegotiation']);
  addReputation(s, -ECONOMY.rescueRepLoss);
  notify(s, join('Você renegociou as dívidas. Recomeço, com a reputação arranhada.', 'You renegotiated your debt. A fresh start, with a dented reputation.'), 'bad', 'error');
}
export function buyEquipment(s: GameState, id: string): boolean {
  const item = GEAR[id];
  if (!item || s.equipment.includes(id) || s.money < item.price || s.level < (item.minLevel ?? 0)) return false;
  s.equipment.push(id);
  transact(s, -item.price, item.name);
  notify(s, join(`Novidade no escritório: ${item.name[0]}!`, `New in your office: ${item.name[1]}!`), 'good', 'buy');
  return true;
}
export function buyCourse(s: GameState, id: string): boolean {
  if (!SKILL[id] || s.courses.includes(id) || s.skills.includes(id) || s.money < coursePrice(id)) return false;
  s.courses.push(id);
  transact(s, -coursePrice(id), join(`Curso: ${SKILL[id]!.name[0]}`, `Course: ${SKILL[id]!.name[1]}`));
  notify(s, join('Curso comprado: estudo mais rápido.', 'Course bought: faster studying.'), 'good', 'buy');
  return true;
}
/** A prova usa desafios técnicos: a interface chama isto com o número de acertos. */
/** Acertos mínimos para passar. */
export const examPassMark = (total: number) => Math.ceil(total * EXAM.passShare);
export function takeExam(s: GameState, id: string, correct: number, total: number): boolean {
  const c = CERT[id];
  if (!c || total <= 0 || certificationBlock(s, id)) return false;
  transact(s, -examPrice(s, id), join(`Prova: ${c.name[0]}`, `Exam: ${c.name[1]}`));
  const passed = correct >= examPassMark(total);
  if (passed) {
    s.certifications.push(id);
    delete s.examFails[id];
    s.xp += c.xp;
    notify(s, join(`Certificação conquistada: ${c.name[0]}! (${correct}/${total})`, `Certification earned: ${c.name[1]}! (${correct}/${total})`), 'good', 'promo');
  } else {
    s.examFails[id] = s.time;
    notify(s, join(
      `Reprovado: ${correct}/${total} (mínimo ${examPassMark(total)}). Nova tentativa em ${EXAM.retryDays} dias, pela metade do preço.`,
      `Failed: ${correct}/${total} (pass mark ${examPassMark(total)}). Retake in ${EXAM.retryDays} days at half price.`,
    ), 'bad', 'error');
  }
  return passed;
}

/** Por que não dá para usar o consumível agora (ou null se dá). */
export function consumableBlock(s: GameState, id: string): L | null {
  const c = CONSUMABLE[id];
  if (c && s.level < (c.minLevel ?? 0)) return [`Requer cargo ${c.minLevel! + 1}`, `Requires level ${c.minLevel! + 1}`];
  if (!c) return ['Item desconhecido', 'Unknown item'];
  const wait = (s.cooldowns[id] ?? 0) - s.time;
  if (wait > 0) return [`Disponível em ${Math.ceil(wait / 60)}h`, `Available in ${Math.ceil(wait / 60)}h`];
  if (c.noTicket && s.ticket) return ['Termine o chamado antes', 'Finish your ticket first'];
  if (s.money < c.price) return ['Dinheiro insuficiente', 'Not enough money'];
  return null;
}
/** O ticket-engine registra aqui como criar uma proposta (evita import circular). */
let addLead: (s: GameState) => void = () => {};
export const registerLead = (fn: (s: GameState) => void) => { addLead = fn; };
export function useConsumable(s: GameState, id: string): boolean {
  const c = CONSUMABLE[id];
  if (!c || consumableBlock(s, id)) return false;
  transact(s, -c.price, c.name);
  if (c.energy) s.energy = clamp(s.energy + c.energy);
  if (c.stress) s.stress = clamp(s.stress + c.stress);
  if (c.busy) s.busyUntil = Math.max(s.busyUntil, s.time + c.busy);
  if (c.boost) s.boosts[c.boost.id] = s.time + c.boost.hours * 60;
  if (c.xp) s.xp += c.xp;
  if (c.rep) addReputation(s, c.rep);
  if (c.lead) addLead(s);
  s.cooldowns[id] = s.time + c.cooldown * 60;
  notify(s, join(`${c.name[0]}: ${c.benefit[0]}`, `${c.name[1]}: ${c.benefit[1]}`), 'good', 'buy');
  return true;
}
/** Assina: cobra o primeiro mês agora; os seguintes vêm no dia de pagamento. */
export function subscribe(s: GameState, id: string): boolean {
  const sub = SUBSCRIPTION[id];
  if (!sub || s.subscriptions.includes(id) || s.money < sub.price) return false;
  s.subscriptions.push(id);
  transact(s, -sub.price, sub.name);
  notify(s, join(`Assinatura ativa: ${sub.name[0]}.`, `Subscription active: ${sub.name[1]}.`), 'good', 'buy');
  return true;
}
export function unsubscribe(s: GameState, id: string): boolean {
  if (!s.subscriptions.includes(id)) return false;
  s.subscriptions = s.subscriptions.filter((x) => x !== id);
  notify(s, join(`Assinatura cancelada: ${SUBSCRIPTION[id]!.name[0]}.`, `Subscription cancelled: ${SUBSCRIPTION[id]!.name[1]}.`), 'info');
  return true;
}
