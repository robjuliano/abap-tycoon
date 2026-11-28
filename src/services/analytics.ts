import type { Difficulty } from '../types';

/**
 * Estatísticas anônimas (ver scripts/analytics.mjs): sem cookies, sem terceiros, só contagens por dia.
 * Não envia nada aberto como arquivo local, com "Não rastrear"/GPC ligado ou se o jogador desligou em Configurações.
 */
export type TrackEvent =
  | { kind: 'open'; mobile: boolean; lang: 'pt' | 'en' }
  | { kind: 'new'; difficulty: Difficulty; tutorial: boolean }
  | { kind: 'level'; level: number }
  | { kind: 'play' }
  | { kind: 'support' };

let enabled = true;
export function setAnalyticsEnabled(on: boolean) { enabled = on; }

function browserOptOut(): boolean {
  if (typeof navigator === 'undefined') return true;
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || n.doNotTrack === '1';
}

export function track(event: TrackEvent) {
  if (!enabled || typeof location === 'undefined' || !location.protocol.startsWith('http') || browserOptOut()) return;
  try {
    void fetch('/api/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(event), keepalive: true }).catch(() => {});
  } catch { /* sem rede: ignora */ }
}

/** A cada 5 minutos de jogo com a aba visível e o tempo correndo, conta 5 minutos jogados. */
export function startPlayClock(playing: () => boolean) {
  setInterval(() => {
    if (document.visibilityState === 'visible' && playing()) track({ kind: 'play' });
  }, 5 * 60 * 1000);
}
