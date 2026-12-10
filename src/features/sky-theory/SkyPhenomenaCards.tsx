import { Compass, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface SkyPhenomenaCardsProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
}

type SeasonId = 'june-solstice' | 'sep-equinox' | 'dec-solstice' | 'mar-equinox';

interface SeasonConfig {
  id: SeasonId;
  label: string;
  shortLabel: string;
  subsolarSign: number; // +1 = N pole leans toward Sun, -1 = N pole leans away, 0 = Equinox
  distanceMkm: string;
  northSeason: string;
  southSeason: string;
}

const SEASONS: SeasonConfig[] = [
  {
    id: 'june-solstice',
    label: 'June Solstice',
    shortLabel: 'Jun Solstice',
    subsolarSign: 1,
    distanceMkm: '152.1M km (Farthest!)',
    northSeason: 'Summer (Long days, concentrated beams)',
    southSeason: 'Winter (Short days, slanted beams)',
  },
  {
    id: 'sep-equinox',
    label: 'September Equinox',
    shortLabel: 'Sep Equinox',
    subsolarSign: 0,
    distanceMkm: '149.6M km',
    northSeason: 'Autumn (Equal 12h day/night)',
    southSeason: 'Spring (Equal 12h day/night)',
  },
  {
    id: 'dec-solstice',
    label: 'December Solstice',
    shortLabel: 'Dec Solstice',
    subsolarSign: -1,
    distanceMkm: '147.1M km (Closest!)',
    northSeason: 'Winter (Slanted beams spread thin)',
    southSeason: 'Summer (High Sun, concentrated beams)',
  },
  {
    id: 'mar-equinox',
    label: 'March Equinox',
    shortLabel: 'Mar Equinox',
    subsolarSign: 0,
    distanceMkm: '149.1M km',
    northSeason: 'Spring (Equal 12h day/night)',
    southSeason: 'Autumn (Equal 12h day/night)',
  },
];

type TurbulenceLevel = 'calm' | 'moderate' | 'strong';

const TURBULENCE_MODES: { id: TurbulenceLevel; label: string; strength: number }[] = [
  { id: 'calm', label: 'Calm Night', strength: 0.35 },
  { id: 'moderate', label: 'Breezy', strength: 0.72 },
  { id: 'strong', label: 'Jet Stream', strength: 1.15 },
];

export function SkyPhenomenaCards({ onDiscover, calmMotion }: SkyPhenomenaCardsProps) {
  // Mini-Lab A: Axial Tilt & Seasons
  const [tiltDeg, setTiltDeg] = useState<number>(23.5);
  const [seasonId, setSeasonId] = useState<SeasonId>('june-solstice');
  const seasonsCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mini-Lab B: Star Scintillation vs Steady Planets
  const [turbulence, setTurbulence] = useState<TurbulenceLevel>('moderate');
  const twinkleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeSeason = useMemo(
    () => SEASONS.find((s) => s.id === seasonId) ?? SEASONS[0],
    [seasonId],
  );

  // Solar beam concentration at 45°N vs 45°S: cos(lat - subsolarLat)
  const solarDensity = useMemo(() => {
    const subsolarLat = tiltDeg * activeSeason.subsolarSign;
    const northIncidenceRad = ((45 - subsolarLat) * Math.PI) / 180;
    const southIncidenceRad = ((-45 - subsolarLat) * Math.PI) / 180;
    const northPct = Math.round(Math.max(0, Math.cos(northIncidenceRad)) * 100);
    const southPct = Math.round(Math.max(0, Math.cos(southIncidenceRad)) * 100);
    return { northPct, southPct };
  }, [tiltDeg, activeSeason.subsolarSign]);

  const handleTiltChange = (val: number) => {
    setTiltDeg(val);
    onDiscover('axial-seasons');
  };

  const handleSeasonSelect = (id: SeasonId) => {
    setSeasonId(id);
    onDiscover('axial-seasons');
  };

  // Canvas A: Axial Tilt & Seasons Beam Concentration
  useEffect(() => {
    const canvas = seasonsCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 460;
    let height = 270;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(250, Math.floor(rect?.width ?? 460));
      height = Math.max(240, Math.floor(rect?.height ?? 270));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    resize();

    const drawSeasons = (timeMs: number) => {
      const t = calmMotion ? 0 : timeMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Deep sky background
      ctx.fillStyle = '#050918';
      ctx.fillRect(0, 0, width, height);

      const earthX = width * 0.62;
      const earthY = height * 0.54;
      const earthR = Math.min(width, height) * 0.27;

      // Sun glow at left edge (light enters horizontally from the left)
      const sunGlow = ctx.createRadialGradient(0, earthY, 6, 0, earthY, width * 0.34);
      sunGlow.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
      sunGlow.addColorStop(0.28, 'rgba(245, 196, 105, 0.38)');
      sunGlow.addColorStop(1, 'rgba(245, 196, 105, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width * 0.4, height);

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(10, earthY, 20, 0, Math.PI * 2);
      ctx.fill();

      // Effective tilt angle in the Sun-Earth plane:
      // June Solstice: +tiltDeg (top tilts left toward Sun)
      // Dec Solstice: -tiltDeg (top tilts right away from Sun)
      // Equinox: 0 visual tilt toward Sun (sideways tilt)
      const effectiveTiltDeg = tiltDeg * activeSeason.subsolarSign;
      const axisRad = (-effectiveTiltDeg * Math.PI) / 180;

      // Two equal-width parallel sunlight beam bands (Northern vs Southern mid-latitudes)
      const beamHalfH = earthR * 0.14;
      const upperBeamY = earthY - earthR * 0.44;
      const lowerBeamY = earthY + earthR * 0.44;

      const drawLightBand = (cy: number, densityPct: number, label: string) => {
        const hitX = earthX - Math.sqrt(Math.max(0, earthR * earthR - (cy - earthY) ** 2));
        const grad = ctx.createLinearGradient(28, cy, hitX, cy);
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
        grad.addColorStop(1, 'rgba(245, 196, 105, 0.45)');
        ctx.fillStyle = grad;
        ctx.fillRect(28, cy - beamHalfH, Math.max(0, hitX - 28), beamHalfH * 2);

        // Photon wave dashes inside the beam
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = calmMotion ? 0 : -t * 26;
        ctx.beginPath();
        ctx.moveTo(28, cy);
        ctx.lineTo(hitX, cy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Surface footprint arc highlight showing beam concentration
        ctx.fillStyle = densityPct >= 75 ? '#f5c469' : '#38bdf8';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(`${label}: ${densityPct}%`, 34, cy - beamHalfH - 4);
      };

      drawLightBand(upperBeamY, solarDensity.northPct, 'North');
      drawLightBand(lowerBeamY, solarDensity.southPct, 'South');

      // Earth globe
      ctx.save();
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
      ctx.clip();

      // Base ocean & landmass tint
      const globeGrad = ctx.createRadialGradient(
        earthX - earthR * 0.4,
        earthY - earthR * 0.2,
        earthR * 0.1,
        earthX,
        earthY,
        earthR,
      );
      globeGrad.addColorStop(0, '#38bdf8');
      globeGrad.addColorStop(0.55, '#1d4ed8');
      globeGrad.addColorStop(1, '#0b1736');
      ctx.fillStyle = globeGrad;
      ctx.fillRect(earthX - earthR, earthY - earthR, earthR * 2, earthR * 2);

      // Stylized green continents rotated with axial tilt
      ctx.save();
      ctx.translate(earthX, earthY);
      ctx.rotate(axisRad);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-earthR * 0.25, -earthR * 0.3, earthR * 0.28, earthR * 0.18, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(earthR * 0.15, earthR * 0.22, earthR * 0.22, earthR * 0.24, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Equator line
      ctx.strokeStyle = 'rgba(245, 196, 105, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-earthR, 0);
      ctx.lineTo(earthR, 0);
      ctx.stroke();

      // Polar caps
      ctx.fillStyle = 'rgba(241, 245, 249, 0.75)';
      ctx.fillRect(-earthR * 0.35, -earthR, earthR * 0.7, earthR * 0.14);
      ctx.fillRect(-earthR * 0.35, earthR * 0.86, earthR * 0.7, earthR * 0.14);
      ctx.restore();

      // Night hemisphere shadow (always right half since Sun is on left)
      const shadowGrad = ctx.createLinearGradient(
        earthX - earthR * 0.12,
        earthY,
        earthX + earthR * 0.4,
        earthY,
      );
      shadowGrad.addColorStop(0, 'rgba(2, 4, 12, 0)');
      shadowGrad.addColorStop(1, 'rgba(2, 4, 12, 0.82)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(earthX - earthR * 0.15, earthY - earthR, earthR * 1.2, earthR * 2);
      ctx.restore();

      // Axial Tilt Pole Rod
      ctx.save();
      ctx.translate(earthX, earthY);
      ctx.rotate(axisRad);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -earthR * 1.28);
      ctx.lineTo(0, earthR * 1.28);
      ctx.stroke();

      ctx.fillStyle = '#f5c469';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText('N', -4, -earthR * 1.34);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('S', -4, earthR * 1.44);
      ctx.restore();

      // Mini Orbit Inset (Top-Right) proving distance is NOT the cause
      const orbCx = width - 54;
      const orbCy = 46;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(orbCx, orbCy, 36, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(orbCx + 4, orbCy, 4.5, 0, Math.PI * 2); // Slight eccentricity
      ctx.fill();

      const orbAngle =
        seasonId === 'june-solstice'
          ? Math.PI
          : seasonId === 'sep-equinox'
            ? Math.PI * 1.5
            : seasonId === 'dec-solstice'
              ? 0
              : Math.PI * 0.5;
      const ex = orbCx + Math.cos(orbAngle) * 36;
      const ey = orbCy + Math.sin(orbAngle) * 22;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ex, ey, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '500 9px "JetBrains Mono", monospace';
      ctx.fillText('Orbit View', orbCx - 27, orbCy + 34);

      if (!calmMotion) {
        rafId = requestAnimationFrame(drawSeasons);
      }
    };

    if (calmMotion) {
      drawSeasons(0);
    } else {
      rafId = requestAnimationFrame(drawSeasons);
    }

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [tiltDeg, seasonId, activeSeason.subsolarSign, solarDensity.northPct, solarDensity.southPct, calmMotion]);

  // Canvas B: Star Scintillation vs Steady Planet
  useEffect(() => {
    const canvas = twinkleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 460;
    let height = 270;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(250, Math.floor(rect?.width ?? 460));
      height = Math.max(240, Math.floor(rect?.height ?? 270));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    resize();

    const turbStrength =
      TURBULENCE_MODES.find((m) => m.id === turbulence)?.strength ?? 0.72;

    const drawScintillation = (timeMs: number) => {
      const t = calmMotion ? 0.6 : timeMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = '#050918';
      ctx.fillRect(0, 0, width, height);

      const midY = height * 0.5;
      const atmoLeft = width * 0.34;
      const atmoRight = width * 0.72;
      const eyeX = width * 0.87;

      // Divider between Star (top) and Planet (bottom)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(12, midY);
      ctx.lineTo(width - 12, midY);
      ctx.stroke();

      // Turbulent atmosphere band
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.fillRect(atmoLeft, 12, atmoRight - atmoLeft, height - 24);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.strokeRect(atmoLeft, 12, atmoRight - atmoLeft, height - 24);

      ctx.fillStyle = 'rgba(125, 211, 252, 0.82)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('Turbulent Air Pockets', atmoLeft + 8, 26);

      // Moving refractive air eddies inside the atmospheric band
      for (let i = 0; i < 9; i++) {
        const ex = atmoLeft + ((i * 29 + 14) % Math.max(40, atmoRight - atmoLeft - 24)) + 12;
        const ey =
          36 + ((i * 47 + t * 28 * turbStrength) % Math.max(40, height - 56));
        const r = 11 + (i % 3) * 4;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // --- TOP LANE: Distant Star (Single Pinpoint Beam) ---
      const starY = midY * 0.54;
      const jitterY = Math.sin(t * 7.2 * turbStrength) * 8 * turbStrength
        + Math.cos(t * 11.4 * turbStrength) * 4 * turbStrength;
      const starBrightness = calmMotion
        ? 0.9
        : Math.min(1, Math.max(0.28, 0.72 + 0.35 * Math.sin(t * 8.5 * turbStrength)));

      ctx.fillStyle = '#e0f2fe';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Distant Star (Pinpoint)', 14, 28);

      // Incoming pinpoint source dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(26, starY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Single thin ray bending inside turbulent air
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.4 + starBrightness * 0.55})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(26, starY);
      ctx.lineTo(atmoLeft, starY);
      ctx.quadraticCurveTo(
        (atmoLeft + atmoRight) * 0.5,
        starY + jitterY,
        atmoRight,
        starY + jitterY * 0.55,
      );
      ctx.lineTo(eyeX - 28, starY + jitterY * 0.35);
      ctx.stroke();

      // Star Eyepiece Preview Circle
      ctx.fillStyle = '#030612';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(eyeX, starY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const starPreviewX = eyeX + jitterY * 0.38;
      const starPreviewY = starY + Math.cos(t * 9.1 * turbStrength) * 3.5 * turbStrength;
      const starHalo = ctx.createRadialGradient(
        starPreviewX,
        starPreviewY,
        0.5,
        starPreviewX,
        starPreviewY,
        12 * starBrightness,
      );
      starHalo.addColorStop(0, `rgba(255, 255, 255, ${starBrightness})`);
      starHalo.addColorStop(0.45, `rgba(125, 211, 252, ${starBrightness * 0.65})`);
      starHalo.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = starHalo;
      ctx.beginPath();
      ctx.arc(starPreviewX, starPreviewY, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillText('Twinkles!', eyeX - 24, starY + 38);

      // --- BOTTOM LANE: Nearby Planet (Wide Bundle of Rays) ---
      const planetY = midY + (height - midY) * 0.52;
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Planet (Wide Disk)', 14, midY + 22);

      // Planet source disk
      ctx.fillStyle = '#f5c469';
      ctx.beginPath();
      ctx.arc(26, planetY, 9, 0, Math.PI * 2);
      ctx.fill();

      // 5 rays across the planet's angular disk wiggle individually, averaging out!
      for (let r = -2; r <= 2; r++) {
        const yOff = r * 4;
        const localWiggle =
          Math.sin(t * 6.5 * turbStrength + r * 1.9) * 3.5 * turbStrength;
        ctx.strokeStyle = 'rgba(245, 196, 105, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(32, planetY + yOff);
        ctx.lineTo(atmoLeft, planetY + yOff);
        ctx.quadraticCurveTo(
          (atmoLeft + atmoRight) * 0.5,
          planetY + yOff + localWiggle,
          atmoRight,
          planetY + yOff * 0.85,
        );
        ctx.lineTo(eyeX - 28, planetY + yOff * 0.6);
        ctx.stroke();
      }

      // Planet Eyepiece Preview Circle (Steady!)
      ctx.fillStyle = '#030612';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(eyeX, planetY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const pGlow = ctx.createRadialGradient(eyeX, planetY, 2, eyeX, planetY, 15);
      pGlow.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
      pGlow.addColorStop(0.65, 'rgba(245, 196, 105, 0.82)');
      pGlow.addColorStop(1, 'rgba(245, 196, 105, 0)');
      ctx.fillStyle = pGlow;
      ctx.beginPath();
      ctx.arc(eyeX, planetY, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#34d399';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillText('Steady!', eyeX - 20, planetY + 38);

      if (!calmMotion) {
        rafId = requestAnimationFrame(drawScintillation);
      }
    };

    if (calmMotion) {
      drawScintillation(0);
    } else {
      rafId = requestAnimationFrame(drawScintillation);
    }

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [turbulence, calmMotion]);

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Mini-Lab 1: Axial Tilt & Seasons */}
      <div className="glass-card flex flex-col justify-between rounded-3xl p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#f5c469]" />
              <span className="font-mono text-xs uppercase tracking-widest text-[#f5c469]">
                Lab 03A · Axial Tilt &amp; Seasons
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleTiltChange(23.5)}
              className="rounded-full border border-slate-700/70 bg-slate-900/70 px-2.5 py-0.5 font-mono text-[10px] text-slate-300 transition hover:border-[#f5c469]/60 hover:text-[#f5c469]"
            >
              Reset 23.5°
            </button>
          </div>
          <h3 className="mt-1 font-display text-xl font-bold text-white">
            Why Seasons Happen (Tilt, Not Distance)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
            Earth is actually <em>farthest</em> from the Sun in July. Seasons happen because axial tilt concentrates or spreads the same sunlight beams.
          </p>

          {/* Controls */}
          <div className="mt-4 rounded-2xl border border-slate-800/80 bg-[#050918]/75 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="axial-tilt-slider" className="font-semibold text-slate-200">
                Planet Axial Tilt
              </label>
              <span className="font-mono font-bold text-[#f5c469]">{tiltDeg.toFixed(1)}°</span>
            </div>
            <input
              id="axial-tilt-slider"
              type="range"
              min={0}
              max={45}
              step={0.5}
              value={tiltDeg}
              onChange={(e) => handleTiltChange(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-[#f5c469]"
            />

            <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {SEASONS.map((s) => {
                const active = s.id === seasonId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSeasonSelect(s.id)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#f5c469]/60 bg-[#f5c469]/15 text-[#f5c469]'
                        : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {s.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative mt-4 h-64 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#050918]">
            <canvas ref={seasonsCanvasRef} className="block h-full w-full" />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-slate-800/80 bg-[#050918]/70 p-3.5 text-xs sm:grid-cols-2">
          <div>
            <span className="font-mono text-[10px] uppercase text-slate-400">Northern Hemisphere</span>
            <p className="mt-0.5 font-medium text-slate-100">{activeSeason.northSeason}</p>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase text-slate-400">Southern Hemisphere</span>
            <p className="mt-0.5 font-medium text-slate-100">{activeSeason.southSeason}</p>
          </div>
          <div className="border-t border-slate-800/70 pt-2 text-[11px] text-slate-400 sm:col-span-2">
            Sun–Earth distance at {activeSeason.label}:{' '}
            <strong className="font-mono text-[#38bdf8]">{activeSeason.distanceMkm}</strong>
          </div>
        </div>
      </div>

      {/* Mini-Lab 2: Why Stars Twinkle vs Steady Planets */}
      <div className="glass-card flex flex-col justify-between rounded-3xl p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#38bdf8]" />
            <span className="font-mono text-xs uppercase tracking-widest text-[#38bdf8]">
              Lab 03B · Atmospheric Scintillation
            </span>
          </div>
          <h3 className="mt-1 font-display text-xl font-bold text-white">
            Why Stars Twinkle &amp; Planets Shine Steady
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300/90">
            Stars are so far away their light arrives as a single pinpoint ray tossed around by moving air pockets. Planets show a wider disk whose rays average out!
          </p>

          {/* Turbulence Selector */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/80 bg-[#050918]/75 p-3.5">
            <span className="text-xs font-semibold text-slate-200">Atmospheric Turbulence</span>
            <div className="flex gap-1.5" role="group" aria-label="Atmospheric turbulence selector">
              {TURBULENCE_MODES.map((m) => {
                const active = m.id === turbulence;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTurbulence(m.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                        : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative mt-4 h-64 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#050918]">
            <canvas ref={twinkleCanvasRef} className="block h-full w-full" />
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-800/80 bg-[#050918]/70 p-3.5 text-xs leading-relaxed text-slate-300">
          <span className="font-semibold text-[#34d399]">Backyard Sky Rule: </span>
          Spot a bright jewel near the horizon? Watch for 10 seconds. If it flickers rapidly in brightness or color, it’s a <strong className="text-white">star</strong>; if it glows calm and steady, you’re likely looking at <strong className="text-[#f5c469]">Venus, Jupiter, Mars, or Saturn</strong>.
        </div>
      </div>
    </section>
  );
}
