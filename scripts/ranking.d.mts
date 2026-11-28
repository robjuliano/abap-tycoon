import type { IncomingMessage, ServerResponse } from 'node:http';

export type Difficulty = 'relaxed' | 'normal' | 'hard';
export interface Entry { id: string; name: string; company: string; difficulty: Difficulty; level: number; day: number; played: number }
export interface Stored extends Entry { at: string }
export type Public = Omit<Stored, 'id'>;
export interface View { total: number; top: Public[]; me: (Public & { position: number }) | null }

export const KEEP: number;
export const TOP: number;
export const MAX_LEVEL: number;
export const MIN_DAYS: number[];
export function validateEntry(body: unknown): Entry | string;
export function compare(a: Stored, b: Stored): number;
export class Ranking {
  constructor(file: string);
  load(): Promise<Stored[]>;
  view(id?: string | null, limit?: number): Promise<View>;
  submit(entry: Entry, now?: Date): Promise<number | null>;
}
export function rateLimiter(seconds: number): (key: string, nowMs?: number) => boolean;
export function rankingHandler(ranking: Ranking): (req: IncomingMessage, res: ServerResponse) => Promise<boolean>;
