import type { ReactNode } from 'react';
import { LuX } from 'react-icons/lu';
import { useI18n } from '../i18n';

export function Button({ children, onClick, disabled, kind = 'primary', title, className = '' }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; kind?: 'primary' | 'ghost' | 'danger' | 'good'; title?: string; className?: string;
}) {
  return <button type="button" className={`btn btn-${kind} ${className}`} onClick={onClick} disabled={disabled} title={title}>{children}</button>;
}
export function Bar({ value, color, label }: { value: number; color: string; label?: string }) {
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}
export function Modal({ title, icon, children, onClose, wide }: { title: string; icon?: ReactNode; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  const { tr } = useI18n();
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <h2 className="flex items-center gap-2">{icon}{title}</h2>
          {onClose && <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label={tr(['Fechar', 'Close'])}><LuX /></button>}
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
}
