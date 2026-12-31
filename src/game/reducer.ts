import type { AudiencePoll, GameStatus, Letter, PhoneResult, SavedState, UsedLifelines } from './types';
import { DEFAULT_QUESTION_SET, questionAt } from './questions';
import { renormalizePoll } from './audience';
import {
  guaranteedAt,
  prizeAt,
  QUESTION_COUNT,
  SUSPENSE_SECONDS,
  winningsBefore,
} from './prizes';
import { loadState } from './storage';

export type Phase = 'start' | 'thinking' | 'selected' | 'suspense' | 'revealed' | 'finished';

export type ModalKind =
  | 'none'
  | 'audience'
  | 'phone-pick'
  | 'phone-call'
  | 'walk'
  | 'rules'
  | 'new-game'
  | 'settings';

export interface LastResult {
  status: Exclude<GameStatus, 'playing'>;
  win: number;
  questionIndex: number;
  /** Игра закончилась по истечении таймера на размышление */
  timedOut?: boolean;
}

export interface GameState {
  phase: Phase;
  status: GameStatus;
  /** Индекс текущего вопроса 0–14 */
  questionIndex: number;
  /** Номера наборов вопросов по позициям 0–14: какой вопрос (из первого или второго набора) задаётся на каждой позиции */
  questionSet: number[];
  /** Счётчик запусков игры: растёт при «Начать игру» и «Продолжить» — по нему перезапускаются часы и музыка */
  gameId: number;
  /** Как стартовала текущая игра: новая или продолжение сохранённой */
  startKind: 'new' | 'continue' | null;
  usedLifelines: UsedLifelines;
  /** Варианты, убранные «50:50» на текущем вопросе */
  hiddenOptions: Letter[];
  /** Выбранный, но ещё не зафиксированный вариант */
  selected: Letter | null;
  /** Финальный ответ */
  locked: Letter | null;
  isCorrect: boolean | null;
  finalWin: number;
  audienceResult: AudiencePoll | null;
  phoneResult: PhoneResult | null;
  modal: ModalKind;
  /** Модалка открыта повторно, чтобы посмотреть уже полученный результат */
  reviewing: boolean;
  /** Секунд осталось до вскрытия ответа */
  suspenseLeft: number;
  /** Секунд осталось на размышление (null — таймер выключен) */
  clockLeft: number | null;
  /** Исходный лимит таймера — для кольца прогресса */
  clockTotal: number | null;
  /** Игра закончилась, потому что вышло время */
  timedOut: boolean;
  /** Есть незавершённая игра, которую можно продолжить */
  hasSavedGame: boolean;
  /** Итог прошлой игры для стартового экрана */
  lastResult: LastResult | null;
}

export type Action =
  | { type: 'START_NEW_GAME'; questionSet: number[] }
  | { type: 'CONTINUE_GAME'; saved: SavedState }
  | { type: 'SELECT_ANSWER'; letter: Letter }
  | { type: 'DESELECT' }
  | { type: 'CONFIRM_FINAL' }
  | { type: 'TICK_SUSPENSE' }
  | { type: 'NEXT_QUESTION' }
  | { type: 'GO_TO_RESULTS' }
  | { type: 'GO_HOME' }
  | { type: 'USE_FIFTY_FIFTY'; hidden: Letter[] }
  | { type: 'USE_AUDIENCE'; poll: AudiencePoll }
  | { type: 'START_PHONE_PICK' }
  | { type: 'MAKE_PHONE_CALL'; result: PhoneResult }
  | { type: 'OPEN_MODAL'; modal: ModalKind }
  | { type: 'CLOSE_MODAL' }
  | { type: 'WALK_AWAY'; timedOut?: boolean }
  | { type: 'TICK_CLOCK' }
  | { type: 'SET_CLOCK'; seconds: number | null };

const UNUSED_LIFELINES: UsedLifelines = { fiftyFifty: false, audience: false, phone: false };

function startScreenState(saved: SavedState | null): GameState {
  const base: GameState = {
    phase: 'start',
    status: 'playing',
    questionIndex: 0,
    questionSet: [...DEFAULT_QUESTION_SET],
    gameId: 0,
    startKind: null,
    usedLifelines: UNUSED_LIFELINES,
    hiddenOptions: [],
    selected: null,
    locked: null,
    isCorrect: null,
    finalWin: 0,
    audienceResult: null,
    phoneResult: null,
    modal: 'none',
    reviewing: false,
    suspenseLeft: SUSPENSE_SECONDS,
    clockLeft: null,
    clockTotal: null,
    timedOut: false,
    hasSavedGame: false,
    lastResult: null,
  };
  if (!saved) return base;
  if (saved.status === 'playing') return { ...base, hasSavedGame: true, questionIndex: saved.currentQuestionIndex };
  return {
    ...base,
    lastResult: { status: saved.status, win: saved.finalWin, questionIndex: saved.currentQuestionIndex, timedOut: false },
  };
}

export function createInitialState(): GameState {
  return startScreenState(loadState());
}

const isAnswering = (phase: Phase): boolean => phase === 'thinking' || phase === 'selected';

function reveal(state: GameState): GameState {
  const question = questionAt(state.questionSet, state.questionIndex);
  const correct = state.locked === question.correct;
  let status: GameStatus = state.status;
  let finalWin = state.finalWin;
  if (correct) {
    if (state.questionIndex === QUESTION_COUNT - 1) {
      status = 'won';
      finalWin = prizeAt(state.questionIndex);
    }
  } else {
    status = 'lost';
    finalWin = guaranteedAt(state.questionIndex);
  }
  return { ...state, phase: 'revealed', isCorrect: correct, status, finalWin };
}

function walkAway(state: GameState, timedOut: boolean): GameState {
  return {
    ...state,
    phase: 'finished',
    status: 'walked_away',
    finalWin: winningsBefore(state.questionIndex),
    timedOut,
    modal: 'none',
    reviewing: false,
  };
}

export function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'START_NEW_GAME':
      return {
        ...state,
        phase: 'thinking',
        status: 'playing',
        questionIndex: 0,
        questionSet: [...action.questionSet],
        gameId: state.gameId + 1,
        startKind: 'new',
        usedLifelines: UNUSED_LIFELINES,
        hiddenOptions: [],
        selected: null,
        locked: null,
        isCorrect: null,
        finalWin: 0,
        audienceResult: null,
        phoneResult: null,
        modal: 'none',
        reviewing: false,
        suspenseLeft: SUSPENSE_SECONDS,
        clockLeft: null,
        clockTotal: null,
        timedOut: false,
        hasSavedGame: false,
        lastResult: null,
      };

    case 'CONTINUE_GAME': {
      const s = action.saved;
      return {
        ...state,
        phase: s.selectedAnswer ? 'selected' : 'thinking',
        status: 'playing',
        questionIndex: s.currentQuestionIndex,
        questionSet: s.questionSet ? [...s.questionSet] : [...DEFAULT_QUESTION_SET],
        gameId: state.gameId + 1,
        startKind: 'continue',
        usedLifelines: { ...s.usedLifelines },
        hiddenOptions: [...s.hiddenOptions],
        selected: s.selectedAnswer,
        locked: null,
        isCorrect: null,
        finalWin: 0,
        audienceResult: s.audienceResult,
        phoneResult: s.phoneResult,
        modal: 'none',
        reviewing: false,
        suspenseLeft: SUSPENSE_SECONDS,
        clockLeft: null,
        clockTotal: null,
        timedOut: false,
        hasSavedGame: false,
        lastResult: null,
      };
    }

    case 'SELECT_ANSWER': {
      if (!isAnswering(state.phase) || state.hiddenOptions.includes(action.letter)) return state;
      if (state.selected === action.letter) return state;
      return { ...state, phase: 'selected', selected: action.letter };
    }

    case 'DESELECT': {
      if (state.phase !== 'selected') return state;
      return { ...state, phase: 'thinking', selected: null };
    }

    case 'CONFIRM_FINAL': {
      if (state.phase !== 'selected' || !state.selected) return state;
      return { ...state, phase: 'suspense', locked: state.selected, suspenseLeft: SUSPENSE_SECONDS };
    }

    case 'TICK_SUSPENSE': {
      if (state.phase !== 'suspense') return state;
      const left = state.suspenseLeft - 1;
      return left <= 0 ? reveal(state) : { ...state, suspenseLeft: left };
    }

    case 'NEXT_QUESTION': {
      if (state.phase !== 'revealed' || !state.isCorrect) return state;
      if (state.status === 'won') return { ...state, phase: 'finished' };
      return {
        ...state,
        phase: 'thinking',
        questionIndex: state.questionIndex + 1,
        hiddenOptions: [],
        selected: null,
        locked: null,
        isCorrect: null,
        audienceResult: null,
        phoneResult: null,
        suspenseLeft: SUSPENSE_SECONDS,
      };
    }

    case 'GO_TO_RESULTS': {
      if (state.phase !== 'revealed' || state.isCorrect) return state;
      return { ...state, phase: 'finished' };
    }

    case 'GO_HOME': {
      if (state.phase === 'start') return state;
      // Возврат на главную не сбрасывает игру: прогресс уже лежит в localStorage,
      // а на стартовом экране появится «Продолжить · вопрос N · сумма».
      const advanced = state.phase === 'revealed' && state.isCorrect === true && state.status === 'playing';
      const inProgress =
        state.status === 'playing' &&
        (state.phase === 'thinking' || state.phase === 'selected' || state.phase === 'suspense' || advanced);
      if (inProgress) {
        return {
          ...state,
          phase: 'start',
          modal: 'none',
          reviewing: false,
          hasSavedGame: true,
          questionIndex: advanced ? Math.min(state.questionIndex + 1, QUESTION_COUNT - 1) : state.questionIndex,
          lastResult: null,
        };
      }
      // Игра уже завершена (финал, вскрытый неверный ответ или последний вопрос) — показываем её итог
      return {
        ...state,
        phase: 'start',
        modal: 'none',
        reviewing: false,
        hasSavedGame: false,
        lastResult: {
          status: state.status as Exclude<GameStatus, 'playing'>,
          win: state.finalWin,
          questionIndex: state.questionIndex,
          timedOut: state.timedOut,
        },
      };
    }

    case 'USE_FIFTY_FIFTY': {
      if (!isAnswering(state.phase) || state.usedLifelines.fiftyFifty) return state;
      const selectionRemoved = state.selected !== null && action.hidden.includes(state.selected);
      // Если зал уже голосовал, голоса убранных вариантов перераспределяем между оставшимися — сумма снова 100%
      const audienceResult = state.audienceResult
        ? renormalizePoll(state.audienceResult, action.hidden)
        : state.audienceResult;
      return {
        ...state,
        usedLifelines: { ...state.usedLifelines, fiftyFifty: true },
        hiddenOptions: action.hidden,
        audienceResult,
        ...(selectionRemoved ? { selected: null, phase: 'thinking' as const } : {}),
      };
    }

    case 'USE_AUDIENCE': {
      if (!isAnswering(state.phase) || state.usedLifelines.audience) return state;
      return {
        ...state,
        usedLifelines: { ...state.usedLifelines, audience: true },
        audienceResult: action.poll,
        modal: 'audience',
      };
    }

    case 'START_PHONE_PICK': {
      if (!isAnswering(state.phase)) return state;
      return { ...state, modal: 'phone-pick' };
    }

    case 'MAKE_PHONE_CALL': {
      if (!isAnswering(state.phase)) return state;
      return {
        ...state,
        usedLifelines: { ...state.usedLifelines, phone: true },
        phoneResult: action.result,
        modal: 'phone-call',
      };
    }

    case 'OPEN_MODAL':
      return { ...state, modal: action.modal, reviewing: true };

    case 'CLOSE_MODAL':
      return { ...state, modal: 'none', reviewing: false };

    case 'WALK_AWAY': {
      if (!isAnswering(state.phase)) return state;
      return walkAway(state, action.timedOut === true);
    }

    case 'TICK_CLOCK': {
      if (state.clockLeft === null || !isAnswering(state.phase)) return state;
      const left = state.clockLeft - 1;
      return left <= 0 ? walkAway(state, true) : { ...state, clockLeft: left };
    }

    case 'SET_CLOCK': {
      if (state.phase === 'start') return state;
      return { ...state, clockLeft: action.seconds, clockTotal: action.seconds };
    }

    default:
      return state;
  }
}

/**
 * Превращает состояние интерфейса в то, что кладём в localStorage.
 * Хитрость: сразу после верного ответа сохраняем уже СЛЕДУЮЩИЙ вопрос,
 * а после неверного — итоговый «проигрыш», чтобы перезагрузка страницы не позволяла переиграть вскрытый ответ.
 */
export function deriveSaved(state: GameState): SavedState | null {
  if (state.phase === 'start') return null;
  const advanced = state.phase === 'revealed' && state.isCorrect === true;
  return {
    version: 1,
    status: state.status,
    currentQuestionIndex: advanced ? Math.min(state.questionIndex + 1, QUESTION_COUNT - 1) : state.questionIndex,
    questionSet: [...state.questionSet],
    usedLifelines: state.usedLifelines,
    hiddenOptions: advanced ? [] : state.hiddenOptions,
    selectedAnswer: advanced || state.phase === 'thinking' ? null : (state.locked ?? state.selected),
    finalWin: state.finalWin,
    audienceResult: advanced ? null : state.audienceResult,
    phoneResult: advanced ? null : state.phoneResult,
    updatedAt: new Date().toISOString(),
  };
}
