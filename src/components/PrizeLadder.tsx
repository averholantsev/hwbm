import { useEffect, useRef } from 'react';
import { cn } from '../utils/cn';
import { PRIZES, formatRub, isMilestone } from '../game/prizes';

type RungStatus = 'passed' | 'current' | 'upcoming';

function rungStatus(index: number, current: number): RungStatus {
  if (index < current) return 'passed';
  if (index === current) return 'current';
  return 'upcoming';
}

function Rung({ index, status, highlighted = false }: { index: number; status: RungStatus; highlighted?: boolean }) {
  const milestone = isMilestone(index);
  return (
    <div className="rung-wrap h-7">
      <div
        className={cn(
          'rung rung--left text-[13px] tracking-wide',
          status === 'current' && 'rung--current',
          status === 'passed' && 'rung--passed',
          milestone && 'rung--milestone',
          status !== 'passed' && !milestone && 'text-ice-100',
          milestone && 'font-semibold',
        )}
      >
        <div className="rung__fill" aria-hidden />
        <div className="relative z-10 flex h-full items-center pl-5 pr-3">
          <span className="w-6 text-[11px] opacity-70 tabular-nums">{index + 1}</span>
          <span className={cn('flex-1', highlighted && 'text-white')}>{formatRub(PRIZES[index] ?? 0)}</span>
          {milestone && (
            <span className="text-[9px] uppercase tracking-[0.18em] text-white/85" title="Несгораемая сумма">
              несгор.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/** Вертикальная лестница призов (десктоп): 3 000 000 ₽ сверху, текущая сумма подсвечена золотом. */
export function PrizeLadder({ current }: { current: number }) {
  return (
    <ol className="flex w-full flex-col-reverse gap-[5px]" aria-label="Денежное дерево">
      {PRIZES.map((_, index) => (
        <li key={index} className="flex flex-col gap-[5px]">
          <Rung index={index} status={rungStatus(index, current)} />
          {/* Белая разделительная линия над несгораемыми суммами */}
          {isMilestone(index) && index < PRIZES.length - 1 && <div className="mt-0.5 h-px w-full bg-white/70" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

/** Горизонтальная лента призов для узких экранов; автоматически прокручивается к текущей сумме. */
export function PrizeStrip({ current }: { current: number }) {
  const stripRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    const chip = currentRef.current;
    if (!strip || !chip) return;
    // Крутим только саму ленту, а не окно (scrollIntoView дёргал бы и страницу)
    strip.scrollTo({ left: chip.offsetLeft - strip.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
  }, [current]);

  const order = PRIZES.map((_, i) => i).reverse();

  return (
    <div
      ref={stripRef}
      className="flex gap-1.5 overflow-x-auto pb-1.5 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
      aria-label="Денежное дерево"
    >
      {order.map((index) => {
        const status = rungStatus(index, current);
        const milestone = isMilestone(index);
        return (
          <div
            key={index}
            ref={status === 'current' ? currentRef : undefined}
            className={cn(
              'flex-none rounded-md border px-2.5 py-1 text-xs tabular-nums tracking-wide',
              status === 'current' && 'border-gold-200 bg-gradient-to-b from-gold-300 to-gold-500 font-semibold text-night-950 shadow-[0_0_14px_rgba(255,190,60,0.7)]',
              status === 'passed' && 'border-slate-500/40 bg-slate-700/40 text-slate-300',
              status === 'upcoming' && !milestone && 'border-ice-200/40 bg-royal-700/60 text-ice-100',
              status === 'upcoming' && milestone && 'border-white bg-royal-600/80 font-semibold text-white',
            )}
          >
            <span className="opacity-60">{index + 1}</span> {formatRub(PRIZES[index] ?? 0)}
          </div>
        );
      })}
    </div>
  );
}
