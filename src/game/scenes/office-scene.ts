/**
 * Cena do escritório (Canvas 2D). Recebe apenas um "retrato" do estado: nenhuma regra de jogo vive aqui,
 * então trocar o renderizador (ex.: Phaser) não afeta a simulação.
 */
import type { AnimName, Character } from '../../types';
import { drawCharacter } from '../characters/sprite';
import { box, H, iso, onWall, poly, rect, W, type Ctx, type Pt } from '../objects/iso';

export interface SceneView {
  minuteOfDay: number; weekend: boolean; level: number; equipment: string[]; skills: number;
  anim: AnimName; character: Character; progress: number | null; watered: boolean; speed: number;
  /** Já foi a uma conferência (crachá na parede). */
  conference?: boolean;
  /** 'office' = escritório da equipe (coworking, cena em cowork-scene.ts); senão, home office sozinho. */
  place?: 'home' | 'office';
  /** Colegas que estão no escritório da equipe agora (até 3). Só aparecem no coworking. */
  colleagues?: Colleague[];
}
/** Colega visitando o escritório: aparência, o que está fazendo e o emote do momento. */
export interface Colleague { character: Character; activity: string; label: string; emote: string | null }
/** 'team' (quadro da equipe) e 'home' (porta de volta para casa) só existem no coworking. */
export type Hotspot = 'computer' | 'books' | 'coffee' | 'sofa' | 'plant' | 'window' | 'clock' | 'door' | 'board' | 'team' | 'home';
export interface Area { id: Hotspot; x: number; y: number; w: number; h: number }
export const area = (id: Hotspot, points: Pt[]): Area => {
  const xs = points.map((p) => p[0]); const ys = points.map((p) => p[1]);
  return { id, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
};
export const cube = (x: number, y: number, z: number, w: number, d: number, h: number): Pt[] =>
  [iso(x, y, z + h), iso(x + w, y, z + h), iso(x, y + d, z + h), iso(x + w, y + d, z), iso(x, y + d, z), iso(x + w, y, z)];

export const HOTSPOTS: Area[] = [
  area('computer', cube(2.6, 0.2, 0, 2.8, 1.3, 62)),
  area('books', cube(0, 0.5, 0, 0.7, 1.8, 72)),
  area('window', [iso(0, 3, 45), iso(0, 5.4, 95), iso(0, 5.4, 45), iso(0, 3, 95)]),
  area('clock', [iso(1.4, 0, 82), iso(2.2, 0, 104)]),
  area('door', [iso(8.6, 0, 0), iso(7.4, 0, 70), iso(8.6, 0, 70), iso(7.4, 0, 0)]),
  area('board', [iso(0, 5.8, 38), iso(0, 7.6, 78), iso(0, 7.6, 38), iso(0, 5.8, 78)]),
  area('coffee', cube(6.1, 0.2, 0, 1.1, 0.9, 50)),
  area('sofa', cube(0.3, 4.6, 0, 1.4, 2.9, 28)),
  area('plant', cube(7.4, 5.6, 0, 0.8, 0.8, 38)),
];
export const hotspotAt = (x: number, y: number, view: SceneView): Hotspot | null =>
  [...HOTSPOTS].reverse().find((a) => (a.id !== 'board' || view.level >= 3) && x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h)?.id ?? null;

const SKY: [number, string, string][] = [
  [0, '#0b1030', '#1b2550'], [5, '#26305e', '#6a5c8c'], [7, '#f7a072', '#ffd9a0'], [10, '#6ec6ff', '#c9ecff'],
  [16, '#6ec6ff', '#d8f1ff'], [18, '#ff8c61', '#ffc971'], [20, '#2d2b5f', '#7a4f7e'], [22, '#0b1030', '#1b2550'], [24, '#0b1030', '#1b2550'],
];
function mix(a: string, b: string, k: number) {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k)).join(',')})`;
}
export function sky(hour: number): [string, string] {
  const i = SKY.findIndex((s) => s[0] > hour);
  const a = SKY[i - 1]!; const b = SKY[i]!;
  const k = (hour - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], k), mix(a[2], b[2], k)];
}
/** 0 = dia claro, 1 = noite. */
export const darkness = (hour: number) => (hour < 5 || hour >= 21 ? 1 : hour < 8 ? (8 - hour) / 3 : hour > 17 ? (hour - 17) / 4 : 0);

const THEMES = [
  { wallL: '#8d7b9f', wallR: '#a38fb0', floorA: '#9c6b4e', floorB: '#8d5f45', trim: '#5c4a6e' },
  { wallL: '#6f8fa6', wallR: '#84a4b8', floorA: '#a8754f', floorB: '#996a47', trim: '#405a70' },
  { wallL: '#557d76', wallR: '#689088', floorA: '#b9895c', floorB: '#aa7d53', trim: '#2f524d' },
  { wallL: '#3d4470', wallR: '#4b5385', floorA: '#d3a574', floorB: '#c4976a', trim: '#252a4a' },
];
/** Apartamento com escritório: paredes claras, piso de tábuas e janela maior. */
const APARTMENT = { wallL: '#d9cfc0', wallR: '#e8dfd2', floorA: '#b07a4f', floorB: '#9f6c45', trim: '#7a5a43' };
export const officeStage = (level: number) => (level >= 5 ? 3 : level >= 3 ? 2 : level >= 1 ? 1 : 0);

function room(c: Ctx, v: SceneView, t: number, hour: number) {
  const stage = officeStage(v.level);
  const apt = v.equipment.includes('apartment');
  const th = apt ? APARTMENT : THEMES[stage]!;
  poly(c, [iso(0, 0, 0), iso(0, 8, 0), iso(0, 8, 112), iso(0, 0, 112)], th.wallL);
  poly(c, [iso(0, 0, 0), iso(9, 0, 0), iso(9, 0, 112), iso(0, 0, 112)], th.wallR);
  onWall(c, 'left', 0, 8, 0, 6, th.trim); onWall(c, 'right', 0, 9, 0, 6, th.trim);
  onWall(c, 'left', 0, 8, 112, 4, th.trim); onWall(c, 'right', 0, 9, 112, 4, th.trim);
  for (let x = 0; x < 9; x++) for (let y = 0; y < 8; y++) {
    poly(c, [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)], (apt ? x : stage >= 2 ? y : x + y) % 2 ? th.floorB : th.floorA);
  }
  box(c, 0, 8, -10, 9, 0.001, 10, '#4a3550'); box(c, 9, 0, -10, 0.001, 8, 10, '#4a3550');
  if (stage >= 1) {
    poly(c, [iso(2, 2), iso(7, 2), iso(7, 6), iso(2, 6)], stage >= 3 ? '#8b2f4f' : '#c4594f');
    poly(c, [iso(2.4, 2.4), iso(6.6, 2.4), iso(6.6, 5.6), iso(2.4, 5.6)], stage >= 3 ? '#a8486a' : '#e0896a');
  }
  // Janela (maior no escritório sênior).
  const w0 = apt ? 2.2 : stage >= 3 ? 2.6 : 3.2; const wl = apt ? 3.4 : stage >= 3 ? 3 : 2;
  windowView(c, w0, wl, hour, t, stage >= 3 ? 26 : 12);
  clock(c, hour);
  door(c);
  decor(c, v, t);
}

/** Janela na parede da esquerda, de `w0` a `w0 + wl`: céu, sol/lua, nuvens ou estrelas e a cidade. */
export function windowView(c: Ctx, w0: number, wl: number, hour: number, t: number, skyline: number) {
  const [high, low] = sky(hour);
  onWall(c, 'left', w0 - 0.15, wl + 0.3, 40, 58, '#f2e6d0');
  onWall(c, 'left', w0, wl, 44, 25, low); onWall(c, 'left', w0, wl, 69, 25, high);
  const dark = darkness(hour);
  const orbit = ((hour + 18) % 12) / 12;
  const [ox, oy] = iso(0, w0 + wl - orbit * wl, 62 + Math.sin(orbit * Math.PI) * 24);
  rect(c, ox - 3, oy - 3, 6, 6, dark > 0.6 ? '#eef0ff' : '#ffe27a');
  if (dark > 0.6) for (let i = 0; i < 12; i++) { const [sx, sy] = iso(0, w0 + ((i * 0.73) % wl), 70 + ((i * 13) % 22)); if ((t + i) % 3 > 0.4) rect(c, sx, sy, 1, 1, '#fff'); }
  else for (let i = 0; i < 2; i++) { const k = (t * 0.02 + i * 0.5) % 1; const [cx, cy] = iso(0, w0 + 0.25 + (1 - k) * (wl - 0.7), 76 + i * 9); rect(c, cx - 7, cy, 14, 4, 'rgba(255,255,255,.75)'); }
  // Cidade ao fundo.
  for (let i = 0; i < wl * 4; i++) {
    const h = 6 + ((i * 17) % skyline);
    onWall(c, 'left', w0 + i / 4, 0.22, 44, h, dark > 0.5 ? '#141a38' : '#7d93b8');
    if (dark > 0.5 && i % 2) onWall(c, 'left', w0 + i / 4 + 0.07, 0.07, 44 + (h % 9), 2, '#ffd86b');
  }
  onWall(c, 'left', w0 + wl / 2 - 0.04, 0.08, 44, 50, '#f2e6d0'); onWall(c, 'left', w0, wl, 68, 2, '#f2e6d0');
}
/** Relógio com ponteiros reais, na parede da direita. */
export function clock(c: Ctx, hour: number) {
  const [kx, ky] = iso(1.8, 0, 92);
  c.fillStyle = '#2b2233'; c.beginPath(); c.arc(kx, ky, 10, 0, 7); c.fill();
  c.fillStyle = '#fdf6e3'; c.beginPath(); c.arc(kx, ky, 8, 0, 7); c.fill();
  const hand = (turn: number, len: number, color: string) => { c.strokeStyle = color; c.lineWidth = 1.5; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + Math.sin(turn * 6.283) * len, ky - Math.cos(turn * 6.283) * len); c.stroke(); };
  hand((hour % 12) / 12, 4.5, '#2b2233'); hand(hour % 1, 7, '#e0533f');
}
/** Porta na parede da direita, começando em `at`. */
export function door(c: Ctx, at = 7.35) {
  onWall(c, 'right', at, 1.3, 0, 72, '#4a2f2a'); onWall(c, 'right', at + 0.1, 1.1, 0, 68, '#9a5f42');
  const [dx, dy] = iso(at + 0.3, 0, 32); rect(c, dx, dy, 3, 3, '#ffd166');
}
function decor(c: Ctx, v: SceneView, t: number) {
  const stage = officeStage(v.level);
  // Decoração conforme a carreira.
  if (stage >= 1) { onWall(c, 'right', 5.15, 0.9, 60, 34, '#fdf6e3'); onWall(c, 'right', 5.25, 0.7, 64, 26, '#ef476f'); onWall(c, 'right', 5.4, 0.4, 70, 12, '#ffd166'); }
  if (stage >= 2) {
    onWall(c, 'left', 0.5, 1.8, 82, 3, '#5a3b2e');
    for (let i = 0; i < Math.min(8, Math.floor(v.skills / 2)); i++) box(c, 0.05, 0.65 + i * 0.2, 85, 0.2, 0.12, 8 + (i % 3) * 2, ['#ef476f', '#06d6a0', '#ffd166', '#4cc9f0'][i % 4]!);
  }
  if (stage >= 3) {
    onWall(c, 'left', 5.8, 1.8, 36, 44, '#c9ccd6'); onWall(c, 'left', 5.9, 1.6, 40, 36, '#f7f9fc');
    for (let i = 0; i < 3; i++) onWall(c, 'left', 6.05 + i * 0.5, 0.35, 62 - i * 7, 6, ['#4cc9f0', '#ffd166', '#06d6a0'][i]!);
    onWall(c, 'right', 0, 9, 108, 2, `hsl(${(t * 20) % 360} 85% 65%)`);
    onWall(c, 'right', 2.5, 0.8, 80, 3, '#5a3b2e'); box(c, 2.75, 0.05, 83, 0.3, 0.2, 12, '#ffd166');
  }
  if (v.level >= 7) {
    // Diagrama de arquitetura na parede: caixas ligadas por setas.
    const frame = v.level >= 8 ? '#e0b04a' : '#5a3b2e';
    onWall(c, 'right', 0.45, 1.75, 46, 32, frame); onWall(c, 'right', 0.55, 1.55, 48, 28, '#f7f9fc');
    for (const [x, z, col] of [[0.65, 66, '#4cc9f0'], [1.3, 66, '#06d6a0'], [0.98, 52, '#ef476f']] as const) onWall(c, 'right', x, 0.42, z, 7, col);
    onWall(c, 'right', 1.07, 0.23, 69, 1, '#2b2233'); onWall(c, 'right', 1.18, 0.04, 59, 7, '#2b2233');
  }
  if (v.equipment.includes('ac')) { box(c, 3.6, 0, 88, 1.5, 0.35, 17, '#e8eef2'); onWall(c, 'right', 3.75, 1.2, 89, 2, '#5b6b7a');
    for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; const [ax, ay] = iso(3.9 + i * 0.4, 0.5, 86 - k * 16); rect(c, ax, ay, 4, 1, `rgba(190,235,255,${0.7 * (1 - k)})`); } }
}

function furniture(c: Ctx, v: SceneView, t: number) {
  const has = (id: string) => v.equipment.includes(id);
  const busy = v.anim === 'type' || v.anim === 'work' || v.anim === 'incident';
  // Estante.
  box(c, 0, 0.5, 0, 0.6, 1.8, 68, '#7a4b35');
  for (let s = 0; s < 3; s++) {
    onShelf(c, 0.61, 0.65, 12 + s * 19);
    for (let i = 0; i < Math.min(7, 2 + Math.floor(v.skills / 3) + s); i++) box(c, 0.4, 0.7 + i * 0.21, 13 + s * 19, 0.22, 0.14, 9 + ((i + s) % 3) * 2, ['#ef476f', '#06d6a0', '#ffd166', '#4cc9f0', '#b388eb'][(i + s * 2) % 5]!);
  }
  // Bancada do café.
  box(c, 6.1, 0.2, 0, 1.1, 0.8, 24, '#8a5a40'); box(c, 6.05, 0.15, 24, 1.2, 0.9, 3, '#d9c3a0');
  if (has('coffee')) {
    box(c, 6.3, 0.3, 27, 0.6, 0.45, 22, '#c0392b'); box(c, 6.4, 0.75, 38, 0.4, 0.05, 6, '#2d2d35'); box(c, 6.45, 0.65, 27, 0.25, 0.25, 6, '#fff');
    for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; const [sx, sy] = iso(6.6, 0.8, 35 + k * 16); rect(c, sx + Math.sin(k * 8) * 2, sy, 2, 2, `rgba(255,255,255,${0.6 * (1 - k)})`); }
  } else { box(c, 6.4, 0.45, 27, 0.25, 0.25, 8, '#e8eef2'); box(c, 6.75, 0.4, 27, 0.3, 0.3, 14, '#6b7280'); }
  // Mesa.
  const desk = has('desk') ? '#e8d5b5' : '#a8714a';
  const leg = has('standing') ? '#9aa3b5' : has('desk') ? '#3d4256' : '#6e442f';
  for (const [lx, ly] of [[2.7, 0.35], [5.15, 0.35], [2.7, 1.3], [5.15, 1.3]] as const) box(c, lx, ly, 0, 0.14, 0.14, 24, leg);
  if (has('desk')) box(c, 2.6, 0.3, 4, 0.1, 1.2, 18, leg);
  box(c, 2.5, 0.25, 24, 2.95, 1.3, 4, desk);
  if (has('standing')) { box(c, 5.2, 1.45, 22, 0.25, 0.12, 3, '#2d3142'); const [px, py] = iso(5.3, 1.57, 24); rect(c, px, py, 2, 1, '#79c0ff'); }
  if (has('nobreak')) { box(c, 4.75, 0.45, 0, 0.4, 0.45, 11, '#2b2f3a'); const [ux, uy] = iso(4.95, 0.9, 8); rect(c, ux, uy, 2, 2, Math.sin(t * 2) > -0.6 ? '#39d353' : '#145a27'); }
  // Monitores.
  const screen = (x: number, w: number) => {
    box(c, x + w / 2 - 0.08, 0.5, 28, 0.16, 0.12, 8, '#2d3142');
    box(c, x, 0.45, 34, w, 0.12, 24, has('workstation') ? '#14161f' : '#cfc6b0');
    const y = 0.58;
    poly(c, [iso(x + 0.07, y, 36), iso(x + w - 0.07, y, 36), iso(x + w - 0.07, y, 56), iso(x + 0.07, y, 56)], v.anim === 'incident' ? '#4a1220' : v.anim === 'sleep' ? '#0c0e16' : '#10243a');
    if (v.anim !== 'sleep') for (let i = 0; i < 6; i++) {
      const roll = busy ? Math.floor(t * (v.anim === 'type' ? 6 : 1.5)) : 0;
      const len = (((i + roll) * 37) % 10) / 14 + 0.15;
      const zz = 53 - i * 3;
      const col = v.anim === 'incident' ? '#ff6b6b' : ['#7ee787', '#79c0ff', '#ffd166'][(i + roll) % 3]!;
      const from = x + 0.14 + (((i + roll) % 3) * 0.08);
      poly(c, [iso(from, y, zz), iso(Math.min(x + w - 0.1, from + len * w * 0.8), y, zz), iso(Math.min(x + w - 0.1, from + len * w * 0.8), y, zz + 1.5), iso(from, y, zz + 1.5)], col);
    }
  };
  screen(3.25, has('workstation') ? 1.3 : 1.05);
  if (has('monitor')) screen(has('workstation') ? 4.6 : 4.38, 0.75);
  box(c, 3.5, 1.0, 28, 0.75, 0.3, 1.5, has('keyboard') ? '#1b1b24' : '#3a3f52'); box(c, 4.35, 1.05, 28, 0.15, 0.18, 1.5, '#3a3f52');
  if (has('keyboard')) for (let i = 0; i < 5; i++) { const [kx, ky] = iso(3.58 + i * 0.13, 1.15, 29.5); rect(c, kx, ky, 3, 1, `hsl(${(t * 90 + i * 50) % 360} 90% 62%)`); }
  if (has('headphones')) { box(c, 4.6, 0.7, 28, 0.28, 0.22, 2, '#1b1b24'); box(c, 4.62, 0.72, 30, 0.06, 0.18, 4, '#ef476f'); box(c, 4.8, 0.72, 30, 0.06, 0.18, 4, '#ef476f'); }
  if (has('camkit')) {
    box(c, 3.7, 0.47, 58, 0.24, 0.1, 3, '#1b1b24'); const [wx, wy] = iso(3.82, 0.57, 59.5); rect(c, wx, wy, 2, 2, '#79c0ff');
    box(c, 3.05, 1.2, 28, 0.08, 0.08, 12, '#333842'); box(c, 2.99, 1.14, 40, 0.2, 0.2, 6, '#5a6070');
  }
  if (has('laptop')) { box(c, 2.65, 0.85, 28, 0.55, 0.45, 1.5, '#aab2c0'); box(c, 2.65, 0.82, 29, 0.55, 0.05, 13, '#c5ccd8'); }
  else { box(c, 2.65, 0.55, 28, 0.3, 0.3, 2, '#2d2d35'); box(c, 2.77, 0.67, 30, 0.06, 0.06, 16, '#2d2d35'); box(c, 2.67, 0.6, 44, 0.4, 0.35, 6, '#f2b134'); }
  if (has('ssd')) { box(c, 5.0, 1.15, 28, 0.3, 0.22, 3, '#1f6f78'); const [lx, ly] = iso(5.2, 1.37, 30); rect(c, lx, ly, 1, 1, '#7ee787'); }
  // Gabinete.
  const pro = has('workstation');
  box(c, 5.55, 0.35, 0, 0.45, 0.9, pro ? 36 : 28, pro ? '#171a26' : '#cfc6b0');
  if (pro || has('ram')) for (let i = 0; i < (pro ? 4 : 2); i++) { const [lx, ly] = iso(5.65 + i * 0.07, 1.26, 22 - i * 4); rect(c, lx, ly, 3, 2, `hsl(${(t * 80 + i * 60) % 360} 90% 60%)`); }
  else if (Math.sin(t * 5) > 0) { const [lx, ly] = iso(5.75, 1.26, 18); rect(c, lx, ly, 2, 2, '#7ee787'); }
  if (has('fiber')) { box(c, 7.9, 0.15, 45, 0.55, 0.25, 6, '#f5f7fa'); for (let i = 0; i < 3; i++) { const [lx, ly] = iso(8.0 + i * 0.14, 0.4, 48); rect(c, lx, ly, 1, 1, Math.sin(t * 7 + i * 2) > 0 ? '#39d353' : '#145a27'); } }
}
/** Itens da segunda leva da loja fora da mesa. */
function extras(c: Ctx, v: SceneView, t: number) {
  const has = (id: string) => v.equipment.includes(id);
  if (has('suit')) {
    // Cabideiro ao lado da porta, com o terno.
    box(c, 8.72, 0.42, 0, 0.08, 0.08, 44, '#5a3b2e'); box(c, 8.6, 0.3, 0, 0.32, 0.32, 2, '#5a3b2e');
    box(c, 8.58, 0.3, 22, 0.34, 0.28, 18, '#2b2f45'); box(c, 8.7, 0.58, 34, 0.1, 0.02, 6, '#f7f9fc'); box(c, 8.73, 0.59, 27, 0.04, 0.02, 8, '#c0392b');
  }
  if (has('car')) {
    // Chave do carro pendurada perto da porta.
    onWall(c, 'right', 7.05, 0.12, 56, 2, '#8a8f99'); onWall(c, 'right', 7.08, 0.06, 49, 7, '#c9ccd6'); onWall(c, 'right', 7.02, 0.18, 46, 4, '#e0533f');
  }
  if (v.conference) {
    // Crachá de conferência na parede.
    onWall(c, 'right', 4.1, 0.04, 66, 12, '#4cc9f0'); onWall(c, 'right', 4.42, 0.04, 66, 12, '#4cc9f0');
    onWall(c, 'right', 4.05, 0.45, 56, 10, '#f7f9fc'); onWall(c, 'right', 4.12, 0.3, 62, 2, '#ef476f');
  }
  if (has('fridge')) {
    box(c, 0.05, 2.55, 0, 0.6, 0.6, 20, '#e8eef2'); box(c, 0.66, 2.62, 5, 0.03, 0.08, 11, '#9aa3b5');
    box(c, 0.15, 2.65, 20, 0.2, 0.16, 4, '#ffd166'); box(c, 0.4, 2.7, 20, 0.14, 0.14, 6, '#ef476f');
  }
  if (has('plants')) {
    const pot = (x: number, y: number, z: number, n: number) => {
      box(c, x, y, z, 0.3, 0.3, 6, '#c9663f');
      const [px, py] = iso(x + 0.15, y + 0.15, z + 6);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI - Math.PI; const sway = Math.sin(t * 1.1 + i) * 0.8; rect(c, px + Math.cos(a) * 5 + sway - 2, py + Math.sin(a) * 6 - 2, 4, 3, i % 2 ? '#3f9b5b' : '#6fd07a'); }
    };
    pot(0.15, 0.65, 68, 6); pot(0.35, 4.1, 0, 8); pot(6.75, 0.5, 27, 5);
  }
}
function onShelf(c: Ctx, x: number, y: number, z: number) { poly(c, [iso(x, y, z), iso(x, y + 1.5, z), iso(x, y + 1.5, z + 15), iso(x, y, z + 15)], '#4e2f22'); }

function chair(c: Ctx, ergonomic: boolean, back: boolean) {
  const col = ergonomic ? '#2f6f8f' : '#8a5a40';
  if (!back) { box(c, 3.55, 2.05, 0, 0.12, 0.12, 12, '#333'); box(c, 3.3, 1.8, 11, 0.7, 0.65, 4, col); }
  else { box(c, 3.1, 1.85, 13, 0.14, 0.55, ergonomic ? 28 : 18, col); if (ergonomic) box(c, 3.08, 1.9, 42, 0.16, 0.45, 7, '#24566f'); }
}
export function sofa(c: Ctx, catTime?: number) {
  box(c, 0.1, 4.7, 0, 0.4, 2.8, 28, '#6d4c8d'); box(c, 0.45, 4.7, 0, 1.2, 2.8, 12, '#8463a8');
  box(c, 0.45, 4.6, 0, 1.2, 0.3, 19, '#6d4c8d'); box(c, 0.45, 7.3, 0, 1.2, 0.3, 19, '#6d4c8d'); box(c, 0.6, 4.95, 12, 0.7, 0.6, 5, '#f2b134');
  if (catTime !== undefined) {
    // Gato dormindo na ponta do sofá, abanando o rabo.
    const fur = '#f2a65a';
    const [tx, ty] = iso(0.95, 6.45, 14);
    for (let i = 0; i < 5; i++) rect(c, tx - i * 2, ty + Math.sin(catTime * 3 + i * 0.6) * (i * 0.6), 3, 2, fur);
    box(c, 0.75, 6.4, 12, 0.38, 0.55, 5, fur); box(c, 0.8, 6.5, 17, 0.28, 0.12, 0.5, '#c97b3a'); box(c, 0.8, 6.72, 17, 0.28, 0.1, 0.5, '#c97b3a');
    box(c, 0.8, 6.95, 12, 0.3, 0.26, 7, fur);
    const [ex, ey] = iso(0.86, 7.05, 19); rect(c, ex, ey, 2, 3, fur); const [fx, fy] = iso(1.02, 7.12, 19); rect(c, fx, fy, 2, 3, fur);
  }
}
export function plant(c: Ctx, t: number, stage: number, watered: boolean, at: Pt = [7.5, 5.7]) {
  box(c, at[0], at[1], 0, 0.6, 0.6, 14, '#c9663f');
  const [x, y] = iso(at[0] + 0.3, at[1] + 0.3, 14);
  const n = 7 + stage * 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI - Math.PI; const sway = Math.sin(t * 1.3 + i) * 1.2;
    const len = 9 + ((i * 7) % 11) + stage * 2;
    for (let k = 0.3; k <= 1; k += 0.23) rect(c, x + Math.cos(a) * len * k + sway * k - 2, y + Math.sin(a) * len * k * 1.3 - 2, 5, 4, i % 2 ? '#3f9b5b' : watered ? '#6fd07a' : '#56b36a');
  }
}

let lightLayer: HTMLCanvasElement | null = null;
/** Escurece a cena à noite, abrindo um halo em cada luz: [ponto, raio, força]. */
export function nightShade(c: Ctx, dark: number, lights: [Pt, number, number][]) {
  lightLayer ??= Object.assign(document.createElement('canvas'), { width: W, height: H });
  const l = lightLayer.getContext('2d')!;
  l.globalCompositeOperation = 'source-over';
  l.clearRect(0, 0, W, H);
  l.fillStyle = `rgba(14,10,46,${0.66 * dark})`;
  l.fillRect(0, 0, W, H);
  l.globalCompositeOperation = 'destination-out';
  const glow = ([x, y]: Pt, r: number, power: number) => {
    const g = l.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${power})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = g; l.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (const [p, r, power] of lights) glow(p, r, power);
  c.drawImage(lightLayer, 0, 0);
}
function lighting(c: Ctx, v: SceneView, hour: number, t: number) {
  const dark = darkness(hour);
  if (dark <= 0) return;
  const asleep = v.anim === 'sleep';
  const lights: [Pt, number, number][] = [[iso(0, 4.2, 70), 55, 0.4]];
  if (!asleep) { lights.push([iso(3.8, 0.8, 42), 80 + Math.sin(t * 9) * 1.5, 0.8]); if (!v.equipment.includes('laptop')) lights.push([iso(2.9, 0.9, 38), 55, 0.9]); }
  if (officeStage(v.level) >= 3) lights.push([iso(5, 0, 105), 90, 0.4]);
  nightShade(c, dark, lights);
  // Tom quente da luminária.
  if (!asleep) {
    const [x, y] = iso(3.2, 1, 34);
    const g = c.createRadialGradient(x, y, 2, x, y, 55);
    g.addColorStop(0, `rgba(255,180,80,${0.2 * dark})`); g.addColorStop(1, 'rgba(255,180,80,0)');
    c.fillStyle = g; c.fillRect(x - 55, y - 55, 110, 110);
  }
}

/** Etiqueta com o nome (e o emote do momento) sobre a cabeça de um colega; (x, y) são os pés. */
export function nameTag(c: Ctx, x: number, y: number, label: string, emote: string | null, t: number) {
  c.save();
  c.font = 'bold 8px monospace'; c.textAlign = 'center';
  const w = Math.ceil(c.measureText(label).width) + 6;
  rect(c, x - w / 2, y - 56, w, 11, 'rgba(27,21,48,.85)');
  c.fillStyle = '#fdf6e3'; c.fillText(label, x, y - 47);
  if (emote) { c.font = '14px sans-serif'; c.fillText(emote, x + w / 2 + 6, y - 46 - Math.abs(Math.sin(t * 4)) * 3); }
  c.restore();
}

export function drawOffice(c: Ctx, v: SceneView, t: number, hover: Hotspot | null) {
  const hour = v.minuteOfDay / 60;
  c.clearRect(0, 0, W, H);
  c.imageSmoothingEnabled = false;
  room(c, v, t, hour);
  furniture(c, v, t);
  extras(c, v, t);
  const atDesk = ['type', 'work', 'study', 'incident', 'idle', 'tired'].includes(v.anim);
  const onSofa = v.anim === 'sleep' || v.anim === 'rest';
  chair(c, v.equipment.includes('chair'), false);
  if (atDesk) {
    chair(c, v.equipment.includes('chair'), true);
    const [x, y] = iso(3.8, 2.0, 5);
    drawCharacter(c, v.character, v.anim, t, x, y, 1);
    sofa(c, v.equipment.includes('cat') ? t : undefined);
  } else {
    chair(c, v.equipment.includes('chair'), true);
    sofa(c, v.equipment.includes('cat') ? t : undefined);
    if (onSofa) { const [x, y] = iso(1.1, 6.1, 13); drawCharacter(c, v.character, v.anim, t, x, y, 1); }
    else if (v.anim === 'coffee') { const [x, y] = iso(6.2, 1.9); drawCharacter(c, v.character, v.anim, t, x, y, 1); }
    else if (v.anim === 'walk') {
      const k = (t * 0.12) % 2; const p = k < 1 ? k : 2 - k;
      const [x, y] = iso(2.5 + p * 4.5, 3 + Math.sin(p * Math.PI) * 2);
      drawCharacter(c, v.character, 'walk', t, x, y, k < 1 ? 1 : -1);
    } else { const [x, y] = iso(4.5, 4); drawCharacter(c, v.character, v.anim, t, x, y, 1); }
  }
  plant(c, t, officeStage(v.level), v.watered);
  lighting(c, v, hour, t);
  if (v.progress !== null) {
    const [x, y] = iso(3.9, 1.8, 78);
    rect(c, x - 22, y - 2, 44, 7, '#1b1530'); rect(c, x - 20, y, Math.round(40 * Math.min(1, v.progress)), 3, '#7ee787');
  }
  const h = HOTSPOTS.find((a) => a.id === hover);
  if (h) {
    c.strokeStyle = '#ffe27a'; c.lineWidth = 1; c.setLineDash([4, 3]); c.lineDashOffset = -t * 10;
    c.strokeRect(Math.round(h.x) - 1.5, Math.round(h.y) - 1.5, Math.round(h.w) + 3, Math.round(h.h) + 3); c.setLineDash([]);
  }
}
