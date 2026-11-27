import { DIFFICULTY, ECONOMY } from '../config/balance';
import { CERTIFICATIONS } from '../data/career';
import { GEAR } from '../data/equipment';
import { SKILL } from '../data/skills';
import type { GameState, L } from '../types';
import { clamp } from '../utils/rng';
import { join, notify } from './feedback';
import { averageRating, certificationBlock, coursePrice } from './progression-engine';

export function transact(s: GameState, amount: number, label: L) {
  if (!amount) return;
  const value = Math.round(amount);
  s.money += value;
  if (value > 0) s.stats.earned += value;
  else s.stats.spent -= value;
  s.ledger = [{ day: Math.floor(s.time / 1440) + 1, label, amount: value }, ...s.ledger].slice(0, 60);
}
export const salary = (s: GameState) => ECONOMY.salary[s.level]! + s.salaryBonus;
export function monthlyExpenses(s: GameState) {
  const living = ECONOMY.livingCost + ECONOMY.livingCostPerLevel * s.level;
  const upkeep = s.equipment.reduce((sum, id) => sum + (GEAR[id]?.upkeep ?? 0), 0);
  return Math.round((living + upkeep) * DIFFICULTY[s.difficulty].expenses);
}
export function payday(s: GameState) {
  transact(s, salary(s), ['Salário', 'Salary']);
  const recent = s.history.slice(0, 6);
  if (recent.length >= 3 && recent.reduce((a, t) => a + (t.rating ?? 0), 0) / recent.length >= 4 && averageRating(s) > 0) {
    transact(s, salary(s) * 0.2, ['Bônus de desempenho', 'Performance bonus']);
  }
  transact(s, -monthlyExpenses(s), ['Despesas do mês', 'Monthly expenses']);
  notify(s, join('Dia de pagamento: salário e despesas processados.', 'Payday: salary and expenses processed.'), 'info', 'buy');
}
/** Rede de segurança: dívidas nunca travam a partida. */
export function rescue(s: GameState) {
  if (s.money >= ECONOMY.debtLimit) return;
  transact(s, ECONOMY.rescueBalance - s.money, ['Renegociação de dívidas', 'Debt renegotiation']);
  s.reputation = clamp(s.reputation - ECONOMY.rescueRepLoss);
  notify(s, join('Você renegociou as dívidas. Recomeço, com a reputação arranhada.', 'You renegotiated your debt. A fresh start, with a dented reputation.'), 'bad', 'error');
}
export function buyEquipment(s: GameState, id: string): boolean {
  const item = GEAR[id];
  if (!item || s.equipment.includes(id) || s.money < item.price) return false;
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
export function takeExam(s: GameState, id: string, correct: number, total: number): boolean {
  const c = CERTIFICATIONS.find((x) => x.id === id);
  if (!c || certificationBlock(s, id)) return false;
  transact(s, -c.price, join(`Prova: ${c.name[0]}`, `Exam: ${c.name[1]}`));
  const passed = correct >= Math.ceil(total * 0.66);
  if (passed) {
    s.certifications.push(id);
    s.xp += c.xp;
    notify(s, join(`Certificação conquistada: ${c.name[0]}!`, `Certification earned: ${c.name[1]}!`), 'good', 'promo');
  } else notify(s, join('Não foi desta vez. Você pode refazer a prova.', 'Not this time. You can retake the exam.'), 'bad', 'error');
  return passed;
}
