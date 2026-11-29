/** Texto bilíngue: [português, inglês]. */
export type L = readonly [string, string];
export type Lang = 'pt' | 'en';
export type Difficulty = 'relaxed' | 'normal' | 'hard';
export type Speed = 0 | 1 | 2 | 4 | 8;

export type Attr =
  | 'abap' | 'functional' | 'english' | 'productivity' | 'quality'
  | 'communication' | 'negotiation' | 'leadership';
export type Attributes = Record<Attr, number>;

export type Complexity = 'easy' | 'medium' | 'hard' | 'advanced' | 'epic';

export interface TicketTemplate {
  id: string;
  title: L;
  description: L;
  module: string;
  complexity: Complexity;
  /** Horas de desenvolvimento com produtividade base. */
  effort: number;
  skills: string[];
  criteria: L[];
  tags: ('dump' | 'performance' | 'zobject' | 'cleancore' | 'migration')[];
  /** Assuntos próprios (no lugar dos do módulo), quando só alguns fazem sentido. */
  subjects?: L[];
  /** Só aparece para quem tem esta certificação. */
  cert?: string;
  /** Cargo mínimo para o chamado aparecer. */
  minLevel?: number;
}

export type TicketStage =
  | 'OPEN' | 'ANALYSIS' | 'DEVELOPMENT' | 'UNIT_TEST' | 'DEV_COMPLETE'
  | 'QAS' | 'UAT' | 'PRD' | 'COMPLETED';
export type Approach = 'rush' | 'balanced' | 'careful';
export type TestLevel = 'quick' | 'thorough';

export interface Ticket {
  uid: string;
  templateId: string;
  client: string;
  international: boolean;
  freelance: boolean;
  variant: L;
  stage: TicketStage;
  complexity: Complexity;
  effort: number;
  /** Horas já feitas na fase atual e horas necessárias. */
  done: number;
  need: number;
  deadlineDays: number;
  deadline: number;
  expires: number;
  reward: number;
  xp: number;
  repGain: number;
  latePenalty: number;
  bugChance: number;
  approach: Approach;
  testLevel: TestLevel | null;
  tested: boolean;
  clarified: boolean;
  /** Defeitos ocultos: o jogador só enxerga o risco. */
  bugs: number;
  foundBugs: number;
  reworks: number;
  emergency: boolean;
  rating: number | null;
}

export type ActivityKind = 'idle' | 'work' | 'study' | 'rest' | 'sleep' | 'leisure';
export type AnimName =
  | 'type' | 'work' | 'study' | 'coffee' | 'rest' | 'sleep' | 'celebrate'
  | 'tired' | 'walk' | 'incident' | 'idle';

export interface Effects {
  money?: number;
  energy?: number;
  stress?: number;
  rep?: number;
  xp?: number;
  /** Horas perdidas com o imprevisto. */
  hours?: number;
  /** Defeitos adicionados (ou removidos) no chamado atual. */
  bugs?: number;
  /** Dias somados ao prazo do chamado atual. */
  deadline?: number;
  /** Bônus fixo no salário. */
  raise?: number;
  /** Cria uma proposta de freelance. */
  freelance?: boolean;
  /** Consultor independente: 1 encerra o mês fraco, -1 começa um. */
  market?: number;
}

export interface EventChoice {
  label: L;
  /** Teste de atributo: sem ele, o resultado é sempre `ok`. */
  check?: { attr: Attr; target: number; skill?: string };
  ok: Effects;
  okText: L;
  fail?: Effects;
  failText?: L;
}

export interface GameEventDef {
  id: string;
  title: L;
  text: L;
  weight: number;
  tags?: ('incident' | 'ecc')[];
  needsTicket?: boolean;
  /** Só acontece para quem tem este item (ex.: o gato). */
  needsEquipment?: string;
  minLevel?: number;
  choices: EventChoice[];
}

export interface SkillDef {
  id: string;
  name: L;
  branch: 'classic' | 'advanced' | 'modern' | 'functional' | 'professional';
  tier: 1 | 2 | 3 | 4;
  requires: string[];
  bonus: Partial<Attributes>;
}

export interface EquipmentDef {
  id: string;
  name: L;
  price: number;
  benefit: L;
  upkeep: number;
}

export interface AchievementDef { id: string; name: L; desc: L }

export interface Challenge {
  id: string;
  kind: 'choice' | 'order';
  /** 1 = básico, 2 = intermediário, 3 = avançado. */
  tier: 1 | 2 | 3;
  /** Habilidades relacionadas (ids de src/data/skills). */
  tags: string[];
  topic: L;
  question: L;
  code?: string;
  /** choice: alternativas; order: passos já na ordem correta. */
  options: L[];
  answer: number;
  explain: L;
  performance?: boolean;
}

export interface LogEntry { id: number; day: number; text: L; tone: 'good' | 'bad' | 'info' }
export type Sfx = 'notify' | 'buy' | 'promo' | 'error' | 'achievement' | 'success';
export interface Notice { id: number; text: L; tone: 'good' | 'bad' | 'info' | 'achievement'; sfx?: Sfx }

export interface Character {
  name: string;
  company: string;
  skin: number;
  hair: number;
  hairStyle: number;
  shirt: number;
}

export interface GameState {
  version: number;
  seed: number;
  nextId: number;
  difficulty: Difficulty;
  character: Character;
  /** Minutos virtuais desde 00:00 do dia 1 (segunda-feira). */
  time: number;
  speed: Speed;
  level: number;
  xp: number;
  money: number;
  energy: number;
  stress: number;
  reputation: number;
  base: Attributes;
  salaryBonus: number;
  activity: ActivityKind;
  /** Atividade retomada depois do sono automático. */
  resume: ActivityKind;
  overnight: boolean;
  busyUntil: number;
  collapsed: boolean;
  emote: { anim: AnimName; until: number } | null;
  coffeeToday: number;
  coffeeUntil: number;
  focusUntil: number;
  wateredDay: number;
  skills: string[];
  studying: string | null;
  study: Record<string, number>;
  courses: string[];
  certifications: string[];
  /** Certificação → minuto da última reprovação (some quando passa). */
  examFails: Record<string, number>;
  /** Código do escritório compartilhado (multiplayer), ou null. */
  office: string | null;
  /** Fase de projeto em equipe em que a pessoa está trabalhando (o chamado espera). */
  coopTask: { project: string; phase: number } | null;
  /** Horas de projeto em equipe ainda não enviadas ao servidor. */
  coopPending: number;
  /** Projetos em equipe cuja recompensa já foi recebida. */
  coopClaimed: string[];
  /** Consultor independente: relacionamento com cada cliente (nome → pontos). */
  clients: Record<string, number>;
  /** Consultor independente: faturado no mês (base do imposto). */
  monthBilled: number;
  /** Consultor independente: até quando dura o mês fraco (minuto do jogo). */
  slowUntil: number;
  /** Propostas já negociadas (uid), para não negociar duas vezes. */
  negotiated: string[];
  equipment: string[];
  /** Assinaturas mensais ativas (src/data/services). */
  subscriptions: string[];
  /** Consumível → minuto em que pode ser comprado de novo. */
  cooldowns: Record<string, number>;
  /** Efeito temporário → minuto em que acaba. */
  boosts: Record<string, number>;
  offers: Ticket[];
  ticket: Ticket | null;
  history: Ticket[];
  pendingEvent: { id: string } | null;
  eventResult: { title: L; text: L; effects: Effects; success: boolean } | null;
  lastEventAt: number;
  recentEvents: string[];
  challengeDay: number;
  challengesToday: number;
  seenChallenges: string[];
  stats: {
    completed: number; ratingSum: number; zeroDefect: number; dumps: number;
    performance: number; cleancore: number; challenges: number; transports: number;
    incidents: number; coffees: number; earned: number; spent: number;
    /** Chamados épicos entregues (requisito dos cargos 8 e 9). */
    epics: number;
    /** Projetos em equipe concluídos. */
    coop: number;
  };
  ledger: { day: number; label: L; amount: number }[];
  achievements: string[];
  tutorial: number;
  goalReached: boolean;
  goalSeen: boolean;
  /** Identifica esta carreira no ranking geral (chave secreta, 32 hex). */
  runId: string;
  /** Dia de carreira em que o cargo atual foi alcançado (desempate do ranking). */
  levelDay: number;
  log: LogEntry[];
  notices: Notice[];
}
