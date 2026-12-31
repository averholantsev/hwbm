import type { ReactNode } from 'react';
import type { GameActions } from '../game/useGame';
import type { GameState } from '../game/reducer';
import { questionAt } from '../game/questions';
import { formatRub, isMilestone, prizeAt, QUESTION_COUNT, winningsBefore } from '../game/prizes';
import { Countdown } from './Timers';

const PRAISE = [
  'Абсолютно верно!',
  'И это правильный ответ!',
  'Точно в цель!',
  'Так и есть!',
  'Правильный ответ!',
  'Блестяще!',
] as const;

function introLine(state: GameState): string {
  const prize = formatRub(prizeAt(state.questionIndex));
  if (state.questionIndex === QUESTION_COUNT - 1) {
    return `Последний вопрос. На кону ${prize} — и главная новогодняя ночь в вашей жизни!`;
  }
  if (isMilestone(state.questionIndex)) {
    return `Внимание: ${prize} — несгораемая сумма. Ответите верно, и она останется с вами при любом исходе.`;
  }
  if (state.questionIndex === 0) {
    return `Итак, начнём с простого. Внимание, вопрос на ${prize}.`;
  }
  return `Внимание, вопрос на ${prize}. Выберите ответ — или заберите деньги.`;
}

/** Нижняя панель: реплики ведущего и действия игрока в зависимости от фазы. */
export function HostPanel({ state, actions }: { state: GameState; actions: GameActions }) {
  const question = questionAt(state.questionSet, state.questionIndex);
  const prize = prizeAt(state.questionIndex);
  const walkAmount = winningsBefore(state.questionIndex);
  const walkLabel = `Забрать деньги · ${formatRub(walkAmount)}`;

  if (state.phase === 'thinking') {
    return (
      <Panel>
        <HostText>{introLine(state)}</HostText>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => actions.openModal('walk')}>
            {walkLabel}
          </button>
          <span className="text-xs text-ice-300/80 hidden lg:inline">
            Клавиши 1–4 или A–D — выбрать вариант, Enter — финальный ответ
          </span>
        </div>
      </Panel>
    );
  }

  if (state.phase === 'selected' && state.selected) {
    const option = question.options.find((o) => o.letter === state.selected);
    return (
      <Panel tone="amber">
        <HostText>
          Вы выбираете <b className="text-gold-300">«{state.selected}»</b> — «{option?.text}».
          <br />
          Это ваш финальный ответ?
        </HostText>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="btn btn-gold px-8 text-lg" onClick={actions.confirmFinal}>
            Финальный ответ!
          </button>
          <button type="button" className="btn btn-ghost" onClick={actions.deselect}>
            Изменить выбор
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => actions.openModal('walk')}>
            {walkLabel}
          </button>
        </div>
      </Panel>
    );
  }

  if (state.phase === 'suspense') {
    return (
      <Panel tone="amber">
        <Countdown left={state.suspenseLeft} letter={state.locked} />
      </Panel>
    );
  }

  if (state.phase === 'revealed' && state.isCorrect) {
    const praise = PRAISE[question.id % PRAISE.length];
    const last = state.status === 'won';
    const milestone = isMilestone(state.questionIndex);
    return (
      <Panel tone="win">
        <HostText>
          <span className="text-xl sm:text-2xl font-bold text-win-300">{praise}</span>
          <br />
          {last ? (
            <span className="text-lg sm:text-xl text-gold-300">Три миллиона рублей — ваши! С Новым годом!</span>
          ) : (
            <>
              Вы выигрываете <b className="text-gold-300">{formatRub(prize)}</b>
              {milestone && ' — и эта сумма теперь несгораемая!'}
            </>
          )}
        </HostText>
        <div className="flex justify-center">
          <button type="button" className="btn btn-gold px-8 text-lg" onClick={actions.next}>
            {last ? 'Забрать миллионы!' : 'Следующий вопрос →'}
          </button>
        </div>
      </Panel>
    );
  }

  if (state.phase === 'revealed' && !state.isCorrect) {
    const correct = question.options.find((o) => o.letter === question.correct);
    return (
      <Panel tone="lose">
        <HostText>
          <span className="text-xl sm:text-2xl font-bold text-lose-300">Увы, это неверный ответ.</span>
          <br />
          Правильный ответ: <b className="text-win-300">«{question.correct}» — «{correct?.text}»</b>
          <br />
          <span className="text-ice-200">{question.comment}</span>
        </HostText>
        <div className="flex justify-center">
          <button type="button" className="btn btn-ghost px-8 text-lg" onClick={actions.goToResults}>
            К итогам →
          </button>
        </div>
      </Panel>
    );
  }

  return null;
}

function Panel({ tone = 'neutral', children }: { tone?: 'neutral' | 'amber' | 'win' | 'lose'; children: ReactNode }) {
  return (
    <section
      aria-live="polite"
      className={{
        neutral: '',
        amber: 'rounded-2xl border border-gold-400/30 bg-gold-400/5 px-4 py-4',
        win: 'animate-fade-up rounded-2xl border border-win-400/30 bg-win-400/5 px-4 py-4',
        lose: 'animate-fade-up rounded-2xl border border-lose-400/30 bg-lose-400/5 px-4 py-4',
      }[tone]}
    >
      <div className="flex flex-col items-center gap-4 text-center">{children}</div>
    </section>
  );
}

function HostText({ children }: { children: ReactNode }) {
  return <p className="max-w-3xl text-base sm:text-lg leading-relaxed text-ice-100">{children}</p>;
}
