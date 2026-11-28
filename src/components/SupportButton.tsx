import { LuHeart } from 'react-icons/lu';
import { SUPPORT_URL } from '../config/links';
import { useI18n } from '../i18n';
import { track } from '../services/analytics';

/** Botão "Apoie o jogo": abre a página de apoio em outra aba. Nunca interrompe a partida. */
export function SupportButton({ className = '' }: { className?: string }) {
  const { tr } = useI18n();
  return (
    <a className={`btn btn-ghost btn-support ${className}`} href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" onClick={() => track({ kind: 'support' })}>
      <LuHeart /> {tr(['Apoie o jogo', 'Support the game'])}
    </a>
  );
}
