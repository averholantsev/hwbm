/**
 * Менеджер звука: 7 треков из public/audio + синтезированные короткие звуки (тики, клики).
 * В скобках — оригинальные названия файлов, чтобы было понятно, какой трек где звучит.
 */

export type TrackName =
  | 'roundStart'
  | 'firstQuestion'
  | 'roundLoop'
  | 'timeRunningOut'
  | 'correct'
  | 'wrong'
  | 'lifeline';

interface TrackConfig {
  file: string;
  loop: boolean;
  volume: number;
}

const TRACKS: Record<TrackName, TrackConfig> = {
  /** «Старт игрового раунда» — интро в начале игры и фанфары на победе */
  roundStart: { file: 'round-start.mp3', loop: false, volume: 0.85 },
  /** «Первый вопрос» — подложка, пока звучит первый вопрос */
  firstQuestion: { file: 'first-question.mp3', loop: false, volume: 0.6 },
  /** «музыка во время раунда» — фоновая, пока игрок размышляет */
  roundLoop: { file: 'round-loop.mp3', loop: true, volume: 0.5 },
  /** «Музыка для окончания времени» — 5-секундная интрига и таймер на размышление */
  timeRunningOut: { file: 'time-running-out.mp3', loop: true, volume: 0.8 },
  /** «Правильный ответ» */
  correct: { file: 'correct.mp3', loop: false, volume: 0.9 },
  /** «Неправильный ответ» */
  wrong: { file: 'wrong.mp3', loop: false, volume: 0.9 },
  /** «Музыка для подсказки» — пока открыта подсказка */
  lifeline: { file: 'lifeline.mp3', loop: true, volume: 0.55 },
};

const assetUrl = (file: string): string => `${import.meta.env.BASE_URL}audio/${file}`;

export interface PlayOptions {
  fadeMs?: number;
  /** С какой секунды начинать */
  from?: number;
  /** Переопределить штатную громкость трека */
  volume?: number;
  /** Вызывается, когда трек дочитан до конца (для цепочек «интро → подложка») */
  onEnd?: () => void;
}

class SoundManager {
  private elements = new Map<TrackName, HTMLAudioElement>();
  private fadeTimers = new Map<TrackName, number>();
  private stopping = new Set<TrackName>();
  private endHandlers = new Map<TrackName, Set<() => void>>();
  private ctx: AudioContext | null = null;
  private muted = false;

  private element(name: TrackName): HTMLAudioElement {
    let el = this.elements.get(name);
    if (!el) {
      const cfg = TRACKS[name];
      el = new Audio(assetUrl(cfg.file));
      el.loop = cfg.loop;
      el.volume = cfg.volume;
      el.preload = 'auto';
      el.addEventListener('ended', () => {
        const handlers = this.endHandlers.get(name);
        this.endHandlers.delete(name);
        handlers?.forEach((fn) => fn());
      });
      this.elements.set(name, el);
    }
    return el;
  }

  /** Вызвать после первого жеста пользователя — браузеры не дают звук без этого. */
  unlock(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    // Прогреваем стингеры, чтобы «верно/неверно» звучали мгновенно
    this.element('correct').load();
    this.element('wrong').load();
  }

  get isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    for (const el of this.elements.values()) el.muted = muted;
  }

  isPlaying(name: TrackName): boolean {
    const el = this.elements.get(name);
    if (!el || el.paused) return false;
    // Трек, который сейчас затухает перед остановкой, считаем уже не играющим
    return !this.stopping.has(name);
  }

  play(name: TrackName, options: PlayOptions = {}): void {
    const el = this.element(name);
    const target = options.volume ?? TRACKS[name].volume;
    this.cancelFade(name);
    this.stopping.delete(name);
    if (options.from !== undefined) {
      try {
        el.currentTime = options.from;
      } catch {
        // Не успел загрузиться — начнём с начала
      }
    }
    if (options.onEnd) {
      // Новый обработчик заменяет старый, чтобы цепочки не задваивались
      this.endHandlers.set(name, new Set([options.onEnd]));
    }
    el.muted = this.muted;
    if (options.fadeMs) {
      el.volume = 0;
      this.fade(name, target, options.fadeMs);
    } else {
      el.volume = target;
    }
    void el.play().catch(() => {
      // Автозапуск запрещён до первого клика — молча пропускаем
    });
  }

  stop(name: TrackName, fadeMs = 0): void {
    const el = this.elements.get(name);
    if (!el || el.paused) return;
    this.endHandlers.delete(name);
    if (fadeMs > 0) {
      this.stopping.add(name);
      this.fade(name, 0, fadeMs, () => {
        this.stopping.delete(name);
        el.pause();
      });
    } else {
      this.cancelFade(name);
      el.pause();
    }
  }

  /** Временно приглушить трек (например, фоновую музыку во время подсказки). */
  duck(name: TrackName, volume: number, fadeMs = 400): void {
    const el = this.elements.get(name);
    // Если трек уже останавливается — не трогаем его, иначе «воскресим» затухающую музыку
    if (!el || el.paused || this.stopping.has(name)) return;
    this.fade(name, volume, fadeMs);
  }

  /** Вернуть трек к его штатной громкости. */
  restore(name: TrackName, fadeMs = 400): void {
    const el = this.elements.get(name);
    if (!el || el.paused || this.stopping.has(name)) return;
    this.fade(name, TRACKS[name].volume, fadeMs);
  }

  stopAll(fadeMs = 300): void {
    for (const name of Object.keys(TRACKS) as TrackName[]) this.stop(name, fadeMs);
  }

  private fade(name: TrackName, to: number, ms: number, done?: () => void): void {
    this.cancelFade(name);
    const el = this.element(name);
    const from = el.volume;
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / ms);
      el.volume = from + (to - from) * progress;
      if (progress >= 1) {
        this.cancelFade(name);
        done?.();
      }
    }, 30);
    this.fadeTimers.set(name, timer);
  }

  private cancelFade(name: TrackName): void {
    const timer = this.fadeTimers.get(name);
    if (timer !== undefined) {
      window.clearInterval(timer);
      this.fadeTimers.delete(name);
    }
  }

  // ───── Синтезированные звуки (Web Audio) ─────

  private tone(freq: number, duration: number, type: OscillatorType, gain: number, delay = 0): void {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  /** Щелчок таймера; urgent — выше тоном, для последних секунд. */
  tick(urgent = false): void {
    this.tone(urgent ? 1900 : 1300, 0.05, 'square', 0.045);
  }

  /** Мягкий клик кнопок интерфейса. */
  click(): void {
    this.tone(900, 0.04, 'triangle', 0.07);
  }

  /** Короткий блип при выборе варианта. */
  select(): void {
    this.tone(520, 0.09, 'sine', 0.12);
    this.tone(780, 0.1, 'sine', 0.09, 0.06);
  }

  /** Мягкий аккорд для итогового экрана. */
  chime(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.6, 'sine', 0.1, i * 0.11));
  }

  /** Низкий «бум» для трагического финала. */
  thud(): void {
    this.tone(110, 0.6, 'sine', 0.18);
    this.tone(82, 0.8, 'sine', 0.14, 0.05);
  }
}

export const sound = new SoundManager();

// В dev-режиме менеджер доступен из консоли (window.__sound) — удобно проверять хореографию звука
if (import.meta.env.DEV) {
  (window as unknown as { __sound: SoundManager }).__sound = sound;
}
