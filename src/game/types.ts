/**
 * Общие типы игры: вопросы, варианты, подсказки, сохранённое состояние.
 */

export type Letter = 'A' | 'B' | 'C' | 'D';

export const LETTERS: readonly Letter[] = ['A', 'B', 'C', 'D'] as const;

export interface AnswerOption {
  letter: Letter;
  text: string;
}

/** Три ступени сложности — влияют на «уверенность» зала и друга на том конце провода. */
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Question {
  /** Номер вопроса 1–15 */
  id: number;
  difficulty: Difficulty;
  text: string;
  options: AnswerOption[];
  correct: Letter;
  /** Реплика ведущего после вскрытия ответа */
  comment: string;
}

export type LifelineKey = 'fiftyFifty' | 'audience' | 'phone';

export interface UsedLifelines {
  fiftyFifty: boolean;
  audience: boolean;
  phone: boolean;
}

export type GameStatus = 'playing' | 'won' | 'lost' | 'walked_away';

/** Результаты голосования зала; ключи — только видимые (не убранные 50:50) варианты. */
export type AudiencePoll = Partial<Record<Letter, number>>;

export type PhoneVerdict = 'confident' | 'unsure-correct' | 'unsure-wrong' | 'unknown';

export interface PhoneResult {
  friendId: string;
  verdict: PhoneVerdict;
  letter: Letter | null;
  text: string;
}

/** То, что лежит в localStorage под ключом wwbm_new_year_state. */
export interface SavedState {
  version: 1;
  status: GameStatus;
  currentQuestionIndex: number;
  /** Для каждой позиции 0–14 — номер набора вопросов (0 или 1). В старых сохранениях отсутствует → первый набор. */
  questionSet?: number[];
  usedLifelines: UsedLifelines;
  hiddenOptions: Letter[];
  selectedAnswer: Letter | null;
  finalWin: number;
  audienceResult: AudiencePoll | null;
  phoneResult: PhoneResult | null;
  updatedAt: string;
}

/** Таймер на размышление (опционально): выкл / классический / щадящий. */
export type ClockMode = 'off' | 'classic' | 'relaxed';

export interface Settings {
  muted: boolean;
  clockMode: ClockMode;
}
