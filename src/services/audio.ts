/** Todo o áudio é sintetizado com WebAudio: original, sem arquivos externos. */
import type { Sfx } from '../types';

interface Volumes { music: number; sfx: number; ambience: number }
let ctx: AudioContext | null = null;
let buses: Record<keyof Volumes, GainNode> | null = null;
let volumes: Volumes = { music: 0.35, sfx: 0.6, ambience: 0.3 };
let timer: number | undefined;
let beat = 0;
let noise: AudioBuffer;

function tone(bus: keyof Volumes, freq: number, at: number, length: number, gain: number, type: OscillatorType = 'sine') {
  if (!ctx || !buses) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(buses[bus]);
  o.start(at);
  o.stop(at + length + 0.05);
}
function burst(bus: keyof Volumes, at: number, length: number, gain: number, freq: number) {
  if (!ctx || !buses) return;
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = noise;
  f.type = 'bandpass';
  f.frequency.value = freq;
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(f).connect(g).connect(buses[bus]);
  src.start(at, Math.random() * 0.5, length);
}
const hz = (semitones: number) => 220 * 2 ** (semitones / 12);
// Progressão original: Am7 – Fmaj7 – Cmaj7 – G6.
const CHORDS = [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 7]];
const MELODY = [12, 15, 19, 17, 15, 10, 12, 7];
function loop() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.05;
  const chord = CHORDS[Math.floor(beat / 8) % 4]!;
  if (beat % 8 === 0) {
    chord.forEach((n) => tone('music', hz(n), t, 4.4, 0.045, 'triangle'));
    tone('music', hz(chord[0]! - 12), t, 3.5, 0.1);
  }
  if (beat % 2 === 0 && Math.random() < 0.55) tone('music', hz(MELODY[Math.floor(Math.random() * MELODY.length)]!), t, 0.7, 0.04);
  if (beat % 2 === 1) burst('music', t, 0.04, 0.04, 7000);
  // Ambiente: chiado suave do escritório e um passarinho ocasional.
  if (beat % 4 === 0) burst('ambience', t, 0.9, 0.05, 300);
  if (Math.random() < 0.04) [0, 0.12, 0.2].forEach((d) => tone('ambience', 2200 + Math.random() * 900, t + d, 0.09, 0.03));
  beat++;
}
const JINGLES: Record<Sfx, [number[], number, OscillatorType]> = {
  notify: [[19, 24], 0.09, 'sine'], buy: [[12, 19, 24], 0.06, 'square'], promo: [[12, 16, 19, 24, 28], 0.12, 'triangle'],
  error: [[-5, -11], 0.15, 'sawtooth'], achievement: [[19, 23, 26, 31], 0.08, 'triangle'], success: [[12, 19], 0.1, 'triangle'],
};
export const audio = {
  /** Deve ser chamado a partir de um gesto do usuário (política de autoplay). */
  unlock() {
    if (ctx) { void ctx.resume(); return; }
    try {
      ctx = new AudioContext();
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const make = (v: number) => { const g = ctx!.createGain(); g.gain.value = v; g.connect(ctx!.destination); return g; };
      buses = { music: make(volumes.music), sfx: make(volumes.sfx), ambience: make(volumes.ambience) };
      timer = window.setInterval(() => { if (!document.hidden) loop(); }, 500);
    } catch { ctx = null; window.clearInterval(timer); }
  },
  setVolumes(v: Volumes) {
    volumes = v;
    if (buses) for (const k of ['music', 'sfx', 'ambience'] as const) buses[k].gain.value = v[k];
  },
  play(name: Sfx) {
    if (!ctx) return;
    const [notes, gap, type] = JINGLES[name];
    notes.forEach((n, i) => tone('sfx', hz(n), ctx!.currentTime + i * gap, 0.25, type === 'sine' || type === 'triangle' ? 0.2 : 0.07, type));
  },
  key() { if (ctx) burst('sfx', ctx.currentTime, 0.025, 0.12, 2500 + Math.random() * 2000); },
};
