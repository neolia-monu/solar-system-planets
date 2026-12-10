import { useEffect, useRef } from 'react';

interface StarfieldBackgroundProps {
  calmMotion: boolean;
}

interface StarParticle {
  x: number;
  y: number;
  radius: number;
  depth: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  tint: string;
}

const STAR_TINTS = [
  '226, 232, 240', // Cool slate white
  '245, 196, 105', // Starlight gold
  '186, 230, 253', // Ice blue
  '254, 240, 138', // Warm yellow
];

export function StarfieldBackground({ calmMotion }: StarfieldBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, currentX: 0, currentY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars: StarParticle[] = [];
    let rafId = 0;

    const buildStars = () => {
      const area = width * height;
      const count = Math.min(260, Math.max(95, Math.floor(area / 8500)));
      stars = Array.from({ length: count }, (_, idx) => {
        const depth = 0.2 + ((idx * 37) % 100) / 100;
        const tint = STAR_TINTS[idx % STAR_TINTS.length];
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 0.45 + depth * 1.35,
          depth,
          alpha: 0.28 + Math.random() * 0.62,
          twinkleSpeed: 0.5 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          tint,
        };
      });
    };

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (calmMotion) return;
      const nx = e.clientX / Math.max(width, 1) - 0.5;
      const ny = e.clientY / Math.max(height, 1) - 0.5;
      pointerRef.current.targetX = nx * 18;
      pointerRef.current.targetY = ny * 18;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const renderFrame = (timeMs: number) => {
      const t = timeMs * 0.001;
      const ptr = pointerRef.current;

      if (!calmMotion) {
        ptr.currentX += (ptr.targetX - ptr.currentX) * 0.04;
        ptr.currentY += (ptr.targetY - ptr.currentY) * 0.04;
      } else {
        ptr.currentX = 0;
        ptr.currentY = 0;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const px =
          ((s.x - ptr.currentX * s.depth + width) % width);
        const py =
          ((s.y - ptr.currentY * s.depth + height) % height);

        const twinkle = calmMotion
          ? 1
          : 0.65 + 0.35 * Math.sin(t * s.twinkleSpeed + s.phase);
        const opacity = Math.min(1, s.alpha * twinkle);

        ctx.beginPath();
        ctx.arc(px, py, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.tint}, ${opacity.toFixed(3)})`;
        ctx.fill();

        if (s.radius > 1.45 && opacity > 0.65) {
          ctx.beginPath();
          ctx.arc(px, py, s.radius * 2.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.tint}, ${(opacity * 0.14).toFixed(3)})`;
          ctx.fill();
        }
      }

      if (!calmMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (calmMotion) {
      renderFrame(0);
    } else {
      rafId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [calmMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
