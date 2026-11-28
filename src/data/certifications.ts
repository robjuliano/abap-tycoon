import type { Challenge, L } from '../types';

/**
 * Certificações do jogo. Nomes próprios e questões originais: nenhuma relação com
 * certificações oficiais (ver CLAUDE.md).
 */
export type TrackId = 'dev' | 'cloud' | 'integ';
export interface TrackDef { id: TrackId; name: L; icon: string }
export interface CertificationDef {
  id: string;
  track: TrackId;
  name: L;
  price: number;
  /** Conhecimento ABAP mínimo para se inscrever. */
  abap: number;
  xp: number;
  /** Certificações anteriores exigidas. */
  requires: string[];
  /** Habilidades exigidas. */
  skills: string[];
  /** Quais desafios podem cair na prova. */
  pool: (c: Challenge) => boolean;
}

export const TRACKS: TrackDef[] = [
  { id: 'dev', name: ['Desenvolvimento ABAP', 'ABAP Development'], icon: '🧱' },
  { id: 'cloud', name: ['Cloud e RAP', 'Cloud and RAP'], icon: '☁️' },
  { id: 'integ', name: ['Integração', 'Integration'], icon: '🔌' },
];

const any = (...tags: string[]) => (c: Challenge) => c.tags.some((t) => tags.includes(t));
const CLASSIC_TAGS = ['syntax', 'structures', 'itabs', 'opensql', 'reports', 'alv', 'modulepool', 'functions', 'exceptions', 'modernsyntax', 'batchinput', 'locks',
  'oo', 'bapi', 'badi', 'enhancements', 'debugging', 'performance', 'workflow', 'webservices', 'forms', 'idoc', 'security', 'abapunit', 'dynamic', 'parallel'];

export const CERTIFICATIONS: CertificationDef[] = [
  { id: 'dev1', track: 'dev', name: ['Desenvolvedor ABAP Associado', 'ABAP Associate Developer'], price: 450, abap: 25, xp: 120, requires: [], skills: [],
    pool: (c) => c.tier === 1 },
  { id: 'dev2', track: 'dev', name: ['Desenvolvedor ABAP Especialista', 'ABAP Specialist Developer'], price: 1100, abap: 40, xp: 300, requires: ['dev1'], skills: [],
    pool: (c) => c.tier === 2 },
  { id: 'dev3', track: 'dev', name: ['Desenvolvedor ABAP Profissional', 'ABAP Professional Developer'], price: 2600, abap: 60, xp: 700, requires: ['dev2'], skills: ['oo', 'performance'],
    pool: (c) => c.tier === 3 && any(...CLASSIC_TAGS)(c) },
  { id: 'cloud1', track: 'cloud', name: ['Desenvolvedor ABAP Moderno', 'Modern ABAP Developer'], price: 1500, abap: 45, xp: 400, requires: ['dev1'], skills: ['cds'],
    pool: any('cds', 'amdp', 'odata', 'rap', 'fiori', 'ui5', 'modernsyntax', 'cleanabap', 'abapgit') },
  { id: 'cloud2', track: 'cloud', name: ['Especialista em ABAP Cloud', 'ABAP Cloud Specialist'], price: 2800, abap: 58, xp: 800, requires: ['cloud1'], skills: ['rap'],
    pool: any('rap', 'abapcloud', 'cleancore', 'btp', 'events', 'ai', 'abapunit', 'cds') },
  { id: 'integ1', track: 'integ', name: ['Especialista em Integração ABAP', 'ABAP Integration Specialist'], price: 1400, abap: 40, xp: 350, requires: ['dev1'], skills: ['odata'],
    pool: any('odata', 'webservices', 'idoc', 'bapi', 'events', 'btp', 'parallel', 'functions', 'locks') },
];
export const CERT = Object.fromEntries(CERTIFICATIONS.map((c) => [c.id, c])) as Record<string, CertificationDef>;

/** Saves até a versão 4 tinham três certificações avulsas. */
export const LEGACY_CERTS: Record<string, string> = { found: 'dev1', assoc: 'dev2', cloud: 'cloud1' };
