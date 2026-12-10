import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Clock,
  Compass,
  Eye,
  Flame,
  Globe,
  Moon,
  Sparkles,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { BodyCategory, PlanetData, WorldTab } from '../../types/cosmos';

interface PlanetDossierProps {
  body: PlanetData;
  calmMotion: boolean;
  onNavigate: (tab: WorldTab, focusId?: string) => void;
}

const CATEGORY_META: Record<
  BodyCategory,
  { label: string; badgeClass: string }
> = {
  star: {
    label: 'G-Type Main Sequence Star',
    badgeClass: 'border-[#f5c469]/40 bg-[#f5c469]/15 text-[#f5c469]',
  },
  terrestrial: {
    label: 'Terrestrial World',
    badgeClass: 'border-[#38bdf8]/40 bg-[#38bdf8]/15 text-[#38bdf8]',
  },
  'gas-giant': {
    label: 'Gas Giant',
    badgeClass: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
  },
  'ice-giant': {
    label: 'Ice Giant',
    badgeClass: 'border-cyan-400/40 bg-cyan-400/15 text-cyan-300',
  },
  dwarf: {
    label: 'Dwarf Planet',
    badgeClass: 'border-rose-400/40 bg-rose-400/15 text-rose-300',
  },
};

function getMoonNavigationTarget(bodyId: string): string {
  switch (bodyId) {
    case 'earth':
      return 'phases';
    case 'mars':
      return 'phobos-deimos';
    case 'jupiter':
      return 'europa';
    case 'saturn':
      return 'titan';
    case 'neptune':
      return 'triton';
    default:
      return 'europa';
  }
}

function formatRotationHours(hours: number): string {
  const absH = Math.abs(hours);
  const retro = hours < 0 ? ' (Retrograde)' : '';
  if (absH >= 48) {
    return `${(absH / 24).toFixed(1)} Earth d${retro}`;
  }
  return `${absH.toFixed(1)} hrs${retro}`;
}

function formatOrbitalPeriod(days: number): string {
  if (days <= 0) return '~230M yr (Galactic)';
  if (days >= 730) {
    return `${(days / 365.25).toFixed(1)} Earth yr`;
  }
  return `${days.toFixed(1)} Earth d`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function MiniPlanetCanvas({
  body,
  calmMotion,
}: {
  body: PlanetData;
  calmMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    let phase = 0.25;
    let lastTs = performance.now();

    const drawRingHalf = (
      cx: number,
      cy: number,
      r: number,
      tiltRad: number,
      isFront: boolean,
    ) => {
      if (!body.visual.hasRings) return;
      const startAngle = isFront ? 0 : Math.PI;
      const endAngle = isFront ? Math.PI : Math.PI * 2;
      const ringRx = body.id === 'saturn' ? r * 2.08 : r * 1.72;
      const ringRy = ringRx * 0.28;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tiltRad);

      ctx.strokeStyle = body.visual.ringColor ?? 'rgba(245, 224, 173, 0.72)';
      ctx.lineWidth = body.id === 'saturn' ? 7.5 : body.id === 'uranus' ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx, ringRy, 0, startAngle, endAngle);
      ctx.stroke();

      if (body.id === 'saturn') {
        // Cassini division & subtle inner C ring
        ctx.strokeStyle = 'rgba(7, 11, 27, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, ringRx * 0.86, ringRy * 0.86, 0, startAngle, endAngle);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(245, 224, 173, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, ringRx * 0.72, ringRy * 0.72, 0, startAngle, endAngle);
        ctx.stroke();
      }
      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      if (!calmMotion) {
        const dir = body.rotationHours < 0 ? -1 : 1;
        const speed = body.id === 'jupiter' || body.id === 'saturn' ? 0.52 : 0.34;
        phase = (phase + dt * speed * dir) % (Math.PI * 2);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const r = body.visual.hasRings && body.id === 'saturn' ? 32 : 42;

      // Clamp visual tilt so 177° retrograde or 98° Uranus tilt remains clear
      const rawTilt = body.visual.axialTiltDeg;
      const displayTiltRad =
        ((Math.abs(rawTilt) > 95 ? 180 - Math.abs(rawTilt) : rawTilt) * Math.PI) / 180;
      const effectiveTilt =
        body.id === 'uranus' ? (97.77 * Math.PI) / 180 : Math.max(-0.55, Math.min(0.65, displayTiltRad));

      // Ambient glow
      const glow = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 1.65);
      glow.addColorStop(0, body.visual.glowColor);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Axial tilt shaft behind planet
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(effectiveTilt);
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -r - 16);
      ctx.lineTo(0, r + 16);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Back half of rings
      drawRingHalf(cx, cy, r, effectiveTilt, false);

      // Planet sphere + rotating surface features
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Base sphere gradient
      const baseGrad = ctx.createRadialGradient(
        cx - r * 0.35,
        cy - r * 0.3,
        r * 0.1,
        cx,
        cy,
        r * 1.2,
      );
      baseGrad.addColorStop(0, body.visual.primaryColor);
      baseGrad.addColorStop(0.75, body.visual.secondaryColor);
      baseGrad.addColorStop(1, '#090d1a');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Rotate surface inside planet's axial tilt frame
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(effectiveTilt);

      const wrapX = (offset: number) => {
        const span = r * 2.6;
        let x = (((phase / (Math.PI * 2)) * span + offset) % span);
        if (x < 0) x += span;
        return x - span / 2;
      };

      if (body.id === 'sun') {
        // Bubbling solar granulation spots
        for (let i = 0; i < 9; i++) {
          const sx = wrapX(i * 19);
          const sy = Math.sin(i * 2.1) * r * 0.65;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 251, 235, 0.35)' : 'rgba(234, 88, 12, 0.35)';
          ctx.beginPath();
          ctx.ellipse(sx, sy, 9, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (body.visual.hasBands && body.visual.bandColors) {
        const bands = body.visual.bandColors;
        bands.forEach((col, i) => {
          const y = -r * 0.72 + (i / Math.max(1, bands.length - 1)) * r * 1.44;
          ctx.fillStyle = hexToRgba(col, 0.42);
          ctx.fillRect(-r - 4, y - r * 0.1, r * 2 + 8, r * 0.22);
        });
        if (body.id === 'jupiter') {
          const spotX = wrapX(0);
          ctx.fillStyle = 'rgba(220, 76, 46, 0.85)';
          ctx.beginPath();
          ctx.ellipse(spotX, r * 0.28, 9, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.6)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (body.id === 'earth') {
        // Continents + swirling white cloud wisps
        const patches = [
          { off: -10, y: -12, rx: 14, ry: 9 },
          { off: 28, y: 10, rx: 12, ry: 11 },
          { off: 62, y: -4, rx: 10, ry: 7 },
        ];
        ctx.fillStyle = 'rgba(52, 211, 153, 0.72)';
        for (const p of patches) {
          ctx.beginPath();
          ctx.ellipse(wrapX(p.off), p.y, p.rx, p.ry, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.beginPath();
        ctx.ellipse(wrapX(15), -20, 18, 3.5, -0.1, 0, Math.PI * 2);
        ctx.ellipse(wrapX(50), 18, 16, 3, 0.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (body.id === 'mars') {
        // Dark basaltic plains + polar ice cap
        ctx.fillStyle = 'rgba(124, 45, 18, 0.55)';
        ctx.beginPath();
        ctx.ellipse(wrapX(10), 4, 15, 9, -0.2, 0, Math.PI * 2);
        ctx.ellipse(wrapX(55), -10, 11, 7, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
        ctx.beginPath();
        ctx.ellipse(0, -r + 4, 13, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (body.id === 'pluto') {
        // Tombaugh Regio heart plain
        const hx = wrapX(18);
        ctx.fillStyle = 'rgba(248, 240, 229, 0.78)';
        ctx.beginPath();
        ctx.ellipse(hx, 2, 11, 12, 0.15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Subtle crater / storm bands
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(wrapX(i * 25), (i - 1.5) * 12, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Limb shadow & terminator (skip dark terminator for self-luminous Sun)
      if (body.id !== 'sun') {
        const shadeGrad = ctx.createRadialGradient(
          cx - r * 0.42,
          cy - r * 0.38,
          r * 0.25,
          cx + r * 0.28,
          cy + r * 0.28,
          r * 1.28,
        );
        shadeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
        shadeGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
        shadeGrad.addColorStop(1, 'rgba(3, 6, 18, 0.84)');
        ctx.fillStyle = shadeGrad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      ctx.restore();

      // Front half of rings
      drawRingHalf(cx, cy, r, effectiveTilt, true);

      if (!calmMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [body, calmMotion]);

  return (
    <div className="relative flex shrink-0 flex-col items-center">
      <canvas
        ref={canvasRef}
        className="h-[148px] w-[148px]"
        aria-label={`Animated 3D preview of ${body.name}`}
      />
      <span className="mt-1 font-mono text-[10px] text-slate-400">
        Tilt {body.visual.axialTiltDeg.toFixed(1)}°
      </span>
    </div>
  );
}

export function PlanetDossier({
  body,
  calmMotion,
  onNavigate,
}: PlanetDossierProps) {
  const category = CATEGORY_META[body.category];

  return (
    <article className="glass-card min-w-0 rounded-2xl p-5 sm:p-6">
      {/* Header + Mini Rotating Planet Canvas */}
      <div className="flex flex-col items-center gap-5 border-b border-slate-800/70 pb-5 sm:flex-row sm:items-start">
        <MiniPlanetCanvas body={body} calmMotion={calmMotion} />

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${category.badgeClass}`}
            >
              {category.label}
            </span>
            <span className="font-mono text-xs text-slate-400">
              {body.orbitalAU === 0 ? '0.00 AU · Center' : `${body.orbitalAU} AU from Sun`}
            </span>
          </div>

          <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
            {body.name}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">
            {body.tagline}
          </p>

          {body.moonsCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('moons', getMoonNavigationTarget(body.id))}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#34d399]/40 bg-[#34d399]/15 px-3.5 py-2 text-xs font-semibold text-[#34d399] transition hover:bg-[#34d399]/25"
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Explore Moons ({body.moonsCount})
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Telemetry Stat Cards */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Thermometer className="h-3.5 w-3.5 text-[#fb7185]" aria-hidden="true" />
            <span>Mean Temp</span>
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-white">
            {body.meanTempC > 0 ? `+${body.meanTempC}` : body.meanTempC} °C
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Clock className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
            <span>Rotation (Day)</span>
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-white">
            {formatRotationHours(body.rotationHours)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Compass className="h-3.5 w-3.5 text-[#f5c469]" aria-hidden="true" />
            <span>Orbit (Year)</span>
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-white">
            {formatOrbitalPeriod(body.orbitalPeriodDays)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Globe className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
            <span>Radius</span>
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-white">
            {body.radiusKm.toLocaleString()} km
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Gravity</span>
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-white">
            {body.gravityMs2.toFixed(2)} m/s²
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/70 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Moon className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Known Moons</span>
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-white">
            {body.moonsCount}
          </p>
        </div>
      </div>

      {/* Plain-English Story */}
      <div className="mt-5">
        <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#38bdf8]">
          World Story
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-200/95">
          {body.story}
        </p>
      </div>

      {/* Atmosphere & Naked-Eye Tip */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/65 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#38bdf8]">
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Atmosphere Breakdown</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {body.atmosphereSummary}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/65 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#34d399]">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sky Spotting Tip</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {body.nakedEyeTip}
          </p>
        </div>
      </div>

      {/* Fun Wonder Fact */}
      <div className="mt-4 rounded-xl border border-[#f5c469]/30 bg-[#f5c469]/10 p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f5c469]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cosmic Wonder Fact</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
          {body.funWonderFact}
        </p>
      </div>
    </article>
  );
}
