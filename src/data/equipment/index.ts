import type { EquipmentDef } from '../../types';

export interface EquipmentEffect { productivity?: number; quality?: number; speed?: number; workStress?: number; restEnergy?: number; workEnergy?: number }
type Def = EquipmentDef & { effect: EquipmentEffect };
const e = (id: string, price: number, upkeep: number, name: [string, string], benefit: [string, string], effect: EquipmentEffect): Def =>
  ({ id, price, upkeep, name, benefit, effect });

export const EQUIPMENT: Def[] = [
  e('ssd', 400, 0, ['SSD', 'SSD'], ['Velocidade +8%', 'Speed +8%'], { speed: 0.08 }),
  e('monitor', 700, 10, ['Monitor adicional', 'Second monitor'], ['Produtividade +5', 'Productivity +5'], { productivity: 5 }),
  e('ram', 500, 0, ['Memória RAM', 'RAM upgrade'], ['Produtividade +3', 'Productivity +3'], { productivity: 3 }),
  e('fiber', 300, 60, ['Internet fibra', 'Fiber internet'], ['Elimina quedas de VPN', 'No more VPN drops'], { speed: 0.03 }),
  e('coffee', 350, 40, ['Cafeteira', 'Coffee machine'], ['Café grátis e mais forte', 'Free, stronger coffee'], {}),
  e('chair', 1200, 0, ['Cadeira ergonômica', 'Ergonomic chair'], ['Estresse no trabalho −30%', 'Work stress −30%'], { workStress: -0.3 }),
  e('desk', 1500, 0, ['Mesa profissional', 'Pro desk'], ['Cansaço no trabalho −12%', 'Work fatigue −12%'], { workEnergy: -0.12, quality: 2 }),
  e('ac', 2000, 120, ['Ar-condicionado', 'Air conditioner'], ['Descanso +25%, estresse −10%', 'Rest +25%, stress −10%'], { restEnergy: 0.25, workStress: -0.1 }),
  e('laptop', 4500, 0, ['Notebook profissional', 'Pro laptop'], ['Velocidade +15%', 'Speed +15%'], { speed: 0.15 }),
  e('workstation', 8000, 80, ['Computador avançado', 'Advanced computer'], ['Produtividade +14', 'Productivity +14'], { productivity: 14, quality: 3 }),
];
export const GEAR = Object.fromEntries(EQUIPMENT.map((x) => [x.id, x])) as Record<string, Def>;
