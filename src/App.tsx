import { useEffect, useRef } from 'react';
import { useGame } from './game/useGame';
import { useGameSound } from './game/useGameSound';
import type { Letter } from './game/types';
import { formatRub, isMilestone, prizeAt, winningsBefore } from './game/prizes';
import { Studio } from './components/Studio';
import { Snowfall } from './components/Snowfall';
import { Confetti } from './components/Confetti';
import type { ConfettiHandle } from './components/Confetti';
import { StartScreen } from './components/StartScreen';
import { GameScreen } from './components/GameScreen';
import { ResultScreen } from './components/ResultScreen';
import {
  AudienceModal,
  ConfirmModal,
  PhoneCallModal,
  PhonePickModal,
  RulesModal,
  SettingsModal,
} from './components/Modals';

/** Физические клавиши — работают на любой раскладке, включая русскую. */
const KEY_TO_LETTER: Record<string, Letter> = {
  Digit1: 'A',
  Digit2: 'B',
  Digit3: 'C',
  Digit4: 'D',
  Numpad1: 'A',
  Numpad2: 'B',
  Numpad3: 'C',
  Numpad4: 'D',
  KeyA: 'A',
  KeyB: 'B',
  KeyC: 'C',
  KeyD: 'D',
};

const isConfirmKey = (code: string): boolean => code === 'Enter' || code === 'Space' || code === 'NumpadEnter';

export default function App() {
  const { state, settings, actions } = useGame();
  useGameSound(state);
  const confettiRef = useRef<ConfettiHandle>(null);

  // Конфетти: большой праздник при победе, небольшой — на несгораемых суммах
  useEffect(() => {
    if (state.phase === 'finished' && state.status === 'won') confettiRef.current?.celebrate();
    else if (state.phase === 'revealed' && state.isCorrect && isMilestone(state.questionIndex)) {
      confettiRef.current?.burst(90);
    }
  }, [state.phase, state.status, state.isCorrect, state.questionIndex]);

  // Клавиатура: 1–4 / A–D — выбор, Enter/Space — финальный ответ или «дальше», M — звук
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'KeyM' && !e.repeat) {
        actions.toggleMute();
        return;
      }
      if (state.modal !== 'none') return; // Esc обрабатывает само модальное окно

      const answering = state.phase === 'thinking' || state.phase === 'selected';
      if (!answering && state.phase !== 'revealed') return;

      const letter = KEY_TO_LETTER[e.code];
      if (letter && answering) {
        e.preventDefault();
        actions.selectAnswer(letter);
        return;
      }

      if (!isConfirmKey(e.code)) return;
      // Click по сфокусированной работоспособной кнопке браузер сделает сам. Перехватываем только ответы
      // (иначе Enter на выбранной плашке «кликал» бы её повторно вместо финального ответа)
      // и отключённые кнопки — например, подсказку, на которой остался фокус после использования
      const focused = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
      const nativeClickWillFire = !!focused && !focused.disabled && !focused.classList.contains('answer');
      if (nativeClickWillFire) return;

      if (state.phase === 'selected') {
        e.preventDefault();
        actions.confirmFinal();
      } else if (state.phase === 'revealed') {
        e.preventDefault();
        if (state.isCorrect) actions.next();
        else actions.goToResults();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.phase, state.modal, state.isCorrect, actions]);

  const question = state.questionIndex + 1;
  const walkAmount = winningsBefore(state.questionIndex);

  return (
    <>
      <Studio />
      <Snowfall />
      {state.phase === 'suspense' && <div className="suspense-overlay" aria-hidden />}

      <div className="relative z-10 flex min-h-dvh flex-col">
        {state.phase === 'start' && (
          <StartScreen
            hasSavedGame={state.hasSavedGame}
            savedQuestionIndex={state.questionIndex}
            lastResult={state.lastResult}
            settings={settings}
            actions={actions}
          />
        )}
        {state.phase !== 'start' && state.phase !== 'finished' && (
          <GameScreen state={state} settings={settings} actions={actions} />
        )}
        {state.phase === 'finished' && <ResultScreen state={state} muted={settings.muted} actions={actions} />}
      </div>

      {state.modal === 'audience' && state.audienceResult && (
        <AudienceModal poll={state.audienceResult} onClose={actions.closeModal} />
      )}
      {state.modal === 'phone-pick' && <PhonePickModal onPick={actions.makePhoneCall} onClose={actions.closeModal} />}
      {state.modal === 'phone-call' && state.phoneResult && (
        <PhoneCallModal result={state.phoneResult} reviewing={state.reviewing} onClose={actions.closeModal} />
      )}
      {state.modal === 'walk' && (
        <ConfirmModal
          title="Забрать деньги?"
          text={
            state.questionIndex === 0 ? (
              <>
                На первом вопросе забирать пока нечего — выигрыш составит <b>{formatRub(0)}</b>. Всё равно закончить игру?
              </>
            ) : (
              <>
                Вы закончите игру с суммой <b className="text-gold-300">{formatRub(walkAmount)}</b> — за вопрос{' '}
                {state.questionIndex}. Вопрос на {formatRub(prizeAt(state.questionIndex))} останется неразыгранным.
              </>
            )
          }
          confirmLabel={`Забрать ${formatRub(walkAmount)}`}
          onConfirm={actions.walkAway}
          onCancel={actions.closeModal}
        />
      )}
      {state.modal === 'rules' && <RulesModal onClose={actions.closeModal} />}
      {state.modal === 'settings' && (
        <SettingsModal settings={settings} onChange={actions.updateSettings} onClose={actions.closeModal} />
      )}
      {state.modal === 'new-game' && (
        <ConfirmModal
          title="Начать новую игру?"
          text="Текущий прогресс будет потерян — подсказки и достигнутые суммы обнулятся."
          confirmLabel="Начать заново"
          danger
          onConfirm={actions.startNewGame}
          onCancel={actions.closeModal}
        />
      )}

      <Confetti ref={confettiRef} />
      {import.meta.env.DEV && (
        <div className="pointer-events-none fixed bottom-1 left-1 z-[80] text-[10px] text-ice-300/50">
          фаза: {state.phase} · вопрос: {question}
        </div>
      )}
    </>
  );
}
