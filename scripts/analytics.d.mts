import type { IncomingMessage, ServerResponse } from 'node:http';

export type Event =
  | { kind: 'open'; mobile: boolean; en: boolean }
  | { kind: 'new'; difficulty: 'relaxed' | 'normal' | 'hard'; tutorial: boolean }
  | { kind: 'level'; level: number }
  | { kind: 'play' }
  | { kind: 'support' };
export interface Day {
  visits: number; visitors: number; players: number; playMinutes: number; mobile: number; en: number; support: number;
  newGames: { relaxed: number; normal: number; hard: number }; tutorial: number; levels: Record<string, number>;
}
export interface Summary {
  days: number;
  totals: { support: number; visits: number; visitors: number; players: number; playMinutes: number; newGames: number; levels: Record<string, number> };
  rows: (Day & { day: string })[];
}

export const KINDS: string[];
export const KEEP_DAYS: number;
export const PLAY_MINUTES: number;
export function dayOf(now?: Date): string;
export function validateEvent(body: unknown): Event | string;
export class Analytics {
  constructor(file: string);
  data: { version: number; days: Record<string, Day> } | null;
  load(): Promise<{ version: number; days: Record<string, Day> }>;
  record(event: Event, ip?: string, agent?: string, now?: Date): Promise<void>;
  flush(): Promise<void>;
  summary(days?: number, now?: Date): Promise<Summary>;
}
export function textReport(s: Summary): string;
export function minuteLimiter(max: number): (key: string, nowMs?: number) => boolean;
export function analyticsHandler(analytics: Analytics, key?: string): (req: IncomingMessage, res: ServerResponse) => Promise<boolean>;
