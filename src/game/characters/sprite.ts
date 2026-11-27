import type { AnimName, Character } from '../../types';
import { rect, shade, type Ctx } from '../objects/iso';

export const SKINS = ['#f6d3b0', '#e6b08a', '#c98c63', '#9a6544', '#6b432d'];
export const HAIRS = ['#2b1d16', '#6b3f22', '#c9913f', '#d65a31', '#8b8f9e', '#6c4ab6'];
export const SHIRTS = ['#3fb8af', '#e86a5c', '#f2b134', '#5b7cfa', '#8e5bd6', '#4c9a5a'];
export const HAIR_STYLES = 4;

/** Personagem em pixel art desenhado por código. (x, y) é o ponto entre os pés. */
export function drawCharacter(c: Ctx, look: Character, anim: AnimName, t: number, x: number, y: number, facing: 1 | -1 = 1) {
  const skin = SKINS[look.skin] ?? SKINS[0]!;
  const hair = HAIRS[look.hair] ?? HAIRS[0]!;
  const shirt = SHIRTS[look.shirt] ?? SHIRTS[0]!;
  const seated = anim === 'type' || anim === 'work' || anim === 'study' || anim === 'incident' || anim === 'idle' || anim === 'tired';
  const f = Math.floor(t * 8);
  const walking = anim === 'walk';
  const jump = anim === 'celebrate' ? Math.abs(Math.sin(t * 7)) * 7 : 0;
  const shake = anim === 'incident' ? (f % 2) - 0.5 : 0;
  const slump = anim === 'tired' ? 3 : 0;
  const breathe = Math.sin(t * 2.2) > 0.4 ? 1 : 0;
  c.save();
  c.translate(Math.round(x + shake * 2), Math.round(y - jump));
  c.scale(facing, 1);
  const px = (dx: number, dy: number, w: number, h: number, color: string) => rect(c, dx, dy, w, h, color);

  if (anim === 'sleep' || anim === 'rest') { // deitado no sofá
    px(-17, -7, 20, 7, shirt); px(3, -6, 14, 6, '#35415e'); px(17, -6, 3, 6, '#222');
    px(-27, -12, 11, 11, skin); px(-28, -14, 13, 5, hair); px(-28, -10, 3, 6, hair);
    px(-22, -7, 3, 1, '#222');
    if (anim === 'rest') px(-14, -9 - breathe, 8, 3, skin);
    else for (let i = 0; i < 3; i++) {
      const k = (t * 0.6 + i / 3) % 1;
      c.fillStyle = `rgba(230,240,255,${1 - k})`;
      c.save(); c.translate(-18 + k * 16, -18 - k * 22); c.scale(facing, 1); c.font = `bold ${6 + k * 6}px monospace`; c.fillText('z', 0, 0); c.restore();
    }
    c.restore();
    return;
  }
  // Pernas.
  const step = walking ? (f % 4 < 2 ? 2 : -2) : 0;
  if (seated) { px(-6, -11, 12, 5, '#35415e'); px(1, -7, 4, 7, '#2b3550'); px(-6, -7, 4, 7, '#35415e'); px(-7, -2, 5, 2, '#1d2030'); px(1, -2, 6, 2, '#1d2030'); }
  else { px(-5 + step, -11, 4, 10, '#35415e'); px(1 - step, -11, 4, 10, '#2b3550'); px(-6 + step, -2, 6, 2, '#1d2030'); px(1 - step, -2, 6, 2, '#1d2030'); }
  // Tronco.
  const top = -24 + slump - (seated ? 0 : 1);
  px(-7, top, 14, 14 - slump, shirt); px(4, top, 3, 14 - slump, shade(shirt, -0.2)); px(-3, top, 6, 2, shade(shirt, 0.25));
  // Braços conforme a ação.
  const tap = f % 2;
  if (anim === 'celebrate') { px(-11, top - 9, 4, 11, shirt); px(7, top - 9, 4, 11, shirt); px(-11, top - 12, 4, 3, skin); px(7, top - 12, 4, 3, skin); }
  else if (anim === 'type' || anim === 'incident') { px(5, top + 4 + tap, 9, 3, shirt); px(13, top + 4 + tap, 3, 3, skin); px(1, top + 7 - tap, 9, 3, shade(shirt, -0.1)); px(10, top + 7 - tap, 3, 3, skin); }
  else if (anim === 'work') { px(5, top + 5, 8, 3, shirt); px(12, top + 5, 3, 3, skin); px(-1, top - 1 + (Math.floor(t * 2) % 2), 4, 4, skin); px(-8, top + 3, 3, 8, shirt); }
  else if (anim === 'study') { px(2, top + 6, 8, 3, shirt); px(8, top + 2, 10, 8, '#f4ead5'); px(12, top + 2, 1, 8, '#b9985a'); px(Math.floor(t) % 2 ? 9 : 14, top + 4, 3, 1, '#667'); px(7, top + 7, 3, 3, skin); }
  else if (anim === 'coffee') { const sip = Math.sin(t * 3) > 0.3 ? -5 : 0; px(4, top + 4 + sip, 7, 3, shirt); px(10, top + 2 + sip, 5, 6, '#fff'); px(15, top + 4 + sip, 2, 2, '#fff'); px(-9, top + 2, 3, 9, shirt); if (!sip) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(11, top - 3 - (f % 4), 1, 3); c.fillRect(13, top - 5 - ((f + 2) % 4), 1, 3); } }
  else { px(-10, top + 2, 3, 10 - step, shirt); px(7, top + 2, 3, 10 + step, shade(shirt, -0.15)); px(-10, top + 12 - step, 3, 2, skin); px(7, top + 12 + step, 3, 2, skin); }
  // Cabeça.
  const hy = top - 13 + slump + (anim === 'idle' ? breathe : 0);
  px(-6, hy, 13, 13, skin); px(-1, hy + 13, 4, 1, shade(skin, -0.2));
  const blink = t % 3.4 < 0.12 || anim === 'tired';
  px(1, hy + 6, 2, blink ? 1 : 2, '#1d1a20'); px(5, hy + 6, 2, blink ? 1 : 2, '#1d1a20');
  px(2, hy + 10, anim === 'celebrate' ? 4 : 3, anim === 'celebrate' ? 2 : 1, '#8a4a45');
  const s = look.hairStyle % HAIR_STYLES;
  px(-7, hy - 2, 15, 5, hair); px(-7, hy + 3, 4, 5, hair);
  if (s === 1) { px(-8, hy + 3, 4, 14, hair); px(6, hy + 2, 3, 3, hair); }
  if (s === 2) { px(-5, hy - 6, 11, 4, hair); px(-2, hy - 8, 6, 2, hair); }
  if (s === 3) { px(-9, hy - 4, 18, 6, hair); px(-9, hy + 2, 5, 8, hair); }
  c.restore();
  // Marcadores sobre a cabeça (sem espelhamento).
  const head = y - 50 - jump;
  if (anim === 'incident') { rect(c, x - 2, head - 8 - (f % 2), 4, 8, '#ff5a5a'); rect(c, x - 2, head + 2 - (f % 2), 4, 3, '#ff5a5a'); }
  if (anim === 'tired') { const k = (t * 0.9) % 1; rect(c, x + 9, head + 8 + k * 9, 2, 4, '#8fd3ff'); }
  if (anim === 'celebrate') for (let i = 0; i < 18; i++) {
    const k = (t * 0.7 + i * 0.137) % 1;
    rect(c, x - 34 + ((i * 37) % 68), head - 20 + k * 48, 2, 3, ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0'][i % 4]!);
  }
}
