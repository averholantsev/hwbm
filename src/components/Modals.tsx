import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AudiencePoll, Letter, PhoneResult, Settings } from '../game/types';
import { LETTERS } from '../game/types';
import { PHONE_FRIENDS, friendById } from '../game/phoneFriend';
import type { PhoneFriend } from '../game/phoneFriend';
import { cn } from '../utils/cn';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

/** Универсальное модальное окно. Esc и клик по подложке закрывают. */
export function Modal({ title, onClose, children, footer, wide = false }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn('modal-panel animate-zoom', wide && 'modal-panel--wide')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-ice-200/15 px-5 py-3.5 sm:px-6">
          <h2 className="text-lg sm:text-xl font-semibold tracking-wide text-gold-300">{title}</h2>
          <button
            type="button"
            className="btn btn-ghost !px-2.5 !py-1 text-base"
            onClick={onClose}
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>
        <div className="px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-ice-200/15 px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/** Диаграмма «Помощи зала»: столбцы вырастают при открытии. */
export function AudienceModal({ poll, onClose }: { poll: AudiencePoll; onClose: () => void }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setGrown(true), 120);
    return () => window.clearTimeout(id);
  }, []);

  const letters = LETTERS.filter((l): l is Letter => poll[l] !== undefined);
  const max = Math.max(...letters.map((l) => poll[l] ?? 0));

  return (
    <Modal
      title="Помощь зала"
      onClose={onClose}
      wide
      footer={
        <button type="button" className="btn btn-gold" onClick={onClose}>
          Спасибо! Вернуться к вопросу
        </button>
      }
    >
      <p className="mb-5 text-center text-ice-200">Зал проголосовал. Вот что думают зрители:</p>
      <div className="flex h-64 items-end justify-center gap-3 sm:h-72 sm:gap-8">
        {letters.map((letter) => {
          const value = poll[letter] ?? 0;
          const leader = value === max && value > 0;
          return (
            <div key={letter} className="flex h-full w-14 flex-col items-center gap-2 sm:w-24">
              <span className={cn('text-lg font-bold tabular-nums sm:text-2xl', leader ? 'text-gold-300' : 'text-ice-100')}>
                {value}%
              </span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className={cn('poll-bar w-full', leader && 'poll-bar--leader')}
                  style={{ height: grown ? `${Math.max(3, value)}%` : '0%', transition: 'height 1.6s cubic-bezier(.2,.9,.3,1)' }}
                />
              </div>
              <span className="w-full rounded-md border border-ice-200/40 bg-royal-700 py-1.5 text-center font-bold text-gold-300">
                {letter}
              </span>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/** Выбор, кому звонить. Подсказка расходуется только после выбора друга. */
export function PhonePickModal({ onPick, onClose }: { onPick: (friend: PhoneFriend) => void; onClose: () => void }) {
  return (
    <Modal
      title="Звонок другу"
      onClose={onClose}
      wide
      footer={
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Передумал, вернуться к вопросу
        </button>
      }
    >
      <p className="mb-4 text-center text-ice-200">Кому звоним? У вас есть 30 секунд — как в настоящем шоу.</p>
      <div className="grid grid-cols-2 gap-3">
        {PHONE_FRIENDS.map((friend) => (
          <button
            key={friend.id}
            type="button"
            className="friend-card flex items-center gap-3 rounded-xl border border-ice-200/25 bg-night-900/60 p-3 text-left"
            onClick={() => onPick(friend)}
          >
            <span
              className="flex h-12 w-12 flex-none items-center justify-center rounded-full border-2 text-3xl"
              style={{ borderColor: friend.color, boxShadow: `0 0 18px ${friend.color}55` }}
            >
              {friend.emoji}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ice-100">{friend.name}</span>
              <span className="block text-xs text-ice-300">{friend.tagline}</span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}

type CallStage = 'calling' | 'hello' | 'talking' | 'done';

const VERDICT_STYLE: Record<PhoneResult['verdict'], { label: string; className: string }> = {
  confident: { label: 'Уверен в ответе', className: 'bg-win-600/50 text-win-300 border-win-400/50' },
  'unsure-correct': { label: 'Сомневается', className: 'bg-gold-500/40 text-gold-200 border-gold-400/50' },
  'unsure-wrong': { label: 'Сомневается', className: 'bg-gold-500/40 text-gold-200 border-gold-400/50' },
  unknown: { label: 'Не знает ответа', className: 'bg-slate-600/50 text-slate-200 border-slate-400/50' },
};

/** Имитация звонка: гудки → «Алло?» → печатающийся ответ друга. */
export function PhoneCallModal({ result, reviewing, onClose }: { result: PhoneResult; reviewing: boolean; onClose: () => void }) {
  const friend = friendById(result.friendId);
  const [stage, setStage] = useState<CallStage>(reviewing ? 'done' : 'calling');
  const [typed, setTyped] = useState(reviewing ? result.text.length : 0);

  useEffect(() => {
    if (reviewing) return;
    const hello = window.setTimeout(() => setStage('hello'), 2400);
    const talking = window.setTimeout(() => setStage('talking'), 3100);
    return () => {
      window.clearTimeout(hello);
      window.clearTimeout(talking);
    };
  }, [reviewing]);

  useEffect(() => {
    if (stage !== 'talking') return;
    if (typed >= result.text.length) {
      setStage('done');
      return;
    }
    const id = window.setTimeout(() => setTyped((n) => n + 1), 26);
    return () => window.clearTimeout(id);
  }, [stage, typed, result.text.length]);

  const verdict = VERDICT_STYLE[result.verdict];

  return (
    <Modal
      title={reviewing ? 'Звонок другу — повтор' : 'Звонок другу'}
      onClose={onClose}
      footer={
        stage === 'done' ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className={cn('rounded-full border px-3 py-1 text-xs font-semibold', verdict.className)}>{verdict.label}</span>
            <button type="button" className="btn btn-gold" onClick={onClose} autoFocus>
              Спасибо! Вернуться к вопросу
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col items-center">
        <div className="relative h-24 w-24">
          {stage === 'calling' && (
            <>
              <span className="phone-ring" />
              <span className="phone-ring phone-ring--delay" />
            </>
          )}
          <div
            className="flex h-full w-full items-center justify-center rounded-full border-2 bg-royal-800 text-6xl"
            style={{ borderColor: friend.color, boxShadow: `0 0 28px ${friend.color}66` }}
          >
            {friend.emoji}
          </div>
        </div>
        <div className="mt-3 text-xl font-semibold text-ice-100">{friend.name}</div>
        <div className="text-sm text-ice-300">
          {stage === 'calling' && 'Идёт вызов… 📞'}
          {stage === 'hello' && 'Алло? Слышу вас!'}
        </div>
      </div>
      <div className="mt-4 min-h-24 rounded-xl border border-ice-200/20 bg-night-900/70 p-4 text-base leading-relaxed text-ice-100">
        {stage === 'calling' ? (
          <span className="text-ice-300">Длинные гудки…</span>
        ) : stage === 'hello' ? (
          <span className="text-ice-300">— Алло?</span>
        ) : (
          <span className={cn(stage === 'talking' && 'typing-caret')}>{result.text.slice(0, typed)}</span>
        )}
      </div>
    </Modal>
  );
}

export function ConfirmModal({
  title,
  text,
  confirmLabel,
  cancelLabel = 'Отмена',
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  text: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={cn('btn', danger ? 'btn-danger' : 'btn-gold')} onClick={onConfirm} autoFocus>
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-base leading-relaxed text-ice-100">{text}</div>
    </Modal>
  );
}

export function RulesModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      title="Правила игры"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-gold" onClick={onClose}>
          Понятно
        </button>
      }
    >
      <ul className="space-y-3 text-[15px] leading-relaxed text-ice-100">
        <li>📊 <b>15 вопросов</b> с нарастающей сложностью — от 500 до 3 000 000 ₽.</li>
        <li>🛡 <b>Несгораемые суммы:</b> 5 000 ₽ (вопрос 5) и 100 000 ₽ (вопрос 10). При ошибке вы получаете последнюю достигнутую несгораемую сумму.</li>
        <li>💰 <b>Забрать деньги</b> можно в любой момент до финального ответа — с суммой за предыдущий вопрос.</li>
        <li>🎁 <b>Подсказки</b> (каждая — один раз за игру): 50:50 убирает два неверных варианта; Помощь зала показывает проценты голосов; Звонок другу — ответ новогоднего персонажа (на сложных вопросах друг может сомневаться).</li>
        <li>⏱ <b>Финальный ответ:</b> выберите вариант, нажмите «Финальный ответ!» — и 5 секунд интриги до вскрытия.</li>
        <li>⌨️ <b>Управление:</b> 1–4 или A–D — выбрать вариант, Enter — финальный ответ / дальше, Esc — закрыть окно, M — звук.</li>
        <li>💾 Прогресс сохраняется автоматически — при перезагрузке страницы игра продолжится с того же вопроса.</li>
      </ul>
    </Modal>
  );
}

const CLOCK_OPTIONS: Array<{ value: Settings['clockMode']; title: string; hint: string }> = [
  { value: 'off', title: 'Без таймера', hint: 'Думайте сколько угодно — как в классических выпусках' },
  { value: 'classic', title: 'Классический', hint: '15 / 30 / 45 секунд на вопросы 1–5 / 6–10 / 11–15' },
  { value: 'relaxed', title: 'Щадящий', hint: '30 / 60 / 90 секунд — для тусовки, где думают вслух' },
];

export function SettingsModal({ settings, onChange, onClose }: { settings: Settings; onChange: (s: Settings) => void; onClose: () => void }) {
  return (
    <Modal
      title="Настройки"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-gold" onClick={onClose}>
          Готово
        </button>
      }
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold tracking-wide text-ice-200">Таймер на размышление</legend>
        {CLOCK_OPTIONS.map((opt) => {
          const active = settings.clockMode === opt.value;
          return (
            <label
              key={opt.value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                active ? 'border-gold-400 bg-gold-400/10' : 'border-ice-200/20 bg-night-900/50 hover:border-ice-200/50',
              )}
            >
              <input
                type="radio"
                name="clock"
                className="mt-1 accent-[#ffb324]"
                checked={active}
                onChange={() => onChange({ ...settings, clockMode: opt.value })}
              />
              <span>
                <span className="block font-semibold text-ice-100">{opt.title}</span>
                <span className="block text-sm text-ice-300">{opt.hint}</span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <p className="mt-4 text-sm leading-relaxed text-ice-300">
        Если время выйдет, игра закончится, а вы уйдёте с суммой за предыдущий вопрос — как в настоящем шоу. Пока открыта
        подсказка, таймер стоит.
      </p>
      <div className="mt-5 border-t border-ice-200/15 pt-4">
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="accent-[#ffb324]" checked={!settings.muted} onChange={() => onChange({ ...settings, muted: !settings.muted })} />
          <span className="text-ice-100">Звук и музыка</span>
        </label>
      </div>
    </Modal>
  );
}
