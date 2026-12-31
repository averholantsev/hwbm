import type { CSSProperties } from 'react';
import { cn } from '../utils/cn';
import type { Letter } from '../game/types';
import { formatRub, isMilestone } from '../game/prizes';

/**
 * Шестиугольная плашка вопроса с тонкой светлой обводкой и «хвостами» к краям экрана.
 * Вертикальные отступы задаём на внутреннем контейнере: у `.hex` стоит padding: 0,
 * и утилиты py-* на самой плашке не срабатывают.
 */
export function QuestionPlaque({
  number,
  prize,
  text,
}: {
  number: number;
  prize: number;
  text: string;
}) {
  return (
    <div
      className="hex-wrap hex-wrap--tail-left hex-wrap--tail-right"
      style={{ '--tail': 'clamp(20px, 14vw, 220px)' } as CSSProperties}
    >
      <div className="hex hex--both question-plaque">
        <span className="hex__fill" aria-hidden />
        <div className="relative z-10 px-10 lg:px-14 py-3 lg:py-4 text-center">
          <div className="text-[11px] lg:text-xs tracking-[0.28em] uppercase text-gold-300 font-medium">
            Вопрос {number} · {formatRub(prize)}
            {isMilestone(number - 1) && <span className="ml-2 text-ice-100">· несгораемая сумма</span>}
          </div>
          <p className="mt-1 text-lg lg:text-[1.45rem] font-medium leading-snug text-ice-100">{text}</p>
        </div>
      </div>
    </div>
  );
}

export type AnswerVisualState = 'idle' | 'selected' | 'locked' | 'correct' | 'wrong' | 'dim' | 'hidden';

interface AnswerButtonProps {
  letter: Letter;
  text: string;
  side: 'left' | 'right';
  visual: AnswerVisualState;
  poll?: number;
  disabled: boolean;
  onClick: (letter: Letter) => void;
}

export function AnswerButton({ letter, text, side, visual, poll, disabled, onClick }: AnswerButtonProps) {
  const hidden = visual === 'hidden';
  const interactive = !disabled && !hidden;
  return (
    <div
      className={cn('hex-wrap flex min-h-12 sm:min-h-16 lg:min-h-[72px]', side === 'left' ? 'hex-wrap--tail-left' : 'hex-wrap--tail-right')}
      style={{ '--tail': 'clamp(12px, 6vw, 110px)' } as CSSProperties}
    >
      <button
        type="button"
        className={cn('hex answer', side === 'left' ? 'hex--left' : 'hex--right', `answer--${visual}`)}
        disabled={!interactive}
        aria-pressed={visual === 'selected' || visual === 'locked'}
        aria-label={`Вариант ${letter}: ${text}`}
        onClick={() => onClick(letter)}
      >
        <span className="hex__fill" aria-hidden />
        <span className="relative z-10 flex w-full items-center gap-2.5 px-6 lg:px-9 py-3">
          {hidden ? (
            <span className="text-lg font-bold text-ice-300/60">—</span>
          ) : (
            <>
              <span className="diamond bg-gold-300/90" aria-hidden />
              <span className="answer__letter text-lg lg:text-2xl w-6 lg:w-7 flex-none">{letter}:</span>
              <span className="answer__text text-[0.95rem] sm:text-lg lg:text-[1.2rem] font-medium min-w-0">{text}</span>
              {poll !== undefined && (
                <span className="answer__poll rounded bg-night-950/50 px-1.5 py-0.5 tabular-nums" title="Голоса зала">
                  {poll}%
                </span>
              )}
            </>
          )}
        </span>
      </button>
    </div>
  );
}
