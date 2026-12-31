import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  opacity: number;
}

/** Ненавязчивый снегопад на canvas. Уважает prefers-reduced-motion и останавливается в скрытой вкладке. */
export function Snowfall({ density = 1 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];

    const makeFlake = (fromTop: boolean): Flake => ({
      x: Math.random() * width,
      y: fromTop ? -10 : Math.random() * height,
      r: 1 + Math.random() * 2.4,
      speed: 0.35 + Math.random() * 1.0,
      drift: 0.3 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.35 + Math.random() * 0.5,
    });

    const resize = (): void => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(((width * height) / 9000) * density);
      flakes = Array.from({ length: count }, () => makeFlake(false));
    };

    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    let last = performance.now();
    let time = 0;

    const frame = (now: number): void => {
      // dt нормирован на ~60 fps, чтобы скорость не зависела от частоты кадров
      const dt = Math.min(50, now - last) / 16.67;
      last = now;
      time += 0.01 * dt;
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.x += Math.sin(time * 2 + f.phase) * f.drift * dt * 0.6 + 0.12 * dt;
        if (f.y > height + 10) Object.assign(f, makeFlake(true));
        if (f.x > width + 10) f.x = -10;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.opacity})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onVisibility = (): void => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [density]);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-[2]" aria-hidden />;
}
