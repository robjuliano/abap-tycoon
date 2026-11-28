import type { Challenge } from '../../types';
import { ADVANCED } from './advanced';
import { BASE } from './base';
import { CLASSIC } from './classic';
import { FUNCTIONAL } from './functional';
import { MODERN_LIST } from './modern';

/** Banco de desafios e de questões de prova. Todas as perguntas são originais. */
export const CHALLENGE_LIST: Challenge[] = [...BASE, ...CLASSIC, ...ADVANCED, ...MODERN_LIST, ...FUNCTIONAL];
export const CHALLENGE = Object.fromEntries(CHALLENGE_LIST.map((c) => [c.id, c])) as Record<string, Challenge>;
