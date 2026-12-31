import type { CSSProperties } from 'react';
import { formatRub, PRIZES, QUESTION_COUNT, TOP_PRIZE } from '../game/prizes';
import type { GameActions } from '../game/useGame';
import type { GameState } from '../game/reducer';
import { PrizeLadder } from './PrizeLadder';
import { MuteButton } from './ui';
import { cn } from '../utils/cn';

type Outcome = {
  emoji: string;
  title: string;
  subtitle: string;
  tone: 'win' | 'lose' | 'walk';
};

function outcomeFor(state: GameState): Outcome {
  if (state.status === 'won') {
    return {
      emoji: '🏆',
      title: 'Три миллиона — ваши!',
      subtitle: 'Вы ответили на все 15 вопросов. С Новым годом, чемпион!',
      tone: 'win',
    };
  }
  if (state.status === 'lost') {
    return state.finalWin > 0
      ? {
          emoji: '🎄',
          title: 'Увы, это неверный ответ',
          subtitle: `Но несгораемая сумма ${formatRub(state.finalWin)} остаётся с вами.`,
          tone: 'lose',
        }
      : {
          emoji: '💔',
          title: 'Увы, это неверный ответ',
          subtitle: 'В этот раз без выигрыша — зато был красивый порыв!',
          tone: 'lose',
        };
  }
  return {
    emoji: state.timedOut ? '⏰' : '💰',
    title: state.timedOut ? 'Время вышло!' : 'Вы забрали деньги',
    subtitle: state.timedOut
      ? 'Часы остановились, и вы уходите с суммой за предыдущий вопрос.'
      : 'Разумное решение. Иногда лучше уйти с деньгами, чем рискнуть всем.',
    tone: 'walk',
  };
}

export function ResultScreen({ state, muted, actions }: { state: GameState; muted: boolean; actions: GameActions }) {
  const outcome = outcomeFor(state);
  const answered = state.status === 'won' ? QUESTION_COUNT : state.questionIndex;
  const lifelinesUsed = Object.values(state.usedLifelines).filter(Boolean).length;
  // Подсвечиваем на лестнице то, что игрок реально унёс: при проигрыше — несгораемую сумму (если она была)
  const ladderIndex =
    state.finalWin <= 0
      ? -1
      : state.status === 'won'
        ? QUESTION_COUNT - 1
        : state.status === 'lost'
          ? PRIZES.indexOf(state.finalWin)
          : Math.max(0, state.questionIndex - 1);

  return (
    <div className="flex flex-1 flex-col px-3 pb-6 pt-3 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.25em] text-gold-300 sm:text-sm">Итоги игры</div>
        <MuteButton muted={muted} onClick={actions.toggleMute} />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 lg:flex-row lg:items-center lg:gap-12">
        <div className="w-full max-w-xl animate-zoom text-center">
          <div className="animate-float inline-block text-6xl sm:text-7xl" aria-hidden>
            {outcome.emoji}
          </div>
          <h1
            className={cn(
              'mt-3 text-3xl font-bold uppercase tracking-wide sm:text-5xl',
              outcome.tone === 'win' && 'text-gold-300',
              outcome.tone === 'lose' && 'text-lose-300',
              outcome.tone === 'walk' && 'text-ice-100',
            )}
          >
            {outcome.title}
          </h1>
          <p className="mt-3 text-base text-ice-200 sm:text-lg">{outcome.subtitle}</p>

          <div className="hex-wrap mx-auto mt-6 max-w-md" style={{ '--tail': '0px' } as CSSProperties}>
            <div className="hex hex--both question-plaque">
              <span className="hex__fill" aria-hidden />
              <div className="relative z-10 px-12 py-4">
                <div className="text-[11px] uppercase tracking-[0.3em] text-gold-300 sm:text-xs">Ваш выигрыш</div>
                <div className="mt-1 text-3xl font-bold text-ice-100 tabular-nums sm:text-5xl">{formatRub(state.finalWin)}</div>
                {state.status === 'won' && state.finalWin === TOP_PRIZE && (
                  <div className="mt-1 text-xs text-ice-200">Главный приз новогоднего выпуска</div>
                )}
              </div>
            </div>
          </div>

          <dl className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2 text-center text-xs sm:text-sm">
            <div className="rounded-xl border border-ice-200/15 bg-night-900/60 p-3">
              <dt className="text-ice-300">Верных ответов</dt>
              <dd className="mt-1 text-xl font-bold text-ice-100">{answered}</dd>
            </div>
            <div className="rounded-xl border border-ice-200/15 bg-night-900/60 p-3">
              <dt className="text-ice-300">Подсказок использовано</dt>
              <dd className="mt-1 text-xl font-bold text-ice-100">{lifelinesUsed} / 3</dd>
            </div>
            <div className="rounded-xl border border-ice-200/15 bg-night-900/60 p-3">
              <dt className="text-ice-300">Дошёл до вопроса</dt>
              <dd className="mt-1 text-xl font-bold text-ice-100">{state.questionIndex + 1} из 15</dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button type="button" className="btn btn-gold px-8 py-3 text-lg" onClick={actions.startNewGame} autoFocus>
              Сыграть ещё раз
            </button>
            <button type="button" className="btn btn-ghost px-6 py-3 text-base" onClick={actions.goHome}>
              На главную
            </button>
          </div>
        </div>

        <aside className="hidden w-[232px] flex-none lg:block xl:w-[262px]">
          <PrizeLadder current={ladderIndex} />
        </aside>
      </div>
    </div>
  );
}
