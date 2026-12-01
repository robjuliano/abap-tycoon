/**
 * Escritório da equipe (coworking). Cada pessoa na sala ganha a própria estação de trabalho, com espaço de
 * verdade em volta: a sala cresce conforme a equipe chega (2 pessoas: mais larga; 3 ou 4: mais funda) e a
 * cena encolhe para caber no canvas. Como a cena de casa, só desenha o "retrato" recebido.
 */
import type { AnimName, Character } from '../../types';
import { drawCharacter } from '../characters/sprite';
import { box, H, iso, ORIGIN, onWall, poly, rect, TH, TW, W, type Ctx, type Pt } from '../objects/iso';
import { area, clock, cube, darkness, door, nameTag, nightShade, officeStage, plant, sofa, windowView, type Area, type Hotspot, type SceneView } from './office-scene';

/** Faixa da esquerda (estante, café e sofá), espaço de cada estação e faixa da direita (mesa do café e porta). */
const LEFT = 2.6;
const BAY_W = 3.8;
const BAY_D = 4.6;
const RIGHT = 2.2;
const WALL = 116;
const COFFEE_AT: Pt = [0.1, 2.5];
/** Atividade do colega → o que ele faz na sala. */
const SEATED: Record<string, AnimName> = { work: 'type', study: 'study', idle: 'idle' };

/** Planta da sala para `people` pessoas (1 a 4): tamanho, estações e onde fica cada coisa. */
export function coworkLayout(people: number) {
  const n = Math.max(1, Math.min(4, people));
  const cols = n > 1 ? 2 : 1;
  const rows = n > 2 ? 2 : 1;
  const width = Math.max(9, LEFT + cols * BAY_W + RIGHT);
  const depth = Math.max(8, 0.3 + rows * BAY_D + 0.8);
  /** Canto de cada estação (mesa de 2,3 × 1,2), na ordem de chegada: você sempre na primeira. */
  const stations: Pt[] = Array.from({ length: n }, (_, i) => [LEFT + (i % 2) * BAY_W, 0.3 + Math.floor(i / 2) * BAY_D]);
  const bistro: Pt = [width - 1.6, 2.7];
  const coffeeSpots: { at: Pt; facing: 1 | -1 }[] = [
    { at: [bistro[0] - 0.3, bistro[1] - 0.4], facing: 1 }, { at: [bistro[0] + 0.7, bistro[1] + 0.9], facing: -1 }, { at: [bistro[0] - 0.5, bistro[1] + 1.0], facing: 1 },
  ];
  // Encolhe a sala para caber no canvas (com folga) e centraliza; a sala de 1 pessoa fica como a de casa.
  const left = ORIGIN.x - (depth * TW) / 2; const right = ORIGIN.x + (width * TW) / 2;
  const top = ORIGIN.y - WALL; const bottom = ORIGIN.y + ((width + depth) * TH) / 2 + 12;
  const scale = Math.min(1, (W - 12) / (right - left), (H - 8) / (bottom - top));
  const offset: Pt = scale === 1 ? [0, 0] : [(W - (right - left) * scale) / 2 - left * scale, (H - (bottom - top) * scale) / 2 - top * scale];
  const hotspots: Area[] = [
    area('computer', cube(stations[0]![0], stations[0]![1], 0, 2.3, 1.2, 58)),
    area('books', cube(0, 0.5, 0, 0.7, 1.8, 72)),
    area('window', [iso(0, 2.5, 45), iso(0, 4.7, 95), iso(0, 4.7, 45), iso(0, 2.5, 95)]),
    area('clock', [iso(1.4, 0, 82), iso(2.2, 0, 104)]),
    area('home', [iso(width - 0.35, 0, 0), iso(width - 1.65, 0, 70), iso(width - 0.35, 0, 70), iso(width - 1.65, 0, 0)]),
    area('team', [iso(0, 5.3, 40), iso(0, 7.3, 82), iso(0, 7.3, 40), iso(0, 5.3, 82)]),
    area('coffee', cube(COFFEE_AT[0], COFFEE_AT[1], 0, 0.9, 1.0, 50)),
    area('sofa', cube(0.1, 4.6, 0, 1.6, 3.0, 28)),
    area('plant', cube(width - 1.1, depth - 1.1, 0, 0.6, 0.6, 38)),
  ];
  return { width, depth, rows, stations, bistro, coffeeSpots, plant: [width - 1.1, depth - 1.1] as Pt, scale, offset, hotspots };
}
type Layout = ReturnType<typeof coworkLayout>;
const peopleIn = (v: SceneView) => 1 + Math.min(3, v.colleagues?.length ?? 0);

/** Ponto do canvas (já em pixels da cena) → hotspot, desfazendo a escala da sala. */
export function coworkHotspotAt(x: number, y: number, v: SceneView): Hotspot | null {
  const l = coworkLayout(peopleIn(v));
  const wx = (x - l.offset[0]) / l.scale; const wy = (y - l.offset[1]) / l.scale;
  return [...l.hotspots].reverse().find((a) => wx >= a.x && wx <= a.x + a.w && wy >= a.y && wy <= a.y + a.h)?.id ?? null;
}

function room(c: Ctx, v: SceneView, l: Layout, t: number, hour: number) {
  const { width: rw, depth: rd } = l;
  // Paredes claras de concreto, piso de madeira clara e um tapete por fileira de mesas.
  poly(c, [iso(0, 0, 0), iso(0, rd, 0), iso(0, rd, 112), iso(0, 0, 112)], '#b9bcc4');
  poly(c, [iso(0, 0, 0), iso(rw, 0, 0), iso(rw, 0, 112), iso(0, 0, 112)], '#cdd0d7');
  onWall(c, 'left', 0, rd, 0, 6, '#4b5263'); onWall(c, 'right', 0, rw, 0, 6, '#4b5263');
  onWall(c, 'left', 0, rd, 112, 4, '#4b5263'); onWall(c, 'right', 0, rw, 112, 4, '#4b5263');
  for (let x = 0; x < rw; x++) for (let y = 0; y < rd; y++) {
    const x1 = Math.min(rw, x + 1); const y1 = Math.min(rd, y + 1);
    poly(c, [iso(x, y), iso(x1, y), iso(x1, y1), iso(x, y1)], (x + y) % 2 ? '#c9a77c' : '#d4b48a');
  }
  box(c, 0, rd, -10, rw, 0.001, 10, '#3a3f4f'); box(c, rw, 0, -10, 0.001, rd, 10, '#3a3f4f');
  const rugW = l.stations.length > 1 ? 2 * BAY_W : BAY_W;
  for (let r = 0; r < l.rows; r++) poly(c, [iso(LEFT - 0.3, 0.1 + r * BAY_D), iso(LEFT + rugW - 0.6, 0.1 + r * BAY_D), iso(LEFT + rugW - 0.6, 2.7 + r * BAY_D), iso(LEFT - 0.3, 2.7 + r * BAY_D)], '#5b6b8c');
  // Faixa com a "marca" do espaço, do relógio até perto da porta.
  const stripe = rw - 4.4;
  onWall(c, 'right', 2.2, stripe, 92, 10, '#2f3646');
  for (let i = 0; i < Math.floor(stripe / 0.75); i++) onWall(c, 'right', 2.5 + i * 0.75, 0.45, 95, 4, ['#4cc9f0', '#ffd166', '#06d6a0', '#ef476f'][i % 4]!);
  windowView(c, 2.5, 2.2, hour, t, 26);
  clock(c, hour);
  door(c, rw - 1.65);
  // Quadro da equipe (abre o painel da equipe).
  onWall(c, 'left', 5.3, 2.0, 40, 42, '#5a3b2e'); onWall(c, 'left', 5.4, 1.8, 43, 36, '#f7f9fc');
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) onWall(c, 'left', 5.55 + i * 0.42, 0.3, 62 - k * 12, 8, (i + k) % 3 ? '#ffd166' : '#4cc9f0');
  if (v.level >= 7) onWall(c, 'left', 5.3, 2.0, 82, 2, v.level >= 8 ? '#e0b04a' : '#5a3b2e');
}

/** Estante e bancada do café, encostadas na parede da esquerda. */
function commons(c: Ctx, t: number) {
  box(c, 0, 0.5, 0, 0.6, 1.8, 68, '#5b6070');
  for (let s = 0; s < 3; s++) {
    poly(c, [iso(0.61, 0.65, 12 + s * 19), iso(0.61, 2.15, 12 + s * 19), iso(0.61, 2.15, 27 + s * 19), iso(0.61, 0.65, 27 + s * 19)], '#3b3f4c');
    for (let i = 0; i < 6; i++) box(c, 0.4, 0.7 + i * 0.22, 13 + s * 19, 0.22, 0.14, 9 + ((i + s) % 3) * 2, ['#ef476f', '#06d6a0', '#ffd166', '#4cc9f0', '#b388eb'][(i + s * 2) % 5]!);
  }
  const [x, y] = COFFEE_AT;
  box(c, x, y, 0, 0.8, 1.0, 24, '#4b5263'); box(c, x - 0.05, y - 0.05, 24, 0.9, 1.1, 3, '#e8eef2');
  box(c, x + 0.15, y + 0.2, 27, 0.5, 0.5, 22, '#2b2f3a'); box(c, x + 0.6, y + 0.35, 38, 0.05, 0.25, 6, '#1b1b24');
  for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; const [sx, sy] = iso(x + 0.7, y + 0.45, 35 + k * 16); rect(c, sx + Math.sin(k * 8) * 2, sy, 2, 2, `rgba(255,255,255,${0.6 * (1 - k)})`); }
  box(c, x + 0.15, y + 0.75, 27, 0.2, 0.2, 5, '#fff');
}

/** Mesa alta redonda com xícaras, para as pausas. */
function bistro(c: Ctx, [x, y]: Pt) {
  box(c, x + 0.2, y + 0.2, 0, 0.12, 0.12, 30, '#3d4256'); box(c, x + 0.05, y + 0.05, 0, 0.4, 0.4, 2, '#3d4256');
  box(c, x - 0.1, y - 0.1, 30, 0.7, 0.7, 3, '#e8d5b5');
  box(c, x + 0.05, y + 0.1, 33, 0.14, 0.14, 4, '#fff'); box(c, x + 0.35, y + 0.3, 33, 0.14, 0.14, 4, '#ef476f');
}

interface Seat { character: Character; anim: AnimName; label: string | null; emote: string | null; seated: boolean }

/** Mesa, monitor e cadeira de uma estação; quem está sentado aparece na cadeira. */
function station(c: Ctx, [sx, sy]: Pt, who: Seat, t: number, k: number) {
  for (const [lx, ly] of [[0.1, 0.1], [2.05, 0.1], [0.1, 1.0], [2.05, 1.0]] as const) box(c, sx + lx, sy + ly, 0, 0.14, 0.14, 24, '#3d4256');
  box(c, sx, sy, 24, 2.3, 1.2, 4, '#e8d5b5');
  // Gaveteiro e luminária: cada estação é um posto completo.
  box(c, sx + 1.75, sy + 0.2, 0, 0.45, 0.8, 20, '#9aa3b5');
  box(c, sx + 0.12, sy + 0.2, 28, 0.06, 0.06, 18, '#333842'); box(c, sx + 0.05, sy + 0.15, 44, 0.25, 0.25, 5, '#f2b134');
  // Monitor com código rolando enquanto a pessoa trabalha.
  box(c, sx + 0.85, sy + 0.25, 28, 0.16, 0.12, 8, '#2d3142');
  box(c, sx + 0.4, sy + 0.2, 34, 1.1, 0.12, 22, '#14161f');
  const y = sy + 0.33;
  const busy = who.seated && (who.anim === 'type' || who.anim === 'incident');
  const off = !who.seated && who.anim === 'sleep';
  poly(c, [iso(sx + 0.47, y, 36), iso(sx + 1.43, y, 36), iso(sx + 1.43, y, 54), iso(sx + 0.47, y, 54)], who.anim === 'incident' ? '#4a1220' : off ? '#0c0e16' : '#10243a');
  if (!off) for (let i = 0; i < 5; i++) {
    const roll = busy ? Math.floor(t * 5 + k) : k;
    const len = (((i + roll) * 37) % 10) / 14 + 0.15;
    const from = sx + 0.53 + ((i + roll) % 3) * 0.07;
    const zz = 51 - i * 3;
    poly(c, [iso(from, y, zz), iso(Math.min(sx + 1.37, from + len * 0.7), y, zz), iso(Math.min(sx + 1.37, from + len * 0.7), y, zz + 1.5), iso(from, y, zz + 1.5)],
      who.anim === 'incident' ? '#ff6b6b' : ['#7ee787', '#79c0ff', '#ffd166'][(i + roll) % 3]!);
  }
  box(c, sx + 0.6, sy + 0.75, 28, 0.7, 0.28, 1.5, '#3a3f52'); box(c, sx + 1.75, sy + 0.4, 28, 0.2, 0.2, 5, ['#fff', '#ef476f', '#ffd166', '#4cc9f0'][k % 4]!);
  // Cadeira (assento, encosto) e a pessoa.
  box(c, sx + 1.05, sy + 1.8, 0, 0.12, 0.12, 12, '#333'); box(c, sx + 0.8, sy + 1.55, 11, 0.7, 0.65, 4, '#2f6f8f');
  box(c, sx + 0.6, sy + 1.6, 13, 0.14, 0.55, 22, '#2f6f8f');
  if (who.seated) {
    const [x, yy] = iso(sx + 1.3, sy + 1.75, 5);
    drawCharacter(c, who.character, who.anim, t + k, x, yy, 1);
    if (who.label) nameTag(c, x, yy, who.label, who.emote, t);
  }
}

export function drawCowork(c: Ctx, v: SceneView, t: number, hover: Hotspot | null) {
  const hour = v.minuteOfDay / 60;
  const l = coworkLayout(peopleIn(v));
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  c.imageSmoothingEnabled = false;
  c.setTransform(l.scale, 0, 0, l.scale, l.offset[0], l.offset[1]);
  room(c, v, l, t, hour);
  commons(c, t);
  // Você na primeira estação; cada colega na sala ganha a próxima.
  const mineSeated = ['type', 'work', 'study', 'incident', 'idle', 'tired'].includes(v.anim);
  const seats: Seat[] = [{ character: v.character, anim: v.anim, label: null, emote: null, seated: mineSeated }];
  for (const g of (v.colleagues ?? []).slice(0, 3)) {
    const anim = SEATED[g.activity];
    seats.push({ character: g.character, anim: g.emote === '🎉' ? 'celebrate' : anim ?? 'coffee', label: g.label, emote: g.emote, seated: !!anim && g.emote !== '🎉' });
  }
  // Fundo para a frente: fileira de trás, mesa do café, fileira da frente, sofá e planta.
  seats.slice(0, 2).forEach((s, i) => station(c, l.stations[i]!, s, t, i));
  // Colega comemorando fica de pé ao lado da própria mesa; quem está de pausa vai para a mesa do café.
  const standing = seats.map((s, i) => ({ s, i })).filter(({ s, i }) => !s.seated && (i > 0 || s.anim === 'coffee'));
  const party = standing.filter(({ s }) => s.anim === 'celebrate');
  const pause = standing.filter(({ s }) => s.anim !== 'celebrate').slice(0, l.coffeeSpots.length);
  const stand = (s: Seat, k: number, [x, y]: Pt, facing: 1 | -1) => { drawCharacter(c, s.character, s.anim, t + k, x, y, facing); if (s.label) nameTag(c, x, y, s.label, s.emote, t); };
  party.forEach(({ s, i }) => stand(s, i, iso(l.stations[i]![0] + 2.6, l.stations[i]![1] + 1.6), -1));
  pause.forEach(({ s, i }, n) => { if (n === 0) stand(s, i, iso(...l.coffeeSpots[0]!.at), l.coffeeSpots[0]!.facing); });
  bistro(c, l.bistro);
  pause.forEach(({ s, i }, n) => { if (n > 0) stand(s, i, iso(...l.coffeeSpots[n]!.at), l.coffeeSpots[n]!.facing); });
  seats.slice(2).forEach((s, i) => station(c, l.stations[i + 2]!, s, t, i + 2));
  sofa(c, v.equipment.includes('cat') ? t : undefined);
  if (v.anim === 'sleep' || v.anim === 'rest') { const [x, y] = iso(1.1, 6.1, 13); drawCharacter(c, v.character, v.anim, t, x, y, 1); }
  else if (!mineSeated && v.anim !== 'coffee') {
    // Andando pela sala (lazer etc.): vai e volta pelo corredor na frente da primeira fileira.
    const k = (t * 0.12) % 2; const p = k < 1 ? k : 2 - k;
    const [x, y] = iso(LEFT + p * (l.width - LEFT - 3), 3.4);
    drawCharacter(c, v.character, v.anim === 'walk' || v.anim === 'celebrate' ? v.anim : 'walk', t, x, y, k < 1 ? 1 : -1);
  }
  plant(c, t, officeStage(v.level), v.watered, l.plant);
  if (v.progress !== null) {
    const [x, y] = iso(l.stations[0]![0] + 1.4, l.stations[0]![1] + 1.55, 78);
    rect(c, x - 22, y - 2, 44, 7, '#1b1530'); rect(c, x - 20, y, Math.round(40 * Math.min(1, v.progress)), 3, '#7ee787');
  }
  // Luz da noite: a camada cobre o canvas inteiro, então as luzes vão para coordenadas de tela.
  c.setTransform(1, 0, 0, 1, 0, 0);
  const dark = darkness(hour);
  if (dark > 0) {
    const screen = ([x, y]: Pt): Pt => [x * l.scale + l.offset[0], y * l.scale + l.offset[1]];
    const lights: [Pt, number, number][] = [[iso(0, 3.6, 70), 55, 0.4], [iso(3, 0, 100), 70, 0.35], [iso(l.width - 3, 0, 100), 70, 0.35]];
    seats.forEach((s, i) => { if (s.anim !== 'sleep') lights.push([iso(l.stations[i]![0] + 0.95, l.stations[i]![1] + 0.6, 42), 70, 0.8]); });
    nightShade(c, dark, lights.map(([p, r, power]) => [screen(p), r * l.scale, power]));
  }
  const h = l.hotspots.find((a) => a.id === hover);
  if (h) {
    c.setTransform(l.scale, 0, 0, l.scale, l.offset[0], l.offset[1]);
    c.strokeStyle = '#ffe27a'; c.lineWidth = 1; c.setLineDash([4, 3]); c.lineDashOffset = -t * 10;
    c.strokeRect(Math.round(h.x) - 1.5, Math.round(h.y) - 1.5, Math.round(h.w) + 3, Math.round(h.h) + 3); c.setLineDash([]);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
}
