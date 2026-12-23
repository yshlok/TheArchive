import { useEffect, useRef } from 'react';
import type { ToneId } from '../types/archive';

const TONE_ACCENT_HEX: Record<ToneId, string> = {
  mono: '#ffffff',
  amber: '#f59e0b',
  crimson: '#f43f5e',
  emerald: '#10b981',
  cyan: '#38bdf8',
  violet: '#8b5cf6',
};

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseAlpha: number;
  phase: number;
  twinkleSpeed: number;
  depth: number;
  tinted: boolean;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

/**
 * Lightweight 60fps 2D canvas background: pure black void with floating
 * twinkling particles, subtle pointer parallax, faint glow, and click ripples.
 * Pauses automatically when the tab is hidden or reduced motion is preferred.
 */
export function AmbientBackground({ tone }: { tone: ToneId }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toneRef = useRef<ToneId>(tone);

  useEffect(() => {
    toneRef.current = tone;
  }, [tone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const pointer = { x: w * 0.5, y: h * 0.4, tx: w * 0.5, ty: h * 0.4, active: false };

    const count = Math.min(110, Math.max(55, Math.floor((w * h) / 16000)));
    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const depth = 0.4 + Math.random() * 0.8;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22 * depth,
        vy: -(0.08 + Math.random() * 0.22) * depth,
        size: (Math.random() * 1.35 + 0.45) * depth,
        baseAlpha: 0.14 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.008 + Math.random() * 0.018,
        depth,
        tinted: i % 3 === 0,
      };
    });

    const ripples: Ripple[] = [];

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.active = true;
    };

    const onDown = (e: PointerEvent) => {
      if (!motionQuery.matches) {
        ripples.push({ x: e.clientX, y: e.clientY, r: 6, alpha: 0.28 });
      }
    };

    const drawFrame = () => {
      const accent = TONE_ACCENT_HEX[toneRef.current];
      const reduced = motionQuery.matches;

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      ctx.clearRect(0, 0, w, h);

      const glowRadius = Math.max(w, h) * 0.42;
      const glow = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        glowRadius,
      );
      glow.addColorStop(0, `${accent}0c`);
      glow.addColorStop(0.5, `${accent}04`);
      glow.addColorStop(1, 'rgba(5, 5, 5, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const offsetX = pointer.active ? (pointer.x - w * 0.5) * 0.025 : 0;
      const offsetY = pointer.active ? (pointer.y - h * 0.5) * 0.025 : 0;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!reduced) {
          p.x += p.vx;
          p.y += p.vy;
          p.phase += p.twinkleSpeed;

          if (p.y < -12) {
            p.y = h + 12;
            p.x = Math.random() * w;
          }
          if (p.x < -12) p.x = w + 12;
          else if (p.x > w + 12) p.x = -12;
        }

        const px = p.x - offsetX * p.depth;
        const py = p.y - offsetY * p.depth;
        const twinkle = 0.65 + 0.35 * Math.sin(p.phase);

        ctx.fillStyle = p.tinted ? accent : '#e4e4e7';
        ctx.globalAlpha = p.baseAlpha * twinkle;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 3.6;
        rp.alpha *= 0.955;
        ctx.strokeStyle = accent;
        ctx.globalAlpha = rp.alpha;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        if (rp.alpha < 0.01) ripples.splice(i, 1);
      }
      ctx.globalAlpha = 1;

      if (!reduced && !document.hidden) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    const startLoop = () => {
      cancelAnimationFrame(raf);
      if (motionQuery.matches) {
        drawFrame();
      } else if (!document.hidden) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else {
        startLoop();
      }
    };

    startLoop();
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', startLoop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', startLoop);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full bg-[#050505]"
    />
  );
}
