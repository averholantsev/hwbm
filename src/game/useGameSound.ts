import { useEffect } from 'react';
import { sound } from './audio';
import type { GameState } from './reducer';

const isAnswering = (phase: GameState['phase']): boolean => phase === 'thinking' || phase === 'selected';

/**
 * Хореография звука: какой трек в какой момент звучит.
 * Все решения привязаны к фазе игры, модалкам, таймерам и номеру запуска (gameId),
 * а не к обработчикам кликов.
 */
export function useGameSound(state: GameState): void {
  const answering = isAnswering(state.phase);
  const lifelineOpen = state.modal === 'audience' || state.modal === 'phone-call';

  // Браузеры не дают звук до первого жеста пользователя — разблокируем на первом клике/нажатии
  useEffect(() => {
    const unlock = (): void => sound.unlock();
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
    };
  }, []);

  // Старт новой игры или продолжение сохранённой (gameId вырос): сначала гасим всё,
  // что могло остаться от прошлой партии — финальную музыку, лупы, интригу, подсказку, —
  // и только потом включаем интро нового раунда. Эффект объявлен ДО фоновой музыки:
  // она должна увидеть уже запущенный roundStart и повесить на него цепочку к firstQuestion.
  useEffect(() => {
    if (state.gameId === 0) return;
    sound.stop('roundLoop', 0);
    sound.stop('firstQuestion', 0);
    sound.stop('roundStart', 0);
    sound.stop('timeRunningOut', 0);
    sound.stop('lifeline', 0);
    if (state.startKind === 'new' && state.questionIndex === 0) {
      sound.play('roundStart', { from: 0 });
    }
    // Зависимость только от gameId: сброс нужен один раз на запуск игры, а не на каждый вопрос
  }, [state.gameId]);

  // Фоновая музыка, пока игрок размышляет.
  // На первом вопросе сначала доигрывает интро «Старт игрового раунда», затем включается подложка.
  useEffect(() => {
    if (!answering) return;
    if (state.questionIndex === 0) {
      if (sound.isPlaying('roundStart')) {
        sound.play('roundStart', { onEnd: () => sound.play('firstQuestion', { fadeMs: 600 }) });
      } else if (!sound.isPlaying('firstQuestion')) {
        sound.play('firstQuestion', { fadeMs: 600 });
      }
    } else if (!sound.isPlaying('roundLoop')) {
      sound.play('roundLoop', { fadeMs: 600 });
    }
  }, [answering, state.questionIndex, state.gameId]);

  // Уходим с фазы размышления (интрига / вскрытие / финал) — глушим фон.
  // Cleanup регистрируется пока игрок размышляет и срабатывает в момент выхода из этой фазы.
  useEffect(() => {
    if (!answering) return;
    return () => {
      sound.stop('roundStart', 400);
      sound.stop('firstQuestion', 400);
      sound.stop('roundLoop', 400);
    };
  }, [answering]);

  // Открытая подсказка: фон приглушаем, звучит «Музыка для подсказки»
  useEffect(() => {
    if (!lifelineOpen) return;
    sound.duck('roundLoop', 0.12);
    sound.duck('firstQuestion', 0.12);
    sound.play('lifeline', { fadeMs: 400 });
    return () => {
      sound.stop('lifeline', 400);
      sound.restore('roundLoop');
      sound.restore('firstQuestion');
    };
  }, [lifelineOpen]);

  // Таймер на размышление (если включён): тревожная подложка, пока идёт отсчёт
  const clockActive = answering && state.modal === 'none' && state.clockLeft !== null;
  useEffect(() => {
    if (!clockActive) return;
    sound.play('timeRunningOut', { fadeMs: 400, volume: 0.5 });
    return () => sound.stop('timeRunningOut', 400);
  }, [clockActive]);

  // 5-секундная интрига после финального ответа
  useEffect(() => {
    if (state.phase !== 'suspense') return;
    sound.play('timeRunningOut', { from: 0, fadeMs: 150, volume: 0.8 });
    return () => sound.stop('timeRunningOut', 500);
  }, [state.phase]);

  // Тики таймеров
  useEffect(() => {
    if (state.phase === 'suspense') sound.tick(state.suspenseLeft <= 2);
    else if (clockActive && state.clockLeft !== null) sound.tick(state.clockLeft <= 5);
  }, [state.phase, state.suspenseLeft, state.clockLeft, clockActive]);

  // Вскрытие ответа
  useEffect(() => {
    if (state.phase !== 'revealed' || state.isCorrect === null) return;
    sound.play(state.isCorrect ? 'correct' : 'wrong', { from: 0 });
  }, [state.phase, state.isCorrect]);

  // Возврат на главную (в том числе из середины игры): гасим остатки стингеров
  useEffect(() => {
    if (state.phase !== 'start') return;
    sound.stop('correct', 300);
    sound.stop('wrong', 300);
  }, [state.phase]);

  // Итоговый экран
  useEffect(() => {
    if (state.phase !== 'finished') return;
    if (state.status === 'won') {
      sound.play('roundStart', {
        from: 0,
        onEnd: () => sound.play('roundLoop', { from: 0, fadeMs: 800, volume: 0.3 }),
      });
    } else if (state.status === 'lost') {
      sound.play('roundLoop', { from: 0, fadeMs: 1500, volume: 0.22 });
    } else {
      sound.chime();
      sound.play('roundLoop', { from: 0, fadeMs: 1200, volume: 0.3 });
    }
    // Гасим только музыку экрана итогов: полный stopAll обрезал бы интро, запущенное кнопкой «Сыграть ещё раз»
    return () => {
      sound.stop('roundStart', 400);
      sound.stop('roundLoop', 400);
    };
  }, [state.phase, state.status]);
}
