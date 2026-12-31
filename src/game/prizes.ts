import type { ClockMode } from './types';

/** Денежное дерево: 15 вопросов с возрастающей сложностью. */
export const PRIZES: readonly number[] = [
  500, 1_000, 2_000, 3_000, 5_000, 10_000, 15_000, 25_000, 50_000, 100_000, 200_000, 400_000, 800_000, 1_500_000,
  3_000_000,
] as const;

export const QUESTION_COUNT = PRIZES.length;

/** Индексы (с нуля) несгораемых сумм: вопрос 5 → 5 000 ₽, вопрос 10 → 100 000 ₽. */
export const MILESTONE_INDEXES: readonly number[] = [4, 9];

export const TOP_PRIZE = PRIZES[PRIZES.length - 1] as number;

/** Сколько секунд длится интрига после финального ответа. */
export const SUSPENSE_SECONDS = 5;

const NBSP = '\u00A0';

/** 3000000 → «3 000 000 ₽», 0 → «0 ₽» */
export function formatRub(amount: number): string {
  const digits = Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${digits}${NBSP}₽`;
}

export function prizeAt(index: number): number {
  return PRIZES[index] ?? 0;
}

/** Выигрыш за предыдущий (последний верно отвеченный) вопрос — с этой суммой игрок уходит, если забирает деньги. */
export function winningsBefore(index: number): number {
  return index > 0 ? prizeAt(index - 1) : 0;
}

/** Несгораемая сумма, достигнутая ДО текущего вопроса: 0 / 5 000 / 100 000. */
export function guaranteedAt(index: number): number {
  let guaranteed = 0;
  for (const m of MILESTONE_INDEXES) {
    if (m < index) guaranteed = Math.max(guaranteed, prizeAt(m));
  }
  return guaranteed;
}

export function isMilestone(index: number): boolean {
  return MILESTONE_INDEXES.includes(index);
}

/** Лимит на размышление в секундах или null, если таймер выключен. */
export function clockSecondsFor(index: number, mode: ClockMode): number | null {
  if (mode === 'off') return null;
  if (mode === 'classic') return index < 5 ? 15 : index < 10 ? 30 : 45;
  return index < 5 ? 30 : index < 10 ? 60 : 90;
}
