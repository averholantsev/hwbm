import type { Letter } from '../game/types';
import { SUSPENSE_SECONDS } from '../game/prizes';
import { cn } from '../utils/cn';

/** Кольцо с крупной цифрой: 5 секунд интриги после финального ответа. */
export function Countdown({ left, letter }: { left: number; letter: Letter | null }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const progress = (SUSPENSE_SECONDS - left) / SUSPENSE_SECONDS;

  return (
    <div className="flex items-center justify-center gap-5 sm:gap-7">
      <div className="relative h-24 w-24 sm:h-28 sm:w-28" role="timer" aria-live="assertive" aria-label={`Осталось ${left} ${plural(left)}`}>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#ffb324"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * progress}
            className="transition-[stroke-dashoffset] duration-1000 ease-linear"
          />
        </svg>
        <div
          key={left}
          className={cn('absolute inset-0 flex animate-pop items-center justify-center text-5xl font-bold tabular-nums', left <= 2 ? 'text-lose-300' : 'text-gold-300')}
        >
          {left}
        </div>
      </div>
      <div className="max-w-xs">
        <div className="text-lg sm:text-xl font-semibold text-gold-300">Финальный ответ — «{letter}»</div>
        <div className="mt-1 text-sm sm:text-base text-ice-200">Итак… правильный ли это ответ?</div>
      </div>
    </div>
  );
}

/** Таймер на размышление (если включён в настройках). */
export function ClockBadge({ left, total }: { left: number; total: number | null }) {
  const urgent = left <= 5;
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const progress = total ? Math.max(0, Math.min(1, left / total)) : 0;
  return (
    <div
      className={cn(
        'relative flex h-10 w-10 items-center justify-center rounded-full border bg-night-900/70 sm:h-12 sm:w-12',
        urgent ? 'border-lose-400 text-lose-300' : 'border-ice-200/50 text-ice-100',
      )}
      role="timer"
      aria-label={`На размышление осталось ${left} ${plural(left)}`}
    >
      <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full -rotate-90">
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke={urgent ? '#ff3b3b' : '#ffb324'}
          strokeWidth="2.5"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className={cn('text-sm font-bold tabular-nums', urgent && 'animate-pulse')}>{left}</span>
    </div>
  );
}

function plural(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'секунда';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'секунды';
  return 'секунд';
}
