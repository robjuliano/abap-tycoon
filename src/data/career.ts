import type { L } from '../types';

export interface CareerLevel {
  title: L;
  playable: boolean;
  req?: { xp: number; reputation: number; abap: number; tickets: number; rating: number; days: number; courses: number; certs: number };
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
  { title: ['Especialista ABAP', 'ABAP Specialist'], playable: false },
  { title: ['Arquiteto SAP', 'SAP Architect'], playable: false },
  { title: ['Consultor independente', 'Independent consultant'], playable: false },
  { title: ['Fundador de consultoria', 'Consultancy founder'], playable: false },
  { title: ['CEO', 'CEO'], playable: false },
];
export const MAX_PLAYABLE = 6;

export const CERTIFICATIONS: { id: string; name: L; price: number; abap: number; xp: number }[] = [
  { id: 'found', name: ['Fundamentos ABAP', 'ABAP Foundations'], price: 450, abap: 25, xp: 120 },
  { id: 'assoc', name: ['Desenvolvedor ABAP Associado', 'ABAP Associate Developer'], price: 1100, abap: 40, xp: 300 },
  { id: 'cloud', name: ['Especialista ABAP Moderno', 'Modern ABAP Specialist'], price: 2200, abap: 58, xp: 600 },
];
