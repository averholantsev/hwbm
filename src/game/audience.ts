import type { AudiencePoll, Letter, Question } from './types';

/**
 * «Помощь зала»: правдоподобное распределение голосов.
 * Правильный ответ всегда лидирует, но чем сложнее вопрос — тем сильнее разброс.
 * После «50:50» зал голосует только по двум оставшимся вариантам.
 */
const CORRECT_SHARE: Record<Question['difficulty'], readonly [number, number]> = {
  easy: [62, 90],
  medium: [46, 72],
  hard: [32, 58],
};

const CORRECT_SHARE_AFTER_FIFTY: Record<Question['difficulty'], readonly [number, number]> = {
  easy: [80, 95],
  medium: [66, 86],
  hard: [52, 72],
};

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

export function simulateAudience(question: Question, hidden: readonly Letter[]): AudiencePoll {
  const visible = question.options.map((o) => o.letter).filter((l) => !hidden.includes(l));
  const wrong = visible.filter((l) => l !== question.correct);
  const [min, max] = (visible.length === 2 ? CORRECT_SHARE_AFTER_FIFTY : CORRECT_SHARE)[question.difficulty];

  const correctShare = randInt(min, max);
  const rest = 100 - correctShare;

  // Экспоненциальные веса дают «живое», неровное разбиение остатка между неверными вариантами
  const weights = wrong.map(() => -Math.log(Math.random()));
  const weightSum = weights.reduce((a, b) => a + b, 0) || 1;

  const raw = {} as Record<Letter, number>;
  for (const l of visible) raw[l] = 0;
  raw[question.correct] = correctShare;
  wrong.forEach((l, i) => {
    raw[l] = (rest * (weights[i] ?? 0)) / weightSum;
  });

  return roundToHundred(raw, visible, question.correct);
}

/**
 * После «50:50», когда часть вариантов убрана, голоса скрытых вариантов пропорционально
 * перераспределяются между оставшимися — проценты на экране снова сходятся к 100.
 */
export function renormalizePoll(poll: AudiencePoll, hidden: readonly Letter[]): AudiencePoll {
  const visible = (Object.keys(poll) as Letter[]).filter((l) => poll[l] !== undefined && !hidden.includes(l));
  const total = visible.reduce((sum, l) => sum + (poll[l] ?? 0), 0);
  if (visible.length === 0 || total <= 0) return poll;

  const raw = {} as Record<Letter, number>;
  let leader = visible[0] as Letter;
  for (const l of visible) {
    raw[l] = ((poll[l] ?? 0) / total) * 100;
    if (raw[l] > raw[leader]) leader = l;
  }
  return roundToHundred(raw, visible, leader);
}

/** Округляем до целых процентов с суммой 100 и гарантией, что лидер остаётся строго первым. */
function roundToHundred(raw: Record<Letter, number>, letters: Letter[], leader: Letter): AudiencePoll {
  const result = {} as Record<Letter, number>;
  let sum = 0;
  for (const l of letters) {
    result[l] = Math.floor(raw[l] ?? 0);
    sum += result[l];
  }
  const byRemainder = [...letters].sort((a, b) => (raw[b] ?? 0) - (raw[a] ?? 0));
  for (let i = 0; sum < 100; i++, sum++) {
    const l = byRemainder[i % byRemainder.length] as Letter;
    result[l] += 1;
  }
  for (const l of letters) {
    if (l !== leader && result[l] >= result[leader]) {
      result[l] -= 1;
      result[leader] += 1;
    }
  }
  return result;
}
