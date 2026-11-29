import type { Attributes, EquipmentDef } from '../../types';

export interface EquipmentEffect { productivity?: number; quality?: number; speed?: number; workStress?: number; restEnergy?: number; workEnergy?: number }
type Def = EquipmentDef & {
  effect: EquipmentEffect;
  /** Eventos que deixam de acontecer com o item. */
  blocks?: string[];
  /** Bônus direto em atributos. */
  bonus?: Partial<Attributes>;
  /** Estilo de vida (aba própria na loja; o bot de balanceamento não compra). */
  lifestyle?: boolean;
  /** Cargo mínimo para comprar. */
  minLevel?: number;
};
const e = (id: string, price: number, upkeep: number, name: [string, string], benefit: [string, string], effect: EquipmentEffect, extra: Partial<Def> = {}): Def =>
  ({ id, price, upkeep, name, benefit, effect, ...extra });

export const EQUIPMENT: Def[] = [
  e('plants', 250, 15, ['Plantas pelo escritório', 'Office plants'], ['Estresse no trabalho −6%', 'Work stress −6%'], { workStress: -0.06 }),
  e('fiber', 300, 60, ['Internet fibra', 'Fiber internet'], ['Velocidade +3%, VPN não cai mais', 'Speed +3%, no more VPN drops'], { speed: 0.03 }, { blocks: ['vpn'] }),
  e('coffee', 350, 40, ['Cafeteira', 'Coffee machine'], ['Café grátis e mais forte', 'Free, stronger coffee'], {}),
  e('ssd', 400, 0, ['SSD', 'SSD'], ['Velocidade +8%', 'Speed +8%'], { speed: 0.08 }),
  e('keyboard', 450, 0, ['Teclado mecânico', 'Mechanical keyboard'], ['Produtividade +2, qualidade +1', 'Productivity +2, quality +1'], { productivity: 2, quality: 1 }),
  e('ram', 500, 0, ['Memória RAM', 'RAM upgrade'], ['Produtividade +3', 'Productivity +3'], { productivity: 3 }),
  e('headphones', 600, 0, ['Fone com cancelamento de ruído', 'Noise-cancelling headphones'], ['Estresse no trabalho −8%, produtividade +2', 'Work stress −8%, productivity +2'], { workStress: -0.08, productivity: 2 }),
  e('monitor', 700, 10, ['Monitor adicional', 'Second monitor'], ['Produtividade +5', 'Productivity +5'], { productivity: 5 }),
  e('cat', 700, 90, ['Adotar um gato', 'Adopt a cat'], ['Estresse no trabalho −15%. Às vezes ele anda no teclado.', 'Work stress −15%. Sometimes it walks on the keyboard.'], { workStress: -0.15 }),
  e('camkit', 800, 0, ['Câmera e microfone', 'Webcam and mic kit'], ['Comunicação +8 em reuniões e chamadas', 'Communication +8 in meetings and calls'], {}, { bonus: { communication: 8 } }),
  e('nobreak', 900, 0, ['Nobreak', 'UPS'], ['Queda de energia não derruba mais o trabalho', 'Power outages no longer kill your work'], {}, { blocks: ['power'] }),
  e('fridge', 1100, 30, ['Frigobar com lanches', 'Snack mini fridge'], ['Cansaço no trabalho −6%', 'Work fatigue −6%'], { workEnergy: -0.06 }),
  e('chair', 1200, 0, ['Cadeira ergonômica', 'Ergonomic chair'], ['Estresse no trabalho −30%', 'Work stress −30%'], { workStress: -0.3 }),
  e('desk', 1500, 0, ['Mesa profissional', 'Pro desk'], ['Cansaço no trabalho −12%', 'Work fatigue −12%'], { workEnergy: -0.12, quality: 2 }),
  e('standing', 1800, 0, ['Mesa com regulagem de altura', 'Standing desk'], ['Cansaço −8%, estresse −8% no trabalho', 'Work fatigue −8%, work stress −8%'], { workEnergy: -0.08, workStress: -0.08 }),
  e('ac', 2000, 120, ['Ar-condicionado', 'Air conditioner'], ['Descanso +25%, estresse −10%', 'Rest +25%, stress −10%'], { restEnergy: 0.25, workStress: -0.1 }),
  e('suit', 3500, 0, ['Terno sob medida', 'Tailored suit'], ['Negociação +10 e comunicação +4 com clientes', 'Negotiation +10 and communication +4 with clients'], {}, { bonus: { negotiation: 10, communication: 4 }, lifestyle: true, minLevel: 3 }),
  e('laptop', 4500, 0, ['Notebook profissional', 'Pro laptop'], ['Velocidade +15%', 'Speed +15%'], { speed: 0.15 }),
  e('workstation', 8000, 80, ['Computador avançado', 'Advanced computer'], ['Produtividade +14', 'Productivity +14'], { productivity: 14, quality: 3 }),
  e('car', 65000, 1100, ['Carro', 'Car'], ['Libera projetos presenciais no cliente, que pagam 35% a mais. Custo mensal: seguro, IPVA e combustível.', 'Unlocks on-site projects at the client, paying 35% more. Monthly cost: insurance, tax and fuel.'], {}, { lifestyle: true, minLevel: 5 }),
  e('apartment', 240000, 2800, ['Apartamento com escritório', 'Apartment with a home office'], ['Um escritório de verdade: descanso +30%, estresse no trabalho −10%, produtividade +4', 'A real office: rest +30%, work stress −10%, productivity +4'], { restEnergy: 0.3, workStress: -0.1, productivity: 4 }, { lifestyle: true, minLevel: 7 }),
];
export const GEAR = Object.fromEntries(EQUIPMENT.map((x) => [x.id, x])) as Record<string, Def>;

/** Eventos bloqueados pelos itens que a pessoa tem. */
export const blockedEvents = (equipment: string[]) => new Set(equipment.flatMap((id) => GEAR[id]?.blocks ?? []));
