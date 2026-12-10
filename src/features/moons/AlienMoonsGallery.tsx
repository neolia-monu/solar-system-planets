import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Flame,
  Gauge,
  Orbit,
  Ruler,
  Sparkles,
  Thermometer,
  Waves,
} from 'lucide-react';
import { ALIEN_MOONS } from '../../data/moons';
import type { AlienMoonData } from '../../types/cosmos';

interface AlienMoonsGalleryProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
  focusId?: string | null;
}

const HOST_COLORS: Record<string, string> = {
  Jupiter: '#f5c469',
  Saturn: '#fde68a',
  Neptune: '#38bdf8',
  Mars: '#fb7185',
};

function formatOrbitalPeriod(days: number): string {
  if (days < 0) {
    return `${Math.abs(days).toFixed(2)} d (retrograde)`;
  }
  if (days < 1) {
    return `${(days * 24).toFixed(1)} hrs (${days.toFixed(2)} d)`;
  }
  return `${days.toFixed(2)} days`;
}

function AlienMoonCanvas({
  moon,
  calmMotion,
}: {
  moon: AlienMoonData;
  calmMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const moonRef = useRef<AlienMoonData>(moon);
  const calmRef = useRef<boolean>(calmMotion);

  moonRef.current = moon;
  calmRef.current = calmMotion;

  useEffect(() => {
    let rafId = 0;

    const draw = (nowMs: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = rect.width;
      const h = rect.height;
      const t = calmRef.current ? 0 : nowMs / 1000;
      const m = moonRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep space background with subtle accent nebula
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, w * 0.72);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#040714');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Background stars
      for (let i = 0; i < 38; i++) {
        const sx = ((i * 173 + 31) % 100) * 0.01 * w;
        const sy = ((i * 251 + 19) % 100) * 0.01 * h;
        const twinkle = calmRef.current ? 1 : 0.7 + 0.3 * Math.sin(t * 2 + i);
        ctx.fillStyle = `rgba(226, 232, 240, ${(0.2 + (i % 4) * 0.1) * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 4 === 0 ? 1.25 : 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = Math.min(w, h) * 0.31;

      if (m.id === 'europa') {
        // Subsurface ocean outer aura
        const oceanGlow = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 1.38);
        oceanGlow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        oceanGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = oceanGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.38, 0, Math.PI * 2);
        ctx.fill();

        // Ice shell sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        const iceGrad = ctx.createRadialGradient(
          cx - r * 0.32,
          cy - r * 0.3,
          r * 0.1,
          cx,
          cy,
          r * 1.1,
        );
        iceGrad.addColorStop(0, '#f8fafc');
        iceGrad.addColorStop(0.6, '#cbd5e1');
        iceGrad.addColorStop(1, '#475569');
        ctx.fillStyle = iceGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // Pulsing subsurface cyan ocean glow under cracks
        const pulse = calmRef.current ? 0.55 : 0.45 + 0.35 * Math.sin(t * 1.8);
        const cracks: Array<[number, number, number, number, number, number]> = [
          [-0.9, -0.35, -0.1, -0.05, 0.95, 0.28],
          [-0.75, 0.42, 0.05, 0.08, 0.88, -0.4],
          [-0.35, -0.9, 0.0, 0.0, 0.4, 0.92],
          [-0.6, -0.6, 0.18, 0.12, 0.72, 0.58],
          [-0.25, 0.85, 0.1, 0.25, 0.65, -0.75],
          [-0.88, 0.1, -0.2, -0.32, 0.52, -0.82],
        ];

        for (const [x1, y1, qx, qy, x2, y2] of cracks) {
          // Cyan ocean shimmer underneath
          ctx.strokeStyle = `rgba(56, 189, 248, ${pulse * 0.55})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(cx + x1 * r, cy + y1 * r);
          ctx.quadraticCurveTo(cx + qx * r, cy + qy * r, cx + x2 * r, cy + y2 * r);
          ctx.stroke();

          // Reddish-brown mineral lineae ridge
          ctx.strokeStyle = 'rgba(154, 52, 18, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + x1 * r, cy + y1 * r);
          ctx.quadraticCurveTo(cx + qx * r, cy + qy * r, cx + x2 * r, cy + y2 * r);
          ctx.stroke();
        }
        ctx.restore();
      } else if (m.id === 'titan') {
        // Thick golden nitrogen-methane haze halo
        const haze = ctx.createRadialGradient(cx, cy, r * 0.78, cx, cy, r * 1.48);
        haze.addColorStop(0, 'rgba(245, 196, 105, 0.45)');
        haze.addColorStop(0.55, 'rgba(217, 119, 6, 0.22)');
        haze.addColorStop(1, 'rgba(217, 119, 6, 0)');
        ctx.fillStyle = haze;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        const titanGrad = ctx.createRadialGradient(
          cx - r * 0.28,
          cy - r * 0.28,
          r * 0.1,
          cx,
          cy,
          r * 1.12,
        );
        titanGrad.addColorStop(0, '#fde68a');
        titanGrad.addColorStop(0.55, '#d97706');
        titanGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = titanGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // Faint hydrocarbon Kraken Mare sea near north pole
        ctx.fillStyle = 'rgba(30, 41, 59, 0.34)';
        ctx.beginPath();
        ctx.ellipse(cx - r * 0.15, cy - r * 0.56, r * 0.28, r * 0.13, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Drifting organic haze bands
        for (let i = -3; i <= 3; i++) {
          const shift = calmRef.current ? 0 : Math.sin(t * 0.7 + i) * r * 0.08;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 243, 199, 0.11)' : 'rgba(146, 64, 14, 0.14)';
          ctx.beginPath();
          ctx.ellipse(cx + shift, cy + i * r * 0.22, r * 1.05, r * 0.12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Detached blue-violet upper haze rim
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (m.id === 'io') {
        // Volcanic sulfur plumes erupting from limb into space
        const plumeAngles = [-0.75, 2.35];
        for (let idx = 0; idx < plumeAngles.length; idx++) {
          const ang = plumeAngles[idx];
          const px = cx + r * Math.cos(ang);
          const py = cy + r * Math.sin(ang);
          const height = r * (0.48 + (calmRef.current ? 0 : 0.1 * Math.sin(t * 2.4 + idx)));
          const nx = Math.cos(ang);
          const ny = Math.sin(ang);

          const plumeGrad = ctx.createRadialGradient(
            px + nx * height * 0.3,
            py + ny * height * 0.3,
            2,
            px + nx * height * 0.6,
            py + ny * height * 0.6,
            height * 0.9,
          );
          plumeGrad.addColorStop(0, 'rgba(251, 113, 133, 0.68)');
          plumeGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.32)');
          plumeGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = plumeGrad;
          ctx.beginPath();
          ctx.arc(px + nx * height * 0.55, py + ny * height * 0.55, height * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        const ioGrad = ctx.createRadialGradient(
          cx - r * 0.3,
          cy - r * 0.3,
          r * 0.08,
          cx,
          cy,
          r * 1.15,
        );
        ioGrad.addColorStop(0, '#fef08a');
        ioGrad.addColorStop(0.55, '#eab308');
        ioGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = ioGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // Mottled sulfur & silicate patches
        const patches: Array<[number, number, number, string]> = [
          [-0.3, -0.2, 0.25, 'rgba(234, 88, 12, 0.35)'],
          [0.28, 0.18, 0.3, 'rgba(217, 119, 6, 0.42)'],
          [-0.1, 0.42, 0.22, 'rgba(154, 52, 18, 0.4)'],
          [0.36, -0.35, 0.2, 'rgba(254, 240, 138, 0.35)'],
        ];
        for (const [px, py, pr, col] of patches) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(cx + px * r, cy + py * r, pr * r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Glowing lava calderas
        const calderas: Array<[number, number, number]> = [
          [-0.22, -0.14, 0.09], // Loki Patera
          [0.24, 0.22, 0.075],
          [0.08, -0.44, 0.06],
          [-0.38, 0.3, 0.065],
          [0.44, -0.08, 0.055],
        ];
        for (let i = 0; i < calderas.length; i++) {
          const [kx, ky, kr] = calderas[i];
          const glow = calmRef.current ? 0.85 : 0.65 + 0.35 * Math.sin(t * 3.1 + i * 1.5);
          const lava = ctx.createRadialGradient(
            cx + kx * r,
            cy + ky * r,
            1,
            cx + kx * r,
            cy + ky * r,
            kr * r * 1.8,
          );
          lava.addColorStop(0, `rgba(255, 237, 213, ${glow})`);
          lava.addColorStop(0.35, `rgba(251, 113, 133, ${glow * 0.9})`);
          lava.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = lava;
          ctx.beginPath();
          ctx.arc(cx + kx * r, cy + ky * r, kr * r * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (m.id === 'enceladus') {
        // Icy cryo-geyser plumes spraying from south pole!
        const geyserBases = [-0.28, -0.08, 0.12, 0.3];
        for (let g = 0; g < geyserBases.length; g++) {
          const gx = cx + geyserBases[g] * r;
          const gy = cy + r * 0.88;
          const jetGrad = ctx.createLinearGradient(gx, gy, gx + geyserBases[g] * r * 0.45, gy + r * 0.72);
          jetGrad.addColorStop(0, 'rgba(125, 211, 252, 0.72)');
          jetGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.25)');
          jetGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = jetGrad;
          ctx.beginPath();
          ctx.moveTo(gx - 2, gy);
          ctx.lineTo(gx - 12 + geyserBases[g] * 18, gy + r * 0.72);
          ctx.lineTo(gx + 14 + geyserBases[g] * 24, gy + r * 0.72);
          ctx.lineTo(gx + 2, gy);
          ctx.closePath();
          ctx.fill();

          // Sparkling ejected ice crystals
          for (let p = 0; p < 7; p++) {
            const prog = calmRef.current
              ? (p + 0.5) / 7
              : ((t * 0.8 + p / 7 + g * 0.19) % 1);
            const px = gx + geyserBases[g] * r * 0.4 * prog + Math.sin(p * 3 + g) * 4 * prog;
            const py = gy + prog * r * 0.72;
            ctx.fillStyle = `rgba(240, 249, 255, ${(1 - prog) * 0.85})`;
            ctx.beginPath();
            ctx.arc(px, py, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        const encGrad = ctx.createRadialGradient(
          cx - r * 0.32,
          cy - r * 0.3,
          r * 0.08,
          cx,
          cy,
          r * 1.1,
        );
        encGrad.addColorStop(0, '#ffffff');
        encGrad.addColorStop(0.65, '#e2e8f0');
        encGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = encGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // Glowing cyan south-polar "tiger stripe" fissures
        for (let s = -1; s <= 2; s++) {
          const sy = cy + r * (0.64 + s * 0.07);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx - r * 0.38, sy - 4);
          ctx.quadraticCurveTo(cx, sy + 5, cx + r * 0.38, sy - 3);
          ctx.stroke();
        }
        ctx.restore();
      } else if (m.id === 'ganymede') {
        // Subtle magnetosphere field lines & polar aurora glow
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
        ctx.lineWidth = 1.25;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(cx + side * r * 0.78, cy, r * 0.65, r * 1.18, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        const ganGrad = ctx.createRadialGradient(
          cx - r * 0.3,
          cy - r * 0.3,
          r * 0.08,
          cx,
          cy,
          r * 1.15,
        );
        ganGrad.addColorStop(0, '#e2e8f0');
        ganGrad.addColorStop(0.6, '#94a3b8');
        ganGrad.addColorStop(1, '#334155');
        ctx.fillStyle = ganGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // Dark ancient cratered Galileo Regio patch + bright grooved terrain
        ctx.fillStyle = 'rgba(51, 65, 85, 0.52)';
        ctx.beginPath();
        ctx.ellipse(cx - r * 0.25, cy - r * 0.15, r * 0.42, r * 0.3, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // Polar auroral ovals
        const aurAlpha = calmRef.current ? 0.75 : 0.55 + 0.3 * Math.sin(t * 2.5);
        ctx.strokeStyle = `rgba(52, 211, 153, ${aurAlpha})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy - r * 0.72, r * 0.42, r * 0.12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * 0.72, r * 0.42, r * 0.12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (m.id === 'triton') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();

        const triGrad = ctx.createRadialGradient(
          cx - r * 0.3,
          cy - r * 0.3,
          r * 0.1,
          cx,
          cy,
          r * 1.12,
        );
        triGrad.addColorStop(0, '#fce7f3');
        triGrad.addColorStop(0.55, '#cbd5e1');
        triGrad.addColorStop(1, '#475569');
        ctx.fillStyle = triGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

        // Pinkish nitrogen frost south polar cap
        ctx.fillStyle = 'rgba(251, 207, 232, 0.55)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * 0.56, r * 0.85, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark nitrogen geyser wind streaks
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.62)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const sx = cx + (i - 1.5) * r * 0.24;
          const sy = cy + r * (0.35 + (i % 2) * 0.14);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + r * 0.22, sy - r * 0.12);
          ctx.stroke();
        }
        ctx.restore();

        // Retrograde orbit arc indicator
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.38, r * 0.42, -0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Phobos & Deimos: irregular tumbling potato-shaped moon + Deimos companion
        ctx.save();
        ctx.translate(cx, cy);
        const tumble = calmRef.current ? 0.2 : t * 0.25;
        ctx.rotate(tumble);

        // Potato silhouette via harmonic radius
        ctx.beginPath();
        const pts = 48;
        for (let i = 0; i <= pts; i++) {
          const ang = (i / pts) * Math.PI * 2;
          const rad =
            r *
            (0.84 +
              0.16 * Math.cos(2 * ang) +
              0.08 * Math.sin(3 * ang - 0.5) +
              0.05 * Math.cos(ang));
          const px = rad * Math.cos(ang);
          const py = rad * 0.78 * Math.sin(ang);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        const phobosGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.2, 4, 0, 0, r * 1.05);
        phobosGrad.addColorStop(0, '#a8a29e');
        phobosGrad.addColorStop(0.6, '#57534e');
        phobosGrad.addColorStop(1, '#1c1917');
        ctx.fillStyle = phobosGrad;
        ctx.fill();

        // Giant Stickney Crater
        ctx.fillStyle = 'rgba(28, 25, 23, 0.65)';
        ctx.beginPath();
        ctx.arc(r * 0.28, -r * 0.08, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(214, 211, 209, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Smaller craters
        ctx.fillStyle = 'rgba(28, 25, 23, 0.55)';
        ctx.beginPath();
        ctx.arc(-r * 0.32, r * 0.16, r * 0.1, 0, Math.PI * 2);
        ctx.arc(-r * 0.12, -r * 0.26, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Distant tiny Deimos companion orbiting in frame
        const dAng = calmRef.current ? 0.6 : t * 0.55;
        const dx = cx + r * 1.32 * Math.cos(dAng);
        const dy = cy - r * 0.72 + r * 0.28 * Math.sin(dAng);
        ctx.fillStyle = '#a8a29e';
        ctx.beginPath();
        ctx.ellipse(dx, dy, 6, 4.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.fillText('Deimos', dx + 9, dy + 3);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border border-slate-800/80 bg-[#040714]">
      <canvas
        ref={canvasRef}
        aria-label={`Animated visualization of ${moon.name}`}
        className="h-full w-full"
      />
      <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-slate-700/70 bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: HOST_COLORS[moon.hostPlanet] ?? '#38bdf8' }}
        />
        <span>Orbits {moon.hostPlanet}</span>
      </div>
    </div>
  );
}

export function AlienMoonsGallery({
  onDiscover,
  calmMotion,
  focusId,
}: AlienMoonsGalleryProps) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (focusId && ALIEN_MOONS.some((m) => m.id === focusId)) {
      return focusId;
    }
    return ALIEN_MOONS[0].id;
  });

  useEffect(() => {
    if (focusId && ALIEN_MOONS.some((m) => m.id === focusId)) {
      setSelectedId(focusId);
    }
  }, [focusId]);

  const activeMoon =
    ALIEN_MOONS.find((m) => m.id === selectedId) ?? ALIEN_MOONS[0];

  const handleSelectMoon = (id: string) => {
    setSelectedId(id);
    onDiscover('alien-moons');
  };

  return (
    <section className="glass-card rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-800/70 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#38bdf8]">
            <Waves className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Alien Worlds in Orbit</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
            Extraordinary Moons of the Solar System
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Select a moon to inspect its subsurface oceans, sulfur volcanoes, methane lakes, or icy cryo-geysers.
          </p>
        </div>

        <span className="font-mono text-xs text-slate-400">
          {ALIEN_MOONS.length} Featured Worlds
        </span>
      </div>

      {/* Moon Selector Grid */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {ALIEN_MOONS.map((moon) => {
          const isSelected = moon.id === activeMoon.id;
          return (
            <button
              key={moon.id}
              type="button"
              onClick={() => handleSelectMoon(moon.id)}
              className={`group flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                isSelected
                  ? 'border-[#38bdf8]/70 bg-[#38bdf8]/12 shadow-lg shadow-[#38bdf8]/10'
                  : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-600/80 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25 shadow-sm"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, ${moon.visual.primaryColor}, ${moon.visual.secondaryColor})`,
                  }}
                />
                <span className="font-mono text-[10px] text-slate-400">
                  {moon.hostPlanet}
                </span>
              </div>
              <span className="mt-2 font-display text-xs font-bold text-white">
                {moon.name}
              </span>
              <span className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                {moon.category}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Moon Detail Spotlight */}
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Animated Visualization + Surface Feature */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          <AlienMoonCanvas moon={activeMoon} calmMotion={calmMotion} />

          <div className="rounded-2xl border border-slate-800/80 bg-slate-950/55 p-3.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Surface Signature
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {activeMoon.visual.surfaceFeature}
            </p>
          </div>
        </div>

        {/* Right: Story, Stats Grid, Wonder Fact */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  borderColor: `${activeMoon.visual.accentColor}55`,
                  backgroundColor: `${activeMoon.visual.accentColor}18`,
                  color: activeMoon.visual.accentColor,
                }}
              >
                {activeMoon.category}
              </span>
              <span className="font-mono text-xs text-slate-400">
                {activeMoon.distanceFromHostKm.toLocaleString()} km from{' '}
                {activeMoon.hostPlanet}
              </span>
            </div>

            <h3 className="mt-2 font-display text-2xl font-bold text-white">
              {activeMoon.name}
            </h3>
            <p className="mt-1 text-sm font-medium text-[#f5c469]">
              {activeMoon.tagline}
            </p>

            {/* Why Scientists Love This Moon */}
            <div className="mt-4 rounded-2xl border border-slate-800/80 bg-slate-950/55 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#38bdf8]">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Why Scientists Love This Moon</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                {activeMoon.whyScientistsLoveIt}
              </p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <Ruler className="h-3 w-3 text-[#38bdf8]" aria-hidden="true" />
                <span>Radius</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white">
                {activeMoon.radiusKm.toLocaleString()} km
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <Orbit className="h-3 w-3 text-[#f5c469]" aria-hidden="true" />
                <span>Orbit</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white">
                {formatOrbitalPeriod(activeMoon.orbitalPeriodDays)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <Thermometer className="h-3 w-3 text-[#fb7185]" aria-hidden="true" />
                <span>Temp</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white">
                {activeMoon.surfaceTempC} °C
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <Gauge className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
                <span>Gravity</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white">
                {activeMoon.gravityMs2} m/s²
              </p>
            </div>
          </div>

          {/* Spot / Explore Wonder Fact */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#f5c469]/30 bg-[#f5c469]/8 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Sparkles
                className="mt-0.5 h-4 w-4 shrink-0 text-[#f5c469]"
                aria-hidden="true"
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#f5c469]">
                  Spot / Explore Wonder Fact
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-200">
                  {activeMoon.funFact}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDiscover('alien-moons')}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#f5c469]/40 bg-[#f5c469]/15 px-3 py-1.5 text-xs font-semibold text-[#f5c469] transition hover:bg-[#f5c469]/25 sm:self-center"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Discovery</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
