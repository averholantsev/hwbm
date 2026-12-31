import type { GameState } from '../game/reducer';
import { questionAt } from '../game/questions';
import type { Letter } from '../game/types';
import { AnswerButton } from './Plaques';
import type { AnswerVisualState } from './Plaques';

function visualFor(letter: Letter, state: GameState): AnswerVisualState {
  if (state.hiddenOptions.includes(letter)) return 'hidden';
  const question = questionAt(state.questionSet, state.questionIndex);
  if (state.phase === 'revealed') {
    if (letter === question.correct) return 'correct';
    if (letter === state.locked) return 'wrong';
    return 'dim';
  }
  const picked = state.locked ?? state.selected;
  if (picked === letter && (state.phase === 'selected' || state.phase === 'suspense')) {
    return state.phase === 'suspense' ? 'locked' : 'selected';
  }
  return 'idle';
}

/** Четыре варианта A/B/C/D в два столбца, как в референсе: A и B сверху, C и D снизу. */
export function AnswerGrid({ state, onSelect }: { state: GameState; onSelect: (letter: Letter) => void }) {
  const question = questionAt(state.questionSet, state.questionIndex);
  const interactive = state.phase === 'thinking' || state.phase === 'selected';
  const rows = [
    [0, 1],
    [2, 3],
  ] as const;

  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      {rows.map(([leftIdx, rightIdx]) => {
        const left = question.options[leftIdx];
        const right = question.options[rightIdx];
        if (!left || !right) return null;
        return (
          <div key={left.letter} className="relative grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-6">
            <AnswerButton
              letter={left.letter}
              text={left.text}
              side="left"
              visual={visualFor(left.letter, state)}
              poll={state.audienceResult?.[left.letter]}
              disabled={!interactive}
              onClick={onSelect}
            />
            <AnswerButton
              letter={right.letter}
              text={right.text}
              side="right"
              visual={visualFor(right.letter, state)}
              poll={state.audienceResult?.[right.letter]}
              disabled={!interactive}
              onClick={onSelect}
            />
            {/* Ромбик на стыке двух плашек — как в референсе */}
            <span
              className="pointer-events-none absolute left-1/2 top-1/2 hidden sm:block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-ice-200/70 bg-night-900"
              aria-hidden
            />
          </div>
        );
      })}
    </div>
  );
}
