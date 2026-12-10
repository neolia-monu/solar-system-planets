import { Gauge, Layers, Thermometer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ATMOSPHERE_LAYERS } from '../../data/starsAndSky';
import type { AtmosphereLayerData } from '../../types/cosmos';

interface AtmosphereElevatorProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
  initialAltitudeKm?: number;
}

const LAYER_STOP_KM: Record<string, number> = {
  troposphere: 6,
  stratosphere: 30,
  mesosphere: 68,
  thermosphere: 260,
  exosphere: 600,
};

function getLayerForAltitude(km: number): AtmosphereLayerData {
  if (km >= 600) {
    return ATMOSPHERE_LAYERS.find((l) => l.id === 'exosphere') ?? ATMOSPHERE_LAYERS[4];
  }
  return (
    ATMOSPHERE_LAYERS.find((l) => km >= l.minKm && km < l.maxKm) ?? ATMOSPHERE_LAYERS[0]
  );
}

/** Piecewise thermal & barometric model from 0 to 600 km. */
function computeAtmosphereTelemetry(km: number): {
  tempC: number;
  pressurePct: string;
  densityNote: string;
} {
  let tempC = 15;
  if (km <= 12) {
    tempC = 15 - (km / 12) * 71; // 15°C -> -56°C
  } else if (km <= 50) {
    tempC = -56 + ((km - 12) / 38) * 54; // -56°C -> -2°C
  } else if (km <= 85) {
    tempC = -2 - ((km - 50) / 35) * 88; // -2°C -> -90°C
  } else {
    tempC = -90 + Math.min(1, (km - 85) / 415) * 1490; // -90°C -> 1,400°C kinetic
  }

  // Approximate scale-height pressure drop (~7.5 km scale height lower down)
  const pct = 100 * Math.exp(-km / 7.8);
  let pressurePct: string;
  if (km === 0) {
    pressurePct = '100.0%';
  } else if (pct >= 1) {
    pressurePct = `${pct.toFixed(1)}%`;
  } else if (pct >= 0.001) {
    pressurePct = `${pct.toFixed(3)}%`;
  } else if (km < 120) {
    pressurePct = `${pct.toExponential(1)}%`;
  } else {
    pressurePct = '< 0.00001% (Near-Vacuum)';
  }

  let densityNote = 'Breathable sea-level air column';
  if (km > 5 && km <= 12) densityNote = 'Jet cruising & Everest summit zone';
  else if (km > 12 && km <= 50) densityNote = 'UV-absorbing ozone shield';
  else if (km > 50 && km <= 85) densityNote = 'Dense enough to vaporize meteors';
  else if (km > 85 && km < 600) densityNote = 'Solar wind excites aurora curtains';
  else if (km >= 600) densityNote = 'Atoms drift freely into space';

  return { tempC: Math.round(tempC), pressurePct, densityNote };
}

/** Nonlinear visual y-mapping so lower layers (0-100km) remain spacious alongside 100-600km. */
function kmToY(km: number, topPad: number, usableH: number): number {
  const norm = Math.pow(Math.min(Math.max(km, 0), 600) / 600, 0.46);
  return topPad + (1 - norm) * usableH;
}

const COLUMN_STARS = Array.from({ length: 56 }, (_, i) => ({
  x: ((i * 67 + 13) % 92) / 100 + 0.04,
  y: ((i * 29 + 5) % 52) / 100,
  r: 0.7 + (i % 3) * 0.4,
  phase: i * 1.1,
}));

export function AtmosphereElevator({
  onDiscover,
  calmMotion,
  initialAltitudeKm = 18,
}: AtmosphereElevatorProps) {
  const [altitudeKm, setAltitudeKm] = useState<number>(initialAltitudeKm);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setAltitudeKm(initialAltitudeKm);
    if (initialAltitudeKm >= 85 && initialAltitudeKm < 600) {
      onDiscover('aurora-layer');
    }
  }, [initialAltitudeKm, onDiscover]);

  const activeLayer = useMemo(() => getLayerForAltitude(altitudeKm), [altitudeKm]);
  const telemetry = useMemo(() => computeAtmosphereTelemetry(altitudeKm), [altitudeKm]);

  const handleAltitudeChange = (km: number) => {
    setAltitudeKm(km);
    if (km >= 85 && km < 600) {
      onDiscover('aurora-layer');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 520;
    let height = 430;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect?.width ?? 520));
      height = Math.max(360, Math.floor(rect?.height ?? 430));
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

    const drawColumn = (timeMs: number) => {
      const t = calmMotion ? 0 : timeMs * 0.001;
      const topPad = 24;
      const bottomPad = 28;
      const usableH = height - topPad - bottomPad;
      const rulerX = 64;

      // Sky-to-space vertical gradient
      const bgGrad = ctx.createLinearGradient(0, topPad, 0, height);
      bgGrad.addColorStop(0, '#02040c');
      bgGrad.addColorStop(0.32, '#050b1f');
      bgGrad.addColorStop(0.58, '#0c234d');
      bgGrad.addColorStop(0.82, '#1d5da8');
      bgGrad.addColorStop(1, '#5cb8f5');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Upper-atmosphere / Exosphere stars
      for (let i = 0; i < COLUMN_STARS.length; i++) {
        const s = COLUMN_STARS[i];
        const twinkle = calmMotion ? 0.85 : 0.6 + 0.4 * Math.sin(t * 2 + s.phase);
        const fade = Math.max(0, 1 - s.y * 1.9);
        ctx.fillStyle = `rgba(226, 232, 240, ${twinkle * fade})`;
        ctx.beginPath();
        ctx.arc(rulerX + s.x * (width - rulerX - 16), topPad + s.y * usableH, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layer boundary ticks & subtle bands
      const boundaries = [
        { km: 600, label: '600 km · Exosphere' },
        { km: 408, label: '408 km · ISS Orbit', accent: '#34d399' },
        { km: 100, label: '100 km · Kármán Line', accent: '#f5c469' },
        { km: 85, label: '85 km · Thermosphere' },
        { km: 50, label: '50 km · Mesosphere' },
        { km: 12, label: '12 km · Stratosphere' },
        { km: 0, label: '0 km · Surface' },
      ];

      ctx.lineWidth = 1;
      for (const b of boundaries) {
        const y = kmToY(b.km, topPad, usableH);
        ctx.strokeStyle = b.accent ? `${b.accent}66` : 'rgba(148, 163, 184, 0.22)';
        ctx.setLineDash(b.km === 100 || b.km === 408 ? [5, 4] : [2, 4]);
        ctx.beginPath();
        ctx.moveTo(rulerX, y);
        ctx.lineTo(width - 12, y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = b.accent ?? 'rgba(203, 213, 225, 0.78)';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(`${b.km}km`, 10, y + 3);
        ctx.fillStyle = b.accent ?? 'rgba(148, 163, 184, 0.72)';
        ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(b.label.split('·')[1]?.trim() ?? '', rulerX + 10, y - 4);
      }

      // 1. Exosphere (~600 km): GPS / weather satellite
      {
        const y = kmToY(565, topPad, usableH);
        const sx = rulerX + ((width - rulerX) * (calmMotion ? 0.68 : 0.25 + ((t * 0.08) % 0.65)));
        ctx.fillStyle = '#a78bfa';
        ctx.fillRect(sx - 5, y - 3, 10, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(sx - 16, y - 2, 9, 4);
        ctx.fillRect(sx + 7, y - 2, 9, 4);
      }

      // 2. Thermosphere (85–600 km): Shimmering Aurora Borealis curtains + ISS
      {
        const auroraTop = kmToY(310, topPad, usableH);
        const auroraBot = kmToY(115, topPad, usableH);
        const ribbonCount = 14;
        for (let i = 0; i < ribbonCount; i++) {
          const frac = i / (ribbonCount - 1);
          const rx = rulerX + 42 + frac * (width - rulerX - 88);
          const sway = calmMotion ? 0 : Math.sin(t * 1.4 + i * 0.65) * 10;
          const curGrad = ctx.createLinearGradient(rx, auroraTop, rx + sway, auroraBot);
          curGrad.addColorStop(0, 'rgba(167, 139, 250, 0)');
          curGrad.addColorStop(0.35, 'rgba(52, 211, 153, 0.34)');
          curGrad.addColorStop(0.85, 'rgba(52, 211, 153, 0.52)');
          curGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
          ctx.strokeStyle = curGrad;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(rx + sway * 0.4, auroraTop);
          ctx.quadraticCurveTo(
            rx + sway,
            (auroraTop + auroraBot) * 0.5,
            rx - sway * 0.3,
            auroraBot,
          );
          ctx.stroke();
        }

        // ISS at 408 km
        const issY = kmToY(408, topPad, usableH);
        const issX = rulerX + 55 + ((width - rulerX - 110) * (calmMotion ? 0.58 : (t * 0.06) % 1));
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(issX - 16, issY);
        ctx.lineTo(issX + 16, issY);
        ctx.stroke();
        ctx.fillStyle = '#f5c469';
        ctx.fillRect(issX - 14, issY - 6, 4, 12);
        ctx.fillRect(issX + 10, issY - 6, 4, 12);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(issX - 3, issY - 3, 6, 6);
      }

      // 3. Mesosphere (50–85 km): Shooting stars / meteor streaks
      {
        const mTop = kmToY(82, topPad, usableH);
        const mBot = kmToY(54, topPad, usableH);
        for (let m = 0; m < 2; m++) {
          const cycle = calmMotion ? 0.45 + m * 0.3 : (t * 0.55 + m * 0.5) % 1;
          const mx = lerpPos(rulerX + 90 + m * 95, rulerX + 35 + m * 105, cycle);
          const my = lerpPos(mTop, mBot, cycle);
          const tailGrad = ctx.createLinearGradient(mx + 22, my - 12, mx, my);
          tailGrad.addColorStop(0, 'rgba(251, 113, 133, 0)');
          tailGrad.addColorStop(1, 'rgba(253, 224, 71, 0.95)');
          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(mx + 22, my - 12);
          ctx.lineTo(mx, my);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mx, my, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Stratosphere (12–50 km): Ozone band + Weather Balloon
      {
        const ozTop = kmToY(36, topPad, usableH);
        const ozBot = kmToY(20, topPad, usableH);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fillRect(rulerX, ozTop, width - rulerX - 12, ozBot - ozTop);

        const balY = kmToY(31, topPad, usableH) + (calmMotion ? 0 : Math.sin(t * 1.2) * 3);
        const balX = width * 0.72;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
        ctx.beginPath();
        ctx.arc(balX, balY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(balX, balY + 6);
        ctx.lineTo(balX, balY + 14);
        ctx.stroke();
        ctx.fillStyle = '#f5c469';
        ctx.fillRect(balX - 2, balY + 14, 4, 3);
      }

      // 5. Troposphere (0–12 km): Clouds, rain & mountain peak
      {
        const surfY = kmToY(0, topPad, usableH);
        const tropTop = kmToY(12, topPad, usableH);

        // Terrain / Everest silhouette
        ctx.fillStyle = '#0b1628';
        ctx.beginPath();
        ctx.moveTo(rulerX, height);
        ctx.lineTo(rulerX, surfY);
        ctx.lineTo(rulerX + 44, surfY - 14);
        ctx.lineTo(rulerX + 76, surfY - 3);
        ctx.lineTo(width, surfY + 2);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();

        // Clouds & rain streaks
        const cloudY = (surfY + tropTop) * 0.52;
        for (let c = 0; c < 3; c++) {
          const cx =
            rulerX + 52 + ((c * 105 + (calmMotion ? 0 : t * 10)) % Math.max(width - rulerX - 70, 90));
          ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
          ctx.beginPath();
          ctx.arc(cx, cloudY, 8, 0, Math.PI * 2);
          ctx.arc(cx + 9, cloudY - 3, 9, 0, Math.PI * 2);
          ctx.arc(cx + 18, cloudY, 7, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 1;
          for (let r = 0; r < 3; r++) {
            const rainOffset = calmMotion ? 0 : (t * 24 + r * 4) % 10;
            ctx.beginPath();
            ctx.moveTo(cx + r * 7, cloudY + 9 + rainOffset);
            ctx.lineTo(cx + r * 7 - 2, cloudY + 15 + rainOffset);
            ctx.stroke();
          }
        }
      }

      // Vertical elevator guide rail
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rulerX, topPad);
      ctx.lineTo(rulerX, kmToY(0, topPad, usableH));
      ctx.stroke();

      // Active Altitude Probe Capsule
      const probeY = kmToY(altitudeKm, topPad, usableH);
      ctx.strokeStyle = activeLayer.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rulerX - 10, probeY);
      ctx.lineTo(width - 14, probeY);
      ctx.stroke();

      ctx.fillStyle = activeLayer.accentColor;
      ctx.beginPath();
      ctx.arc(rulerX, probeY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#040714';
      ctx.beginPath();
      ctx.arc(rulerX, probeY, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Probe Altitude Badge
      ctx.fillStyle = 'rgba(4, 7, 20, 0.85)';
      ctx.strokeStyle = activeLayer.accentColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(width - 122, Math.max(6, probeY - 13), 110, 24, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(`ALT ${altitudeKm} km`, width - 108, Math.max(22, probeY + 3));

      if (!calmMotion) {
        rafId = requestAnimationFrame(drawColumn);
      }
    };

    if (calmMotion) {
      drawColumn(0);
    } else {
      rafId = requestAnimationFrame(drawColumn);
    }

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [altitudeKm, activeLayer.accentColor, calmMotion]);

  return (
    <section className="glass-card rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/70 pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#34d399]" />
            <span className="font-mono text-xs uppercase tracking-widest text-[#34d399]">
              Lab 02 · Vertical Atmosphere Column (0 – 600 km)
            </span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
            Atmosphere Elevator Explorer
          </h2>
          <p className="mt-1 text-sm text-slate-300/90">
            Ride from sea-level weather clouds up through burning meteors, glowing aurora curtains, and the ISS orbit.
          </p>
        </div>

        {/* Clickable Layer Pills */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Atmosphere layer pills">
          {ATMOSPHERE_LAYERS.map((layer) => {
            const isActive = layer.id === activeLayer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => handleAltitudeChange(LAYER_STOP_KM[layer.id] ?? layer.minKm)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'text-white shadow-sm'
                    : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                }`}
                style={
                  isActive
                    ? {
                        borderColor: layer.accentColor,
                        backgroundColor: `${layer.accentColor}24`,
                      }
                    : undefined
                }
              >
                {layer.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Animated Vertical Canvas */}
        <div className="relative h-[400px] overflow-hidden rounded-2xl border border-slate-800/80 bg-[#040714] lg:col-span-6 lg:h-[440px]">
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>

        {/* Controls + Telemetry + Active Layer Card */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-6">
          <div className="rounded-2xl border border-slate-800/80 bg-[#050918]/75 p-4">
            <div className="flex items-center justify-between">
              <label htmlFor="altitude-slider" className="text-xs font-semibold text-slate-200">
                Elevator Altitude
              </label>
              <span
                className="font-mono text-base font-bold"
                style={{ color: activeLayer.accentColor }}
              >
                {altitudeKm} km
              </span>
            </div>
            <input
              id="altitude-slider"
              type="range"
              min={0}
              max={600}
              step={1}
              value={altitudeKm}
              onChange={(e) => handleAltitudeChange(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-[#34d399]"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400">
              <span>0 km (Surface)</span>
              <span>100 km (Space Line)</span>
              <span>408 km (ISS)</span>
              <span>600 km</span>
            </div>
          </div>

          {/* Live Temp & Pressure Card */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-800/80 bg-[#050918]/75 p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
                <Thermometer className="h-3.5 w-3.5 text-[#fb7185]" />
                <span>Live Air Temperature</span>
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-white">
                {telemetry.tempC} °C
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                Layer range: {activeLayer.tempRangeC}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#050918]/75 p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
                <Gauge className="h-3.5 w-3.5 text-[#38bdf8]" />
                <span>Atmospheric Pressure</span>
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#38bdf8] sm:text-xl">
                {telemetry.pressurePct}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">{telemetry.densityNote}</div>
            </div>
          </div>

          {/* Active Layer Data Card */}
          <div
            className="flex-1 rounded-2xl border bg-[#050918]/80 p-4"
            style={{ borderColor: `${activeLayer.accentColor}44` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-white">{activeLayer.name}</h3>
              <span
                className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                style={{
                  color: activeLayer.accentColor,
                  backgroundColor: `${activeLayer.accentColor}1f`,
                }}
              >
                {activeLayer.altitudeRangeKm}
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-slate-300">{activeLayer.summary}</p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {activeLayer.phenomena.map((item) => (
                <span
                  key={item}
                  className="rounded-lg border border-slate-700/70 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-200"
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="mt-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-xs text-slate-300">
              <span className="font-semibold text-[#f5c469]">Observatory Note: </span>
              {activeLayer.funFact}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function lerpPos(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
