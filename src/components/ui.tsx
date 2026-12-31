import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

type IconProps = { className?: string };

export function AudienceIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="8" cy="8" r="2.6" />
      <circle cx="16" cy="8" r="2.6" />
      <path d="M3 19c0-3 2.2-5 5-5s5 2 5 5" />
      <path d="M13.5 14.4c.7-.3 1.6-.4 2.5-.4 2.8 0 5 2 5 5" />
    </svg>
  );
}

export function PhoneIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M5 4h4l1.5 4.5-2.2 1.6a11 11 0 0 0 5.6 5.6l1.6-2.2L20 15v4a1 1 0 0 1-1 1C10.6 20 4 13.4 4 5a1 1 0 0 1 1-1z" />
    </svg>
  );
}

export function SoundOnIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      <path d="M16 9a4 4 0 0 1 0 6" />
      <path d="M18.5 6.5a8 8 0 0 1 0 11" />
    </svg>
  );
}

export function SoundOffIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      <path d="M17 9l4 6M21 9l-4 6" />
    </svg>
  );
}

export function SnowflakeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" className={className} aria-hidden>
      <path d="M12 2v20M4 6l16 12M20 6L4 18" />
      <path d="M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2" />
    </svg>
  );
}

export function FiftyFiftyIcon({ className }: IconProps) {
  // Четыре плашки-варианта, две из них погашены — так работает «50:50»
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <rect x="2" y="4" width="20" height="6" rx="2" fill="currentColor" />
      <rect x="2" y="14" width="20" height="6" rx="2" fill="currentColor" />
      <rect x="12" y="4" width="10" height="6" rx="2" fill="#0c1b5e" />
      <rect x="2" y="14" width="10" height="6" rx="2" fill="#0c1b5e" />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2.5M9 2h6" />
    </svg>
  );
}

interface LifelineButtonProps {
  label: string;
  short: string;
  icon: ReactNode;
  used: boolean;
  disabled: boolean;
  onClick: () => void;
  /** Использованную подсказку можно нажать, чтобы снова посмотреть результат */
  reviewable?: boolean;
}

export function LifelineButton({ label, short, icon, used, disabled, onClick, reviewable = false }: LifelineButtonProps) {
  // Использованная подсказка гаснет; исключением та, чей результат можно посмотреть снова (зал, звонок)
  const inactive = (disabled || used) && !reviewable;
  return (
    <button
      type="button"
      className="lifeline flex h-11 items-center text-sm font-semibold tracking-wide text-ice-100 lg:h-12 lg:text-[15px]"
      disabled={inactive}
      onClick={onClick}
      title={used ? (reviewable ? 'Показать результат ещё раз' : 'Подсказка уже использована') : label}
      aria-label={label}
    >
      <span className="lifeline__fill" aria-hidden />
      <span className="relative z-10 flex items-center gap-2 px-3.5 sm:px-5 xl:px-7">
        <span className="h-5 w-5">{icon}</span>
        <span className="hidden sm:inline">{label}</span>
        <span className="sm:hidden">{short}</span>
      </span>
      {used && !reviewable && (
        <span className="lifeline__strike" aria-hidden>
          ✕
        </span>
      )}
    </button>
  );
}

/** Кнопка вкл/выкл звука. */
export function MuteButton({ muted, onClick, className }: { muted: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      className={cn('btn btn-ghost !px-3', className)}
      onClick={onClick}
      aria-pressed={muted}
      title={muted ? 'Включить звук (M)' : 'Выключить звук (M)'}
    >
      {muted ? <SoundOffIcon className="h-5 w-5" /> : <SoundOnIcon className="h-5 w-5" />}
      <span className="hidden min-[1400px]:inline text-sm">{muted ? 'Звук выкл' : 'Звук'}</span>
    </button>
  );
}
