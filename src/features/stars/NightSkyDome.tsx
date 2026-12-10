import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Eye, EyeOff, MapPin, Sparkles, Tag } from 'lucide-react';
import { CONSTELLATIONS } from '../../data/starsAndSky';
import type { ConstellationData, ConstellationStar } from '../../types/cosmos';

export interface NightSkyDomeProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
  focusId?: string | null;
}

interface DomeSector {
  cx: number;
  cy: number;
  boxW: number;
  boxH: number;
}

const DOME_SECTORS: Record<string, DomeSector> = {
  'ursa-major': { cx: -0.44, cy: -0.44, boxW: 0.46, boxH: 0.34 },
  cassiopeia: { cx: 0.42, cy: -0.46, boxW: 0.4, boxH: 0.32 },
  cygnus: { cx: 0.14, cy: -0.02, boxW: 0.36, boxH: 0.4 },
  pleiades: { cx: -0.54, cy: 0.04, boxW: 0.24, boxH: 0.24 },
  orion: { cx: -0.34, cy: 0.44, boxW: 0.38, boxH: 0.4 },
  scorpius: { cx: 0.42, cy: 0.42, boxW: 0.4, boxH: 0.4 },
};

const LIGHT_YEAR_FACTS: Record<string, { distanceLabel: string; timeTravelStory: string }> = {
  orion: {
    distanceLabel: '548 – 1,344 light-years away',
    timeTravelStory:
      'Rigel’s blue light left ~863 years ago during the 12th century, while Betelgeuse’s warm glow began traveling ~548 years ago around the Renaissance.',
  },
  'ursa-major': {
    distanceLabel: '78 – 124 light-years away',
    timeTravelStory:
      'Most stars of the Big Dipper are a true moving family ~80 light-years away—so tonight’s photons from Alioth left Earth’s skies back in the early 1940s.',
  },
  cassiopeia: {
    distanceLabel: '55 – 615 light-years away',
    timeTravelStory:
      'Even though Cassiopeia’s W looks flat on the sky, Caph sits just 55 light-years away while Gamma Cas shines from 550 light-years deeper in the Milky Way.',
  },
  scorpius: {
    distanceLabel: '470 – 700 light-years away',
    timeTravelStory:
      'Crimson supergiant Antares sends light from ~550 light-years away—meaning the photons hitting your eyes tonight left before the invention of the telescope.',
  },
  cygnus: {
    distanceLabel: '1,500 – 2,615 light-years away',
    timeTravelStory:
      'Deneb shines from roughly 2,615 light-years away! You are seeing that blue supergiant as it looked when classical Athens was rising.',
  },
  pleiades: {
    distanceLabel: '~444 light-years away',
    timeTravelStory:
      'All Seven Sisters sit together in one young cluster ~444 light-years away—we see these newborn stars as they appeared in the late 1500s, just before Galileo.',
  },
};

const BORTLE_LABELS: Record<number, { title: string; magLimit: string; summary: string }> = {
  1: {
    title: 'Class 1 · Pristine Dark Sky',
    magLimit: '~6.8 mag',
    summary: 'Thousands of stars, textured Milky Way dust lanes, and all seven Pleiades pop effortlessly.',
  },
  2: {
    title: 'Class 2 · Typical Truly Dark Site',
    magLimit: '~6.5 mag',
    summary: 'National-park sky: rich Milky Way core and subtle star clouds remain dramatic.',
  },
  3: {
    title: 'Class 3 · Rural Sky',
    magLimit: '~6.1 mag',
    summary: 'Milky Way still spans overhead, with faint amber glow appearing low on the horizon.',
  },
  4: {
    title: 'Class 4 · Rural / Suburban Transition',
    magLimit: '~5.6 mag',
    summary: 'Milky Way loses fine dust contrast; distant city domes brighten the horizon rim.',
  },
  5: {
    title: 'Class 5 · Suburban Sky',
    magLimit: '~5.1 mag',
    summary: 'Milky Way fades to a faint smudge overhead; fainter stars begin disappearing.',
  },
  6: {
    title: 'Class 6 · Bright Suburban Sky',
    magLimit: '~4.6 mag',
    summary: 'Milky Way becomes invisible; warm skyglow washes out the lower third of the dome.',
  },
  7: {
    title: 'Class 7 · Suburban / Urban Transition',
    magLimit: '~4.2 mag',
    summary: 'Dim constellation links vanish—Pleiades shrinks to 3–4 visible stars.',
  },
  8: {
    title: 'Class 8 · City Sky',
    magLimit: '~3.8 mag',
    summary: 'Only main constellation guide stars survive against bright amber light domes.',
  },
  9: {
    title: 'Class 9 · Inner-City Sky',
    magLimit: '~3.4 mag',
    summary: 'Severe light pollution hides ~95% of stars—only brightest beacons like Rigel, Betelgeuse, and Deneb pierce through.',
  },
};

interface BackgroundStar {
  x: number; // -1..1
  y: number; // -1..1
  mag: number; // 2.4..6.8
  radius: number;
  phase: number;
  speed: number;
  rgb: string;
  inMilkyWay: boolean;
}

function buildBackgroundStars(): BackgroundStar[] {
  const list: BackgroundStar[] = [];
  // Deterministic PRNG so layout is stable across renders
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const tints = ['226,232,240', '186,230,253', '254,240,138', '253,186,116'];

  for (let i = 0; i < 420; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 0.96;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;

    // Milky Way band roughly runs along line x = 0.22 + 0.18*y (or gentle arc on the right/center)
    const distFromBand = Math.abs(x - (0.24 + 0.16 * Math.sin(y * 1.4)));
    const inMilkyWay = distFromBand < 0.24 && rand() < 0.72;

    const mag = inMilkyWay ? 4.3 + rand() * 2.4 : 2.8 + rand() * 3.9;
    list.push({
      x,
      y,
      mag,
      radius: Math.max(0.55, 2.2 - (mag - 2.5) * 0.34),
      phase: rand() * Math.PI * 2,
      speed: 0.7 + rand() * 1.6,
      rgb: tints[i % tints.length],
      inMilkyWay,
    });
  }
  return list;
}

function getStarDomePoint(
  constellationId: string,
  star: ConstellationStar,
  cx: number,
  cy: number,
  domeR: number,
): { x: number; y: number } {
  const sector = DOME_SECTORS[constellationId] ?? { cx: 0, cy: 0, boxW: 0.4, boxH: 0.4 };
  const nx = sector.cx + (star.x - 0.5) * sector.boxW;
  const ny = sector.cy + (star.y - 0.5) * sector.boxH;
  return {
    x: cx + nx * domeR,
    y: cy + ny * domeR,
  };
}

export function NightSkyDome({ onDiscover, calmMotion, focusId }: NightSkyDomeProps) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (focusId && CONSTELLATIONS.some((c) => c.id === focusId)) return focusId;
    return 'orion';
  });
  const [selectedStarName, setSelectedStarName] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [bortle, setBortle] = useState<number>(2);
  const [showLines, setShowLines] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgStarsRef = useRef<BackgroundStar[]>(buildBackgroundStars());
  const geometryRef = useRef<{ cx: number; cy: number; domeR: number }>({
    cx: 260,
    cy: 260,
    domeR: 230,
  });

  const renderStateRef = useRef({
    selectedId,
    hoveredId,
    bortle,
    showLines,
    showLabels,
    calmMotion,
  });
  renderStateRef.current = {
    selectedId,
    hoveredId,
    bortle,
    showLines,
    showLabels,
    calmMotion,
  };

  useEffect(() => {
    if (focusId && CONSTELLATIONS.some((c) => c.id === focusId)) {
      setSelectedId(focusId);
      setSelectedStarName(null);
    }
  }, [focusId]);

  const activeConstellation: ConstellationData = useMemo(
    () => CONSTELLATIONS.find((c) => c.id === selectedId) ?? CONSTELLATIONS[0],
    [selectedId],
  );

  const bortleInfo = BORTLE_LABELS[bortle] ?? BORTLE_LABELS[2];
  const timeFact = LIGHT_YEAR_FACTS[activeConstellation.id] ?? LIGHT_YEAR_FACTS.orion;

  // 60fps DPR Canvas Dome
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 520;
    let height = 520;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(260, rect.width);
      height = Math.max(260, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      geometryRef.current = {
        cx: width * 0.5,
        cy: height * 0.5,
        domeR: Math.min(width, height) * 0.44,
      };
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (timeMs: number) => {
      const {
        selectedId: selId,
        hoveredId: hovId,
        bortle: bVal,
        showLines: linesOn,
        showLabels: labelsOn,
        calmMotion: isCalm,
      } = renderStateRef.current;
      const t = isCalm ? 0 : timeMs * 0.001;
      const { cx, cy, domeR } = geometryRef.current;

      ctx.clearRect(0, 0, width, height);

      // Pollution factor 0 (Bortle 1) -> 1 (Bortle 9)
      const pollution = (bVal - 1) / 8;
      const limitingMag = 6.8 - pollution * 3.4; // 6.8 down to 3.4
      const milkyWayAlpha = Math.max(0, 1 - pollution * 1.45);

      ctx.save();
      // Clip inside circular dome
      ctx.beginPath();
      ctx.arc(cx, cy, domeR, 0, Math.PI * 2);
      ctx.clip();

      // Base sky gradient (deep navy -> washed slate-amber with Bortle)
      const skyGrad = ctx.createRadialGradient(cx, cy, domeR * 0.08, cx, cy, domeR);
      const zenithR = Math.round(3 + pollution * 22);
      const zenithG = Math.round(7 + pollution * 24);
      const zenithB = Math.round(22 + pollution * 34);
      const rimR = Math.round(8 + pollution * 92);
      const rimG = Math.round(14 + pollution * 58);
      const rimB = Math.round(36 + pollution * 38);
      skyGrad.addColorStop(0, `rgb(${zenithR}, ${zenithG}, ${zenithB})`);
      skyGrad.addColorStop(0.75, `rgb(${Math.round((zenithR + rimR) * 0.5)}, ${Math.round((zenithG + rimG) * 0.5)}, ${Math.round((zenithB + rimB) * 0.5)})`);
      skyGrad.addColorStop(1, `rgb(${rimR}, ${rimG}, ${rimB})`);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(cx - domeR, cy - domeR, domeR * 2, domeR * 2);

      // Milky Way Dust Band (fades cleanly with Bortle)
      if (milkyWayAlpha > 0.02) {
        ctx.save();
        ctx.translate(cx + domeR * 0.24, cy);
        ctx.rotate(-0.18);
        const mwGrad = ctx.createRadialGradient(0, 0, domeR * 0.05, 0, 0, domeR * 0.92);
        mwGrad.addColorStop(0, `rgba(186, 230, 253, ${0.15 * milkyWayAlpha})`);
        mwGrad.addColorStop(0.35, `rgba(125, 211, 252, ${0.09 * milkyWayAlpha})`);
        mwGrad.addColorStop(0.7, `rgba(167, 139, 250, ${0.04 * milkyWayAlpha})`);
        mwGrad.addColorStop(1, 'rgba(4, 7, 20, 0)');
        ctx.scale(0.42, 1.18);
        ctx.fillStyle = mwGrad;
        ctx.beginPath();
        ctx.arc(0, 0, domeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Background twinkling starfield filtered by limiting magnitude
      for (const st of bgStarsRef.current) {
        if (st.mag > limitingMag) continue;
        const magFade = Math.min(1, (limitingMag - st.mag) / 1.15);
        const twinkle = isCalm ? 0.85 : 0.65 + 0.35 * Math.sin(t * st.speed + st.phase);
        const alpha = magFade * twinkle * (st.inMilkyWay ? 0.62 : 0.82);
        if (alpha <= 0.03) continue;

        ctx.fillStyle = `rgba(${st.rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx + st.x * domeR, cy + st.y * domeR, st.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle celestial altitude rings
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (const ringFrac of [0.33, 0.66]) {
        ctx.beginPath();
        ctx.arc(cx, cy, domeR * ringFrac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Constellations
      for (const con of CONSTELLATIONS) {
        const isSelected = con.id === selId;
        const isHovered = con.id === hovId;
        const pts = con.stars.map((s) => getStarDomePoint(con.id, s, cx, cy, domeR));

        // Sector highlight halo when hovered or selected
        const sector = DOME_SECTORS[con.id];
        if (sector && (isSelected || isHovered)) {
          const sx = cx + sector.cx * domeR;
          const sy = cy + sector.cy * domeR;
          const sr = Math.max(sector.boxW, sector.boxH) * domeR * 0.62;
          const halo = ctx.createRadialGradient(sx, sy, 6, sx, sy, sr);
          halo.addColorStop(0, isSelected ? 'rgba(56, 189, 248, 0.14)' : 'rgba(245, 196, 105, 0.09)');
          halo.addColorStop(1, 'rgba(4, 7, 20, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Constellation Lines
        if (linesOn) {
          ctx.strokeStyle = isSelected
            ? 'rgba(56, 189, 248, 0.85)'
            : isHovered
              ? 'rgba(245, 196, 105, 0.65)'
              : `rgba(148, 163, 184, ${(0.34 * (1 - pollution * 0.55)).toFixed(2)})`;
          ctx.lineWidth = isSelected ? 1.9 : 1.2;
          ctx.beginPath();
          for (const [a, b] of con.lines) {
            const pA = pts[a];
            const pB = pts[b];
            if (!pA || !pB) continue;
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
          }
          ctx.stroke();
        }

        // Constellation Stars (scaled by magnitude & affected by Bortle)
        con.stars.forEach((star, idx) => {
          const pt = pts[idx];
          const visMargin = limitingMag - star.magnitude;
          const visibility = Math.max(0.08, Math.min(1, visMargin / 1.4));
          const baseSize = Math.max(2.0, 5.2 - star.magnitude * 0.72);
          const color = star.colorHex ?? '#e0f2fe';

          // Glow
          ctx.globalAlpha = visibility * (isSelected ? 0.52 : 0.3);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, baseSize * 2.4, 0, Math.PI * 2);
          ctx.fill();

          // Core dot
          ctx.globalAlpha = Math.max(0.14, visibility);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, baseSize, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = Math.max(0.14, visibility * 0.85);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, baseSize * 0.75, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        });

        // Constellation Name Label
        if (labelsOn && sector) {
          const lx = cx + sector.cx * domeR;
          const ly = cy + (sector.cy - sector.boxH * 0.58) * domeR;
          ctx.font = isSelected
            ? '600 12px "Space Grotesk", sans-serif'
            : '500 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = isSelected
            ? '#f5c469'
            : isHovered
              ? '#ffffff'
              : `rgba(203, 213, 225, ${(0.82 - pollution * 0.35).toFixed(2)})`;
          ctx.fillText(con.name, lx, Math.max(cy - domeR + 18, ly));
        }
      }

      // Warm sodium-vapor horizon skyglow overlay as Bortle increases
      if (pollution > 0.12) {
        const horizonGlow = ctx.createRadialGradient(cx, cy, domeR * 0.45, cx, cy, domeR);
        horizonGlow.addColorStop(0, 'rgba(251, 146, 60, 0)');
        horizonGlow.addColorStop(0.72, `rgba(245, 158, 11, ${(pollution * 0.14).toFixed(3)})`);
        horizonGlow.addColorStop(1, `rgba(251, 146, 60, ${(pollution * 0.42).toFixed(3)})`);
        ctx.fillStyle = horizonGlow;
        ctx.fillRect(cx - domeR, cy - domeR, domeR * 2, domeR * 2);
      }

      ctx.restore();

      // Dome Bezel Ring
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, domeR, 0, Math.PI * 2);
      ctx.stroke();

      // Cardinal Compass Markers outside rim
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', cx, cy - domeR - 13);
      ctx.fillText('S', cx, cy + domeR + 13);
      ctx.fillText('W', cx - domeR - 14, cy);
      ctx.fillText('E', cx + domeR + 14, cy);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const findHitConstellation = (
    clientX: number,
    clientY: number,
  ): { constellationId: string; starName: string | null } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { cx, cy, domeR } = geometryRef.current;

    // First check individual stars with generous hit radius
    let bestStarDist = 22;
    let starHit: { constellationId: string; starName: string } | null = null;
    for (const con of CONSTELLATIONS) {
      for (const star of con.stars) {
        const pt = getStarDomePoint(con.id, star, cx, cy, domeR);
        const dist = Math.hypot(x - pt.x, y - pt.y);
        if (dist < bestStarDist) {
          bestStarDist = dist;
          starHit = { constellationId: con.id, starName: star.name };
        }
      }
    }
    if (starHit) return starHit;

    // Otherwise check constellation sector region
    for (const con of CONSTELLATIONS) {
      const sector = DOME_SECTORS[con.id];
      if (!sector) continue;
      const sx = cx + sector.cx * domeR;
      const sy = cy + sector.cy * domeR;
      const rx = sector.boxW * domeR * 0.62;
      const ry = sector.boxH * domeR * 0.62;
      if (Math.abs(x - sx) <= rx && Math.abs(y - sy) <= ry) {
        return { constellationId: con.id, starName: null };
      }
    }

    return null;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitConstellation(e.clientX, e.clientY);
    if (!hit) return;
    setSelectedId(hit.constellationId);
    setSelectedStarName(hit.starName);
    onDiscover('constellation-sky');
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitConstellation(e.clientX, e.clientY);
    setHoveredId(hit ? hit.constellationId : null);
  };

  const handleSelectConstellationPill = (id: string) => {
    setSelectedId(id);
    setSelectedStarName(null);
    onDiscover('constellation-sky');
  };

  return (
    <section className="space-y-5" aria-label="Night Sky Constellation Dome">
      {/* Top Controls: Quick Selector + Toggles + Bortle Light Pollution Slider */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#34d399]">
              3 · Backyard Planetarium &amp; Light Pollution Lab
            </p>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-white">
              Interactive Night Sky Dome
            </h2>
            <p className="mt-0.5 text-xs text-slate-300/90">
              Click any star or constellation on the dome, then slide the Bortle scale to see how city light hides the Milky Way.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLines((v) => !v)}
              aria-pressed={showLines}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                showLines
                  ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-white'
                  : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:text-white'
              }`}
            >
              {showLines ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Constellation Lines
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              aria-pressed={showLabels}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                showLabels
                  ? 'border-[#f5c469]/60 bg-[#f5c469]/15 text-white'
                  : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:text-white'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              Labels
            </button>
          </div>
        </div>

        {/* Bortle Scale Slider */}
        <div className="mt-4 rounded-xl border border-slate-800/80 bg-slate-950/55 p-3.5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#f5c469]/15 font-mono text-xs font-bold text-[#f5c469]">
                {bortle}
              </span>
              <span className="text-sm font-semibold text-white">{bortleInfo.title}</span>
            </div>
            <span className="font-mono text-xs text-[#38bdf8]">
              Limiting Magnitude: {bortleInfo.magLimit}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <span className="shrink-0 font-mono text-[10px] text-[#34d399]">1 · Dark Sky</span>
            <input
              type="range"
              min={1}
              max={9}
              step={1}
              value={bortle}
              onChange={(e) => setBortle(Number(e.target.value))}
              aria-label="Bortle light pollution scale 1 to 9"
              className="h-1.5 w-full cursor-pointer accent-[#f5c469]"
            />
            <span className="shrink-0 font-mono text-[10px] text-[#fb7185]">9 · Inner City</span>
          </div>

          <p className="mt-2 text-xs text-slate-300">{bortleInfo.summary}</p>
        </div>
      </div>

      {/* Main Split: Circular Sky Dome Canvas + Selected Constellation Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Circular Celestial Dome */}
        <div className="glass-card flex flex-col items-center justify-center rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="aspect-square w-full max-w-[500px]">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              onMouseMove={handleCanvasMove}
              onMouseLeave={() => setHoveredId(null)}
              className={`h-full w-full ${hoveredId ? 'cursor-pointer' : 'cursor-crosshair'}`}
              aria-label="Interactive circular night sky dome showing 6 constellations and Milky Way"
            />
          </div>

          {/* Constellation Quick-Pick Bar */}
          <div className="mt-3 flex w-full flex-wrap justify-center gap-1.5 border-t border-slate-800/80 pt-3">
            {CONSTELLATIONS.map((con) => {
              const active = con.id === activeConstellation.id;
              return (
                <button
                  key={con.id}
                  type="button"
                  onClick={() => handleSelectConstellationPill(con.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                    active
                      ? 'border-[#34d399]/60 bg-[#34d399]/15 font-semibold text-white'
                      : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {con.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Constellation Field Guide Card */}
        <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div className="border-b border-slate-800/80 pb-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#34d399]">
                  {activeConstellation.latinMeaning}
                </span>
                {selectedStarName && (
                  <span className="glass-pill rounded-full px-2.5 py-0.5 font-mono text-[11px] text-[#f5c469]">
                    Selected Star: {selectedStarName}
                  </span>
                )}
              </div>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {activeConstellation.name}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-300">
                <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1">
                  <Sparkles className="h-3 w-3 text-[#f5c469]" />
                  {activeConstellation.season}
                </span>
                <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1">
                  <MapPin className="h-3 w-3 text-[#38bdf8]" />
                  {activeConstellation.hemisphere}
                </span>
              </div>
            </div>

            {/* Brightest Star */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Brightest Star(s)
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#f5c469]">
                {activeConstellation.brightestStar}
              </p>
            </div>

            {/* Mythology / Story */}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Sky Story &amp; Structure
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-200">
                {activeConstellation.story}
              </p>
            </div>

            {/* Naked-Eye Finding Tip */}
            <div className="rounded-xl border border-[#34d399]/25 bg-[#34d399]/8 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#34d399]">
                Naked-Eye Finding Tip
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {activeConstellation.nakedEyeTip}
              </p>
            </div>

            {/* Looking Back in Time */}
            <div className="rounded-xl border border-[#38bdf8]/25 bg-[#38bdf8]/8 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#38bdf8]">
                  <Clock className="h-3.5 w-3.5" />
                  Looking Back in Time
                </p>
                <span className="font-mono text-[10px] text-slate-300">
                  {timeFact.distanceLabel}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                {timeFact.timeTravelStory}
              </p>
            </div>
          </div>

          {/* Notable Stars inside selected constellation */}
          <div className="border-t border-slate-800/80 pt-3">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Pattern Stars ({activeConstellation.stars.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeConstellation.stars.map((st) => {
                const isHighlighted = selectedStarName === st.name;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelectedStarName(st.name);
                      onDiscover('constellation-sky');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition ${
                      isHighlighted
                        ? 'border-[#f5c469]/60 bg-[#f5c469]/15 text-white'
                        : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: st.colorHex ?? '#e0f2fe' }}
                    />
                    <span>{st.name}</span>
                    <span className="font-mono text-[9px] text-slate-400">
                      {st.magnitude.toFixed(1)}m
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
