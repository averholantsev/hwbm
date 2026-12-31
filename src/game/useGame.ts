import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Letter, Settings } from './types';
import { createInitialState, deriveSaved, gameReducer } from './reducer';
import type { GameState, ModalKind } from './reducer';
import { drawQuestionSet, questionAt } from './questions';
import { clockSecondsFor } from './prizes';
import { simulateAudience } from './audience';
import { simulatePhoneCall } from './phoneFriend';
import type { PhoneFriend } from './phoneFriend';
import { loadSettings, loadState, saveSettings, saveState } from './storage';
import { sound } from './audio';

const isAnswering = (phase: GameState['phase']): boolean => phase === 'thinking' || phase === 'selected';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

export function useGame() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const stateRef = useRef(state);
  stateRef.current = state;

  // Автосохранение прогресса при любом изменении состояния
  useEffect(() => {
    const saved = deriveSaved(state);
    if (saved) saveState(saved);
  }, [state]);

  useEffect(() => {
    saveSettings(settings);
    sound.setMuted(settings.muted);
  }, [settings]);

  // 5-секундная интрига после финального ответа
  useEffect(() => {
    if (state.phase !== 'suspense') return;
    const id = window.setTimeout(() => dispatch({ type: 'TICK_SUSPENSE' }), 1000);
    return () => window.clearTimeout(id);
  }, [state.phase, state.suspenseLeft]);

  // Таймер на размышление: заводим заново на каждый вопрос и на каждый старт/продолжение игры
  // (gameId меняется при «Начать игру» и «Продолжить» — иначе после рестарта с 1-го вопроса часы оставались пустыми)
  const onStart = state.phase === 'start';
  useEffect(() => {
    if (onStart) return;
    dispatch({ type: 'SET_CLOCK', seconds: clockSecondsFor(state.questionIndex, settings.clockMode) });
  }, [onStart, state.questionIndex, state.gameId, settings.clockMode]);

  // Пока открытo любое модальное окно (подсказка, подтверждение) — таймер стоит
  useEffect(() => {
    if (!isAnswering(state.phase) || state.modal !== 'none') return;
    if (state.clockLeft === null || state.clockLeft <= 0) return;
    const id = window.setTimeout(() => dispatch({ type: 'TICK_CLOCK' }), 1000);
    return () => window.clearTimeout(id);
  }, [state.phase, state.modal, state.clockLeft]);

  const actions = useMemo(
    () => ({
      startNewGame(): void {
        sound.click();
        // Интро «Старт игрового раунда» включает useGameSound после сброса прошлой музыки —
        // так новый запуск не накладывается на старый луп и не обрезается cleanup'ом экрана итогов
        // Каждая новая игра получает свежий случайный микс из двух наборов вопросов
        dispatch({ type: 'START_NEW_GAME', questionSet: drawQuestionSet() });
      },
      continueGame(): void {
        const saved = loadState();
        if (!saved || saved.status !== 'playing') return;
        sound.click();
        dispatch({ type: 'CONTINUE_GAME', saved });
      },
      selectAnswer(letter: Letter): void {
        const s = stateRef.current;
        if (!isAnswering(s.phase) || s.hiddenOptions.includes(letter) || s.selected === letter) return;
        sound.select();
        dispatch({ type: 'SELECT_ANSWER', letter });
      },
      deselect(): void {
        sound.click();
        dispatch({ type: 'DESELECT' });
      },
      confirmFinal(): void {
        sound.click();
        dispatch({ type: 'CONFIRM_FINAL' });
      },
      next(): void {
        sound.click();
        dispatch({ type: 'NEXT_QUESTION' });
      },
      goToResults(): void {
        sound.click();
        dispatch({ type: 'GO_TO_RESULTS' });
      },
      goHome(): void {
        sound.click();
        dispatch({ type: 'GO_HOME' });
      },
      useFiftyFifty(): void {
        const s = stateRef.current;
        if (!isAnswering(s.phase) || s.usedLifelines.fiftyFifty) return;
        const question = questionAt(s.questionSet, s.questionIndex);
        const wrong = shuffle(
          question.options.filter((o) => o.letter !== question.correct).map((o) => o.letter),
        );
        sound.click();
        sound.duck('roundLoop', 0.12);
        sound.duck('firstQuestion', 0.12);
        sound.play('lifeline', { from: 0, fadeMs: 200 });
        window.setTimeout(() => {
          sound.stop('lifeline', 600);
          sound.restore('roundLoop');
          sound.restore('firstQuestion');
        }, 4000);
        dispatch({ type: 'USE_FIFTY_FIFTY', hidden: wrong.slice(0, 2) });
      },
      useAudience(): void {
        const s = stateRef.current;
        if (!isAnswering(s.phase) || s.usedLifelines.audience) return;
        sound.click();
        dispatch({ type: 'USE_AUDIENCE', poll: simulateAudience(questionAt(s.questionSet, s.questionIndex), s.hiddenOptions) });
      },
      openPhonePick(): void {
        sound.click();
        dispatch({ type: 'START_PHONE_PICK' });
      },
      makePhoneCall(friend: PhoneFriend): void {
        const s = stateRef.current;
        if (!isAnswering(s.phase) || s.usedLifelines.phone) return;
        sound.click();
        dispatch({
          type: 'MAKE_PHONE_CALL',
          result: simulatePhoneCall(questionAt(s.questionSet, s.questionIndex), s.hiddenOptions, friend),
        });
      },
      reviewPhone(): void {
        if (!stateRef.current.phoneResult) return;
        sound.click();
        dispatch({ type: 'OPEN_MODAL', modal: 'phone-call' });
      },
      reviewAudience(): void {
        if (!stateRef.current.audienceResult) return;
        sound.click();
        dispatch({ type: 'OPEN_MODAL', modal: 'audience' });
      },
      openModal(modal: ModalKind): void {
        sound.click();
        dispatch({ type: 'OPEN_MODAL', modal });
      },
      closeModal(): void {
        sound.click();
        dispatch({ type: 'CLOSE_MODAL' });
      },
      walkAway(): void {
        sound.click();
        dispatch({ type: 'WALK_AWAY' });
      },
      toggleMute(): void {
        setSettings((prev) => ({ ...prev, muted: !prev.muted }));
      },
      updateSettings(patch: Partial<Settings>): void {
        setSettings((prev) => ({ ...prev, ...patch }));
      },
      setClockMode(clockMode: Settings['clockMode']): void {
        sound.click();
        setSettings((prev) => ({ ...prev, clockMode }));
      },
    }),
    [],
  );

  return { state, settings, actions };
}

export type GameActions = ReturnType<typeof useGame>['actions'];
