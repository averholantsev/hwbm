import { prizeAt } from '../game/prizes';
import { questionAt } from '../game/questions';
import type { GameActions } from '../game/useGame';
import type { GameState } from '../game/reducer';
import { QuestionPlaque } from './Plaques';
import { AnswerGrid } from './AnswerGrid';
import { PrizeLadder, PrizeStrip } from './PrizeLadder';
import { HostPanel } from './HostPanel';
import { ClockBadge } from './Timers';
import { AudienceIcon, FiftyFiftyIcon, LifelineButton, MuteButton, PhoneIcon } from './ui';

export function GameScreen({ state, settings, actions }: { state: GameState; settings: { muted: boolean }; actions: GameActions }) {
  const question = questionAt(state.questionSet, state.questionIndex);
  const answering = state.phase === 'thinking' || state.phase === 'selected';
  const clockOn = answering && state.clockLeft !== null;

  return (
    <div className="flex flex-1 flex-col gap-3 px-3 pb-4 pt-2 sm:px-6 sm:pt-3 lg:px-8 lg:pb-6">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 sm:gap-y-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="hidden h-10 w-10 flex-none items-center justify-center rounded-full border border-ice-200/60 bg-royal-800 text-xl font-bold text-gold-300 sm:flex">
            ?
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-semibold uppercase tracking-[0.08em] text-ice-100 sm:text-base sm:tracking-[0.12em] lg:tracking-[0.08em]">
              Кто хочет стать миллионером?
            </div>
            <div className="hidden text-[11px] uppercase tracking-[0.25em] text-gold-300 sm:block sm:text-xs">Новогодний выпуск</div>
          </div>
        </div>

        {/* flex-wrap: на узких экранах таймер переносится под подсказки, а не уезжает за край */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
          <LifelineButton
            label="50:50"
            short="50:50"
            icon={<FiftyFiftyIcon className="h-5 w-5" />}
            used={state.usedLifelines.fiftyFifty}
            disabled={!answering || state.modal !== 'none'}
            onClick={actions.useFiftyFifty}
          />
          <LifelineButton
            label="Помощь зала"
            short="Зал"
            icon={<AudienceIcon className="h-5 w-5" />}
            used={state.usedLifelines.audience}
            disabled={!answering || state.modal !== 'none'}
            reviewable={state.usedLifelines.audience && !!state.audienceResult}
            onClick={state.usedLifelines.audience ? actions.reviewAudience : actions.useAudience}
          />
          <LifelineButton
            label="Звонок другу"
            short="Звонок"
            icon={<PhoneIcon className="h-5 w-5" />}
            used={state.usedLifelines.phone}
            disabled={!answering || state.modal !== 'none'}
            reviewable={state.usedLifelines.phone && !!state.phoneResult}
            onClick={state.usedLifelines.phone ? actions.reviewPhone : actions.openPhonePick}
          />
          {clockOn && state.clockLeft !== null && <ClockBadge left={state.clockLeft} total={state.clockTotal} />}
        </div>

        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-ghost px-2.5 py-1.5 text-sm sm:px-3" onClick={() => actions.openModal('new-game')}>
            Новая игра
          </button>
          <button
            type="button"
            className="btn btn-ghost px-2.5 py-1.5 text-sm sm:px-3"
            onClick={actions.goHome}
            title="Вернуться на главную — прогресс сохранится"
          >
            На главную
          </button>
          <MuteButton muted={settings.muted} onClick={actions.toggleMute} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-6">
        <main className="flex min-w-0 flex-1 flex-col justify-center gap-2 sm:gap-4">
          <PrizeStrip current={state.questionIndex} />
          <QuestionPlaque number={state.questionIndex + 1} prize={prizeAt(state.questionIndex)} text={question.text} />
          <AnswerGrid state={state} onSelect={actions.selectAnswer} />
          <HostPanel state={state} actions={actions} />
        </main>

        <aside className="hidden w-[232px] flex-none flex-col justify-center xl:w-[262px] lg:flex">
          <PrizeLadder current={state.questionIndex} />
        </aside>
      </div>
    </div>
  );
}
