import { useStore } from '../store/game-store';
import type { L, Lang } from '../types';

export const pickLang = (lang: Lang, text: L) => text[lang === 'pt' ? 0 : 1];
/** `tr(['Olá', 'Hello'])` devolve o texto no idioma atual. */
export function useI18n() {
  const { lang } = useStore().settings;
  const tr = (text: L) => pickLang(lang, text);
  const money = (v: number) => `${v < 0 ? '−' : ''}R$ ${Math.abs(Math.round(v)).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en-US')}`;
  return { lang, tr, money };
}
