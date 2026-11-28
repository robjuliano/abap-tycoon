import type { L } from '../types';

export interface CareerLevel {
  title: L;
  playable: boolean;
  req?: {
    xp: number; reputation: number; abap: number; tickets: number; rating: number; days: number; courses: number; certs: number;
    /** Chamados épicos entregues. */
    epics?: number;
    /** Habilidades que precisam estar dominadas. */
    skills?: string[];
    /** Certificações de topo (TOP_CERTS) exigidas. */
    topCerts?: number;
  };
}
const r = (xp: number, reputation: number, abap: number, tickets: number, rating: number, days: number, courses: number, certs: number) =>
  ({ xp, reputation, abap, tickets, rating, days, courses, certs });

export const CAREER: CareerLevel[] = [
  { title: ['Estagiário ABAP', 'ABAP Intern'], playable: true },
  { title: ['ABAP Júnior I', 'Junior ABAP I'], playable: true, req: r(260, 12, 16, 6, 2.5, 8, 0, 0) },
  { title: ['ABAP Júnior II', 'Junior ABAP II'], playable: true, req: r(600, 20, 22, 10, 3, 13, 1, 0) },
  { title: ['ABAP Pleno I', 'Mid-level ABAP I'], playable: true, req: r(1200, 30, 30, 15, 3, 19, 1, 1) },
  { title: ['ABAP Pleno II', 'Mid-level ABAP II'], playable: true, req: r(2100, 40, 39, 20, 3.2, 26, 2, 1) },
  { title: ['ABAP Sênior I', 'Senior ABAP I'], playable: true, req: r(3400, 52, 48, 26, 3.4, 33, 3, 2) },
  { title: ['ABAP Sênior II', 'Senior ABAP II'], playable: true, req: r(5000, 64, 56, 32, 3.5, 42, 4, 2) },
  { title: ['Especialista ABAP', 'ABAP Specialist'], playable: true,
    req: { ...r(7200, 74, 64, 40, 3.8, 54, 5, 3), epics: 2, skills: ['cds', 'rap'] } },
  { title: ['Arquiteto SAP', 'SAP Architect'], playable: true,
    req: { ...r(9800, 84, 72, 48, 4, 66, 6, 4), epics: 4, skills: ['cds', 'rap', 'abapcloud', 'cleancore'], topCerts: 1 } },
  { title: ['Consultor independente', 'Independent consultant'], playable: true,
    req: { ...r(13000, 90, 78, 58, 4.1, 80, 7, 5), epics: 6, skills: ['negotiation', 'consulting'] } },
  { title: ['Fundador de consultoria', 'Consultancy founder'], playable: false },
  { title: ['CEO', 'CEO'], playable: false },
];
/** Último cargo jogável, tirado da própria lista. */
export const MAX_PLAYABLE = CAREER.map((c) => c.playable).lastIndexOf(true);
/** Sênior II: o marco da primeira versão (festa e conquista). */
export const SENIOR_MILESTONE = 6;
/** Certificações de topo de trilha, exigidas para Arquiteto. */
export const TOP_CERTS = ['dev3', 'cloud2'];

