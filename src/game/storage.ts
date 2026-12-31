import type { AudiencePoll, GameStatus, Letter, PhoneResult, SavedState, Settings, UsedLifelines } from './types';
import { QUESTION_COUNT } from './prizes';
import { isQuestionSet } from './questions';

export const STORAGE_KEY = 'wwbm_new_year_state';
export const SETTINGS_KEY = 'wwbm_new_year_settings';

const STATUSES: readonly GameStatus[] = ['playing', 'won', 'lost', 'walked_away'];

const DEFAULT_SETTINGS: Settings = { muted: false, clockMode: 'off' };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isLetter = (v: unknown): v is Letter => v === 'A' || v === 'B' || v === 'C' || v === 'D';

function parseLetters(v: unknown): Letter[] | null {
  if (!Array.isArray(v) || !v.every(isLetter)) return null;
  return v;
}

function parseUsedLifelines(v: unknown): UsedLifelines | null {
  if (!isRecord(v)) return null;
  const { fiftyFifty, audience, phone } = v;
  if (typeof fiftyFifty !== 'boolean' || typeof audience !== 'boolean' || typeof phone !== 'boolean') return null;
  return { fiftyFifty, audience, phone };
}

function parseAudiencePoll(v: unknown): AudiencePoll | null {
  if (!isRecord(v)) return null;
  const poll: Partial<Record<Letter, number>> = {};
  for (const [key, value] of Object.entries(v)) {
    if (!isLetter(key) || typeof value !== 'number') return null;
    poll[key] = value;
  }
  return poll;
}

function parsePhoneResult(v: unknown): PhoneResult | null {
  if (!isRecord(v)) return null;
  const { friendId, verdict, letter, text } = v;
  const verdicts: PhoneResult['verdict'][] = ['confident', 'unsure-correct', 'unsure-wrong', 'unknown'];
  if (typeof friendId !== 'string' || typeof text !== 'string') return null;
  if (typeof verdict !== 'string' || !verdicts.includes(verdict as PhoneResult['verdict'])) return null;
  if (letter !== null && !isLetter(letter)) return null;
  return { friendId, verdict: verdict as PhoneResult['verdict'], letter, text };
}

function safeParse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function read(key: string): unknown {
  try {
    return safeParse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Приватный режим или переполнение — игра продолжает работать без сохранения
  }
}

/** Читает сохранённую игру. Если данные повреждены или чужого формата — считает, что сохранения нет. */
export function loadState(): SavedState | null {
  const data = read(STORAGE_KEY);
  if (!isRecord(data) || data.version !== 1) return null;
  if (typeof data.status !== 'string' || !STATUSES.includes(data.status as GameStatus)) return null;
  if (typeof data.currentQuestionIndex !== 'number' || !Number.isInteger(data.currentQuestionIndex)) return null;
  if (data.currentQuestionIndex < 0 || data.currentQuestionIndex >= QUESTION_COUNT) return null;

  const usedLifelines = parseUsedLifelines(data.usedLifelines);
  const hiddenOptions = parseLetters(data.hiddenOptions);
  if (!usedLifelines || !hiddenOptions) return null;

  const audienceResult = data.audienceResult === null ? null : parseAudiencePoll(data.audienceResult);
  const phoneResult = data.phoneResult === null ? null : parsePhoneResult(data.phoneResult);
  if (audienceResult === null && data.audienceResult !== null) return null;
  if (phoneResult === null && data.phoneResult !== null) return null;

  return {
    version: 1,
    status: data.status as GameStatus,
    currentQuestionIndex: data.currentQuestionIndex,
    // Старые сохранения (до второго набора вопросов) поля не имеют — тогда продолжаем первый набор
    questionSet: isQuestionSet(data.questionSet) ? data.questionSet : undefined,
    usedLifelines,
    hiddenOptions,
    selectedAnswer: isLetter(data.selectedAnswer) ? data.selectedAnswer : null,
    finalWin: typeof data.finalWin === 'number' && data.finalWin >= 0 ? data.finalWin : 0,
    audienceResult,
    phoneResult,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date(0).toISOString(),
  };
}

export function saveState(state: SavedState): void {
  write(STORAGE_KEY, { ...state, updatedAt: new Date().toISOString() });
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // см. write()
  }
}

export function loadSettings(): Settings {
  const data = read(SETTINGS_KEY);
  if (!isRecord(data)) return DEFAULT_SETTINGS;
  const modes: Settings['clockMode'][] = ['off', 'classic', 'relaxed'];
  const clockMode = modes.includes(data.clockMode as Settings['clockMode'])
    ? (data.clockMode as Settings['clockMode'])
    : DEFAULT_SETTINGS.clockMode;
  return { muted: data.muted === true, clockMode };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}
