import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface ConfettiHandle {
  /** Небольшой залп (несгораемая сумма) */
  burst(count?: number): void;
  /** Долгий праздник (победа) */
  celebrate(): void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  life: number;
  shape: 'rect' | 'circle';
}

const COLORS = ['#ffb324', '#ffd27a', '#ffffff', '#3f66f5', '#3ee862', '#ff5252', '#7cc7ff'];

/** Конфетти на canvas. Управляется императивно через ref. */
export const Confetti = forwardRef<ConfettiHandle>(function Confetti(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const raf = useRef(0);
  const celebrateUntil = useRef(0);

  useImperativeHandle(ref, () => ({
    burst(count = 80): void {
      spawn(count, window.innerWidth / 2, window.innerHeight * 0.35, 'spread');
    },
    celebrate(): void {
      celebrateUntil.current = performance.now() + 4500;
    },
  }));

  const spawn = (count: number, cx: number, cy: number, mode: 'spread' | 'rain'): void => {
    const next: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = mode === 'spread' ? Math.PI / 2 + (Math.random() - 0.5) * 1.6 : Math.PI / 2 + (Math.random() - 0.5) * 0.6;
      const speed = mode === 'spread' ? 6 + Math.random() * 9 : 1 + Math.random() * 3;
      next.push({
        x: mode === 'spread' ? cx + (Math.random() - 0.5) * 80 : Math.random() * window.innerWidth,
        y: mode === 'spread' ? cy : -10 - Math.random() * 40,
        vx: Math.cos(angle) * speed,
        vy: mode === 'spread' ? -Math.abs(Math.sin(angle)) * speed : Math.abs(Math.sin(angle)) * speed,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: COLORS[Math.floor(Math.random() * COLORS.length)] as string,
        life: 1,
        shape: Math.random() < 0.15 ? 'circle' : 'rect',
      });
    }
    particles.current.push(...next);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = (): void => {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastSpawn = 0;

    const frame = (): void => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const now = performance.now();

      if (now < celebrateUntil.current && now - lastSpawn > 220) {
        lastSpawn = now;
        spawn(14, 0, 0, 'rain');
      }

      const alive: Particle[] = [];
      for (const p of particles.current) {
        p.vy += 0.12;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx + Math.sin(p.rot * 3) * 0.4;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= 0.004;
        if (p.life <= 0 || p.y > window.innerHeight + 20) continue;
        alive.push(p);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.6));
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Лёгкое «переворачивание» прямоугольника имирует падение конфетти
          ctx.scale(1, Math.abs(Math.cos(p.rot * 2)) * 0.8 + 0.2);
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      particles.current = alive;
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[70]" aria-hidden />;
});
