import type { Letter, PhoneResult, PhoneVerdict, Question } from './types';

/** Новогодние друзья, которым можно позвонить. */
export interface PhoneFriend {
  id: string;
  name: string;
  emoji: string;
  /** Цвет ободка аватара */
  color: string;
  tagline: string;
  greetings: readonly string[];
  confident: readonly string[];
  unsureCorrect: readonly string[];
  unsureWrong: readonly string[];
  unknown: readonly string[];
}

export const PHONE_FRIENDS: readonly PhoneFriend[] = [
  {
    id: 'ded-moroz',
    name: 'Дед Мороз',
    emoji: '🎅',
    color: '#ff5a5a',
    tagline: 'Волшебник, знает всё про праздник',
    greetings: [
      'Алло! Дед Мороз на связи. Хо-хо-хо!',
      'С Новым годом! Дед Мороз слушает.',
      'Алло-алло! Это меня, старика, с праздника оторвали? Ну, говори быстрее!',
    ],
    confident: [
      'Конечно, это «{letter}» — {text}. Это каждый ребёнок знает!',
      'Ну тут и думать нечего: «{letter}», {text}. Уверен на все сто!',
      'Хо-хо-хо! «{letter}» — {text}. Мои волшебные сани дорогу без ошибки находят, и я тоже.',
    ],
    unsureCorrect: [
      'Хм… Наверное, «{letter}» — {text}. Но, честно признаться, не уверен.',
      'Даже борода примёрзла от раздумий… Думаю, «{letter}» — {text}, но обещать не могу.',
      'Ох, непростой вопрос. Склоняюсь к «{letter}» — {text}, хотя уверенности нет.',
    ],
    unsureWrong: [
      'Ох, не старое ли дело… Может быть, «{letter}» — {text}? Но я совсем не уверен.',
      'Дай-ка подумать… «{letter}» — {text}? Не знаю, не знаю, промахнуться боюсь.',
    ],
    unknown: [
      'Прости, дружок, тут даже моя волшебная борода бессильна. Не знаю.',
      'Эх, не подскажу. У меня в мешке подарки, а не ответы на такие вопросы.',
    ],
  },
  {
    id: 'snegurochka',
    name: 'Снегурочка',
    emoji: '❄️',
    color: '#7cc7ff',
    tagline: 'Внучка — нежная, но начитанная',
    greetings: [
      'Алло! Снегурочка у телефона. Здравствуйте!',
      'Привет! Снегурочка слушает вас внимательно.',
      'С Новым годом! Вы дозвонились до Снегурочки.',
    ],
    confident: [
      'Ну конечно, «{letter}» — {text}. Я в этом абсолютно уверена!',
      '«{letter}», {text}. Проверено вместе с дедушкой!',
      '«{letter}» — {text}. Это же известно всем снежинкам!',
    ],
    unsureCorrect: [
      'Мне кажется, «{letter}» — {text}… Но я немного сомневаюсь.',
      'Ох… Пожалуй, «{letter}» — {text}, но я бы не ручалась.',
      'Снежинки шепчут, что «{letter}» — {text}. Только уж очень тихо шепчут.',
    ],
    unsureWrong: [
      'Ой, сложный вопрос… Возможно, «{letter}» — {text}? Не уверена.',
      'Даже не знаю… Может быть, «{letter}» — {text}? Прости, если подведу.',
    ],
    unknown: [
      'Простите, не знаю. Я бы дедушку спросила, но он сейчас на ёлке.',
      'Ой, тут я бессильна — растаю от стыда, но ответа не знаю.',
    ],
  },
  {
    id: 'snegovik',
    name: 'Снеговик',
    emoji: '⛄',
    color: '#ffd27a',
    tagline: 'Из сугроба, боится тепла',
    greetings: [
      'Уф, еле дозвонился! Снеговик на связи.',
      'Алло! Говорю из сугроба, слышно плохо, но постараюсь!',
      'Снеговик у аппарата. Только не включай обогреватель!',
    ],
    confident: [
      'Да это проще простого! «{letter}» — {text}. Я бы морковку на это поставил!',
      '«{letter}» — {text}. Говорю тебе как снеговик снеговику — точно!',
      '«{letter}», {text}. У меня от такого вопроса чуть ведро не упало — ответ же очевиден!',
    ],
    unsureCorrect: [
      'Хм, у меня от раздумий чуть нос не отвалился… Наверное, «{letter}» — {text}.',
      'Не таять бы мне… Кажется, «{letter}» — {text}, но не уверен.',
    ],
    unsureWrong: [
      'Я, может, и таю, но думаю… «{letter}» — {text}? Хотя не уверен.',
      'Ой, метель в голове… «{letter}» — {text}? Не полагайся на меня.',
    ],
    unknown: [
      'Ой, не знаю. У меня в голове только снег и метла.',
      'Прости, не в курсе. Пусть лучше ёлка ответит — она высокая, всё видела.',
    ],
  },
  {
    id: 'zayats',
    name: 'Заяц',
    emoji: '🐰',
    color: '#b6f27a',
    tagline: 'Быстрый, трусливый, но осведомлённый',
    greetings: [
      'Алло! Заяц на связи. Быстрее спрашивай, у меня обед по расписанию!',
      'Привет! Волк далеко, можем спокойно поговорить.',
      'Заяц слушает. Только не говори громко, а то волк услышит.',
    ],
    confident: [
      '«{letter}» — {text}. Это я тебе как заяц говорю — точно!',
      'Да ерунда! «{letter}», {text}. Морковку на это ставить готов!',
      '«{letter}» — {text}. Ну как два апельсина!',
    ],
    unsureCorrect: [
      'Морковки мне на это не дали… Кажется, «{letter}» — {text}, но не уверен.',
      'Уши дрожат… Думаю, «{letter}» — {text}, но могу ошибаться.',
    ],
    unsureWrong: [
      'Хм… Может, «{letter}» — {text}? Не уверен, уши предательски дрожат.',
      'Ой, заячья память… «{letter}» — {text}? Не полагайся на меня.',
    ],
    unknown: [
      'Извини, не в курсе. Спроси у волка — он хотя бы телевизор смотрит.',
      'Не знаю. Я в этих делах как без морковки — никак.',
    ],
  },
] as const;

export function friendById(id: string): PhoneFriend {
  return PHONE_FRIENDS.find((f) => f.id === id) ?? PHONE_FRIENDS[0]!;
}

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)] as T;

const TEMPLATES_BY_VERDICT = {
  confident: 'confident',
  'unsure-correct': 'unsureCorrect',
  'unsure-wrong': 'unsureWrong',
  unknown: 'unknown',
} as const satisfies Record<PhoneVerdict, keyof PhoneFriend>;

/**
 * «Звонок другу»: на первых 10 вопросах друг уверен и даёт верный ответ,
 * на 11–15 может сомневаться — дать верный ответ с оговоркой, ошибиться или признаться, что не знает.
 */
export function simulatePhoneCall(question: Question, hidden: readonly Letter[], friend: PhoneFriend): PhoneResult {
  const visibleWrong = question.options.filter((o) => o.letter !== question.correct && !hidden.includes(o.letter));

  let verdict: PhoneVerdict = 'confident';
  if (question.difficulty === 'hard') {
    const roll = Math.random();
    if (roll < 0.55) verdict = 'unsure-correct';
    else if (roll < 0.85) verdict = 'unsure-wrong';
    else verdict = 'unknown';
  }

  const letter =
    verdict === 'unknown' ? null : verdict === 'unsure-wrong' ? pick(visibleWrong).letter : question.correct;
  const templates = friend[TEMPLATES_BY_VERDICT[verdict]];
  const text = letter === null ? pick(templates) : fillTemplate(pick(templates), question, letter);

  return { friendId: friend.id, verdict, letter, text: `${pick(friend.greetings)} ${text}` };
}

function fillTemplate(template: string, question: Question, letter: Letter): string {
  const option = question.options.find((o) => o.letter === letter);
  const text = option?.text ?? '';
  // Названия вроде «Чародеи» уже в кавычках-ёлочках — второй раз не оборачиваем
  const quoted = text.startsWith('«') ? text : `«${text}»`;
  return template.replace('{letter}', letter).replace('{text}', quoted);
}
