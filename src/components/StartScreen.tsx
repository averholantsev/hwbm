import type { CSSProperties } from 'react';
import { MuteButton, SnowflakeIcon } from './ui';
import { formatRub, prizeAt } from '../game/prizes';
import type { GameActions } from '../game/useGame';
import type { LastResult } from '../game/reducer';
import type { Settings } from '../game/types';

/** Кольцо-логотип с надписью по дуге — как в референсе. */
function LogoRing() {
  const spokes = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg viewBox="0 0 220 220" className="logo-ring h-44 w-44 sm:h-52 sm:w-52" role="img" aria-label="Кто хочет стать миллионером?">
      <defs>
        <path id="arc-top" d="M 110,110 m -78,0 a 78,78 0 1,1 156,0" />
        <path id="arc-bottom" d="M 110,110 m -92,0 a 92,92 0 1,0 184,0" />
        <linearGradient id="logo-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2f7a" />
          <stop offset="1" stopColor="#070f36" />
        </linearGradient>
        <radialGradient id="logo-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#3f66f5" stopOpacity="0.9" />
          <stop offset="1" stopColor="#3f66f5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="110" cy="110" r="106" fill="url(#logo-fill)" stroke="#c9d8ff" strokeWidth="2.5" />
      <circle cx="110" cy="110" r="66" fill="url(#logo-glow)" />
      <circle cx="110" cy="110" r="64" fill="none" stroke="#ffb324" strokeWidth="1.5" strokeDasharray="2 6" />
      {/* «Спирограф» из линий — как на танцполе студии */}
      <g stroke="#7cc7ff" strokeWidth="1.2" opacity="0.85">
        {spokes.map((a) => (
          <line
            key={a}
            x1={110 + 22 * Math.cos(((a + 90) * Math.PI) / 180)}
            y1={110 + 22 * Math.sin(((a + 90) * Math.PI) / 180)}
            x2={110 + 60 * Math.cos((a * Math.PI) / 180)}
            y2={110 + 60 * Math.sin((a * Math.PI) / 180)}
          />
        ))}
      </g>
      <g stroke="#3ee862" strokeWidth="1.2" opacity="0.8">
        {spokes.map((a) => (
          <line
            key={a}
            x1={110 + 10 * Math.cos((a * Math.PI) / 180)}
            y1={110 + 10 * Math.sin((a * Math.PI) / 180)}
            x2={110 + 60 * Math.cos(((a + 135) * Math.PI) / 180)}
            y2={110 + 60 * Math.sin(((a + 135) * Math.PI) / 180)}
          />
        ))}
      </g>
      <circle cx="110" cy="110" r="22" fill="#070f36" stroke="#c9d8ff" strokeWidth="1.5" />
      <text fill="#ffb324" fontSize="30" fontWeight="700" textAnchor="middle" x="110" y="121" fontFamily="Oswald, Arial Narrow, sans-serif">
        ?
      </text>
      <text fill="#ffffff" fontSize="14" fontWeight="600" letterSpacing="3" fontFamily="Oswald, Arial Narrow, sans-serif">
        <textPath href="#arc-top" startOffset="50%" textAnchor="middle">
          КТО ХОЧЕТ СТАТЬ
        </textPath>
      </text>
      <text fill="#ffffff" fontSize="14" fontWeight="600" letterSpacing="2.5" fontFamily="Oswald, Arial Narrow, sans-serif">
        <textPath href="#arc-bottom" startOffset="50%" textAnchor="middle">
          МИЛЛИОНЕРОМ?
        </textPath>
      </text>
    </svg>
  );
}

function lastResultLine(result: LastResult): string {
  if (result.status === 'won') return `В прошлой игре вы выиграли главный приз — ${formatRub(result.win)}!`;
  if (result.status === 'lost') {
    return result.win > 0 ? `В прошлой игре вы выиграли ${formatRub(result.win)}.` : 'В прошлый раз, увы, не повезло — попробуйте ещё!';
  }
  // Игрок забрал деньги или не успел с ответом
  if (result.timedOut) {
    return result.win > 0
      ? `В прошлой игре время вышло — вы забрали ${formatRub(result.win)}.`
      : 'В прошлой игре время вышло — попробуйте ещё раз!';
  }
  return result.win > 0
    ? `В прошлой игре вы забрали ${formatRub(result.win)}.`
    : 'В прошлой игре вы закончили без выигрыша — попробуйте ещё раз!';
}

export function StartScreen({
  hasSavedGame,
  savedQuestionIndex,
  lastResult,
  settings,
  actions,
}: {
  hasSavedGame: boolean;
  savedQuestionIndex: number;
  lastResult: LastResult | null;
  settings: Settings;
  actions: GameActions;
}) {
  const float = (delay: string): CSSProperties => ({ animationDelay: delay });
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <div className="absolute right-4 top-4">
        <MuteButton muted={settings.muted} onClick={actions.toggleMute} />
      </div>

      {/* Парящие снежинки по углам */}
      <SnowflakeIcon className="animate-float absolute left-[8%] top-[18%] hidden h-10 w-10 text-ice-200/50 md:block" />
      <SnowflakeIcon className="animate-float absolute right-[10%] top-[30%] hidden h-8 w-8 text-ice-200/40 md:block" />
      <span className="animate-float absolute left-[14%] bottom-[16%] hidden text-4xl md:block" style={float('1.5s')} aria-hidden>
        🎄
      </span>
      <span className="animate-float absolute right-[12%] bottom-[14%] hidden text-4xl md:block" style={float('2.8s')} aria-hidden>
        🎁
      </span>

      <LogoRing />

      <h1 className="mt-6 text-2xl font-semibold uppercase tracking-[0.18em] text-ice-100 sm:text-4xl">
        Кто хочет стать <span className="text-gold-300">миллионером</span>?
      </h1>
      <p className="mt-2 text-base tracking-[0.35em] text-gold-300 sm:text-lg">· Новогодний выпуск ·</p>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ice-200 sm:text-base">
        15 вопросов, несгораемые суммы и три подсказки. Выясните, кто в компании настоящий знаток новогодних традиций.
      </p>

      {lastResult && (
        <p className="animate-fade-up mt-4 rounded-full border border-ice-200/20 bg-night-900/60 px-4 py-1.5 text-sm text-ice-200">
          {lastResultLine(lastResult)}
        </p>
      )}

      <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
        {hasSavedGame ? (
          <>
            <button type="button" className="btn btn-gold px-9 py-3.5 text-xl" onClick={actions.continueGame} autoFocus>
              Продолжить · вопрос {savedQuestionIndex + 1} · {formatRub(prizeAt(savedQuestionIndex))}
            </button>
            <button type="button" className="btn btn-ghost px-7 py-3.5 text-lg" onClick={() => actions.openModal('new-game')}>
              Начать заново
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-gold px-9 py-3.5 text-xl" onClick={actions.startNewGame} autoFocus>
            Начать игру
          </button>
        )}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => actions.openModal('rules')}>
          Правила
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => actions.openModal('settings')}>
          Настройки
        </button>
      </div>
      <p className="mt-6 text-xs text-ice-300/80">Звук включится после первого клика — так требуют браузеры 🎵</p>
    </div>
  );
}
