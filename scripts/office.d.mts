import type { IncomingMessage, ServerResponse } from 'node:http';

export interface Look { skin: number; hair: number; hairStyle: number; shirt: number }
export interface MemberInput { name: string; company: string; look: Look; level: number }
export type FeedKind = 'delivered' | 'promoted' | 'certified' | 'achievement' | 'joined' | 'left' | 'project' | 'projectdone' | 'projectfailed' | 'badge' | 'renamed';
export interface Project {
  id: string; template: string; size: 'm' | 'l' | 'xl'; by: string; created: number; deadline: number;
  phases: { need: number; done: Record<string, number> }[]; status: 'open' | 'done' | 'failed'; closedAt: number; last?: Record<string, number>;
}
export interface FeedItem { at: number; who: string; name: string; kind: FeedKind; ref?: string | number }
export interface Status { activity: string; at: number; place: 'home' | 'office' }
export interface PublicMember extends MemberInput { who: string; online: boolean; status: Status | null }
export interface TeamStats { points: number; weekPoints: number; hours: number; projects: number; deliveries: number }
export interface Team { name: string; badges: Record<string, number>; stats: TeamStats }
export interface OfficeView extends Team { code: string; you: string; key: string; members: PublicMember[]; feed: FeedItem[]; projects: Project[] }
export interface OfficeRankRow { name: string; members: string[]; points: number; weekPoints: number; projects: number; hours: number; badges: number; mine: boolean }
export interface OfficeRanking { total: number; week: OfficeRankRow[]; all: OfficeRankRow[]; mine: (OfficeRankRow & { position: number | null; weekPosition: number | null }) | null }
interface StoredStats { points: number; hours: number; projects: number; xl: number; allhands: number; deliveries: number; week: number; weekPoints: number }

export const MAX_MEMBERS: number;
export const FEED_KEEP: number;
export const MAX_OFFICES: number;
export const MAX_LEVEL: number;
export const ACTIVITIES: string[];
export const EMOTES: string[];
export const FEED_KINDS: FeedKind[];
export const HEARTBEAT_MS: number;
export const PROJECT_SIZES: Record<'m' | 'l' | 'xl', number>;
export const PHASE_SHARES: number[];
export const PROJECT_HOURS: number;
export const MAX_OPEN_PROJECTS: number;
export const MAX_HOURS_PER_SECOND: number;
export const BURST_HOURS: number;
export const PROJECT_BONUS: Record<'m' | 'l' | 'xl', number>;
export const RANKING_TOP: number;
export const BADGES: string[];
export function weekOf(now: number): number;
export function whoOf(runId: string): string;
export function validCode(code: unknown): boolean;
export function validateMember(body: unknown): MemberInput | string;
export function validateFeed(body: unknown): { kind: FeedKind; ref: string | number } | string;

interface Writable { write(chunk: string): unknown; end(): unknown }
export class Offices {
  constructor(file: string, secret?: Buffer);
  data: { offices: Record<string, { created: number; members: Record<string, MemberInput & { joined: number }>; feed: FeedItem[]; projects?: Project[]; name?: string; stats?: StoredStats; badges?: Record<string, number> }> } | null;
  live: Map<string, Map<string, { res: Writable; status: Status | null }>>;
  load(): Promise<NonNullable<Offices['data']>>;
  key(code: string, who: string): string;
  whoByKey(code: string, key: unknown): string | null;
  create(runId: string, member: MemberInput, now?: number): Promise<OfficeView | string>;
  join(runId: string, code: string, member: MemberInput, now?: number): Promise<OfficeView | string>;
  hello(runId: string, code: string, member: MemberInput): Promise<OfficeView | string>;
  leave(runId: string, code: string, now?: number): Promise<{ ok: true } | string>;
  feed(runId: string, code: string, item: { kind: FeedKind; ref: string | number }, now?: number): Promise<{ ok: true } | string>;
  status(runId: string, code: string, activity: string, level?: number, place?: string): Promise<{ ok: true } | string>;
  emote(runId: string, code: string, emote: string): Promise<{ ok: true } | string>;
  propose(runId: string, code: string, template: string, size: string, now?: number): Promise<Project | string>;
  work(runId: string, code: string, projectId: string, phase: number, hours: number, now?: number): Promise<{ accepted: number; project: Project } | string>;
  projects(code: string, now?: number): Project[];
  team(code: string, now?: number): Team;
  rename(runId: string, code: string, name: unknown, now?: number): Promise<Team | string>;
  ranking(who?: string | null, now?: number): Promise<OfficeRanking>;
  connect(code: string, who: string, res: Writable): void;
  disconnect(code: string, who: string, res: Writable): void;
  ping(): void;
}
export function officeHandler(offices: Offices): (req: IncomingMessage, res: ServerResponse) => Promise<boolean>;
