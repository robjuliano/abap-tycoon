/** Primitivas isométricas. Coordenadas em "tiles": x → direita-baixo, y → esquerda-baixo, z → pixels. */
export const W = 400;
export const H = 290;
export const TW = 36;
export const TH = 18;
export const ORIGIN = { x: W / 2, y: 100 };
export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];
export const iso = (x: number, y: number, z = 0): Pt => [ORIGIN.x + ((x - y) * TW) / 2, ORIGIN.y + ((x + y) * TH) / 2 - z];

export function poly(c: Ctx, points: Pt[], fill: string) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x), Math.round(y))));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
export function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 + amount))));
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
}
/** Bloco de largura w (eixo x), profundidade d (eixo y) e altura h. */
export function box(c: Ctx, x: number, y: number, z: number, w: number, d: number, h: number, color: string) {
  poly(c, [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x, y + d, z + h)], shade(color, -0.12));
  poly(c, [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, y + d, z + h), iso(x + w, y, z + h)], shade(color, -0.3));
  poly(c, [iso(x, y, z + h), iso(x + w, y, z + h), iso(x + w, y + d, z + h), iso(x, y + d, z + h)], shade(color, 0.08));
}
/** Retângulo preso à parede do fundo à esquerda (x = 0) ou à direita (y = 0). */
export function onWall(c: Ctx, wall: 'left' | 'right', from: number, len: number, z: number, h: number, color: string) {
  const p = (t: number, zz: number) => (wall === 'left' ? iso(0, t, zz) : iso(t, 0, zz));
  poly(c, [p(from, z), p(from + len, z), p(from + len, z + h), p(from, z + h)], color);
}
export const rect = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};
