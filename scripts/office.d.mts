import type { IncomingMessage, ServerResponse } from 'node:http';

export interface Look { skin: number; hair: number; hairStyle: number; shirt: number }
export interface MemberInput { name: string; company: string; look: Look; level: number }
export type FeedKind = 'delivered' | 'promoted' | 'certified' | 'achievement' | 'joined' | 'left' | 'project' | 'projectdone' | 'projectfailed';
export interface Project {
  id: string; template: string; size: 'm' | 'l' | 'xl'; by: string; created: number; deadline: number;
  phases: { need: number; done: Record<string, number> }[]; status: 'open' | 'done' | 'failed'; closedAt: number; last?: Record<string, number>;
}
export interface FeedItem { at: number; who: string; name: string; kind: FeedKind; ref?: string | number }
export interface Status { activity: string; at: number }
export interface PublicMember extends MemberInput { who: string; online: boolean; status: Status | null }
export interface OfficeView { code: string; you: string; key: string; members: PublicMember[]; feed: FeedItem[]; projects: Project[] }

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
export function whoOf(runId: string): string;
export function validCode(code: unknown): boolean;
export function validateMember(body: unknown): MemberInput | string;
export function validateFeed(body: unknown): { kind: FeedKind; ref: string | number } | string;

interface Writable { write(chunk: string): unknown; end(): unknown }
export class Offices {
  constructor(file: string, secret?: Buffer);
  data: { offices: Record<string, { created: number; members: Record<string, MemberInput & { joined: number }>; feed: FeedItem[]; projects?: Project[] }> } | null;
  live: Map<string, Map<string, { res: Writable; status: Status | null }>>;
  load(): Promise<NonNullable<Offices['data']>>;
  key(code: string, who: string): string;
  whoByKey(code: string, key: unknown): string | null;
  create(runId: string, member: MemberInput, now?: number): Promise<OfficeView | string>;
  join(runId: string, code: string, member: MemberInput, now?: number): Promise<OfficeView | string>;
  hello(runId: string, code: string, member: MemberInput): Promise<OfficeView | string>;
  leave(runId: string, code: string, now?: number): Promise<{ ok: true } | string>;
  feed(runId: string, code: string, item: { kind: FeedKind; ref: string | number }, now?: number): Promise<{ ok: true } | string>;
  status(runId: string, code: string, activity: string, level?: number): Promise<{ ok: true } | string>;
  emote(runId: string, code: string, emote: string): Promise<{ ok: true } | string>;
  propose(runId: string, code: string, template: string, size: string, now?: number): Promise<Project | string>;
  work(runId: string, code: string, projectId: string, phase: number, hours: number, now?: number): Promise<{ accepted: number; project: Project } | string>;
  projects(code: string, now?: number): Project[];
  connect(code: string, who: string, res: Writable): void;
  disconnect(code: string, who: string, res: Writable): void;
  ping(): void;
}
export function officeHandler(offices: Offices): (req: IncomingMessage, res: ServerResponse) => Promise<boolean>;
