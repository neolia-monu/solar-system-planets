import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  Info,
  Moon,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
  Waves,
} from 'lucide-react';
import {
  EARTH_MOON_PHASES,
  EARTH_MOON_SUMMARY,
  ECLIPSE_FACTS,
} from '../../data/moons';
import type { MoonPhaseInfo } from '../../types/cosmos';

export type EclipseMode = 'none' | 'solar' | 'lunar';

interface MoonPhaseEclipseLabProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
  focusId?: string | null;
}

const SYNODIC_DAYS = EARTH_MOON_SUMMARY.synodicMonthDays; // 29.53

function normalizeDeg(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

function getNearestPhaseInfo(phaseDeg: number): MoonPhaseInfo {
  const norm = normalizeDeg(phaseDeg);
  const idx = Math.round(norm / 45) % 8;
  return EARTH_MOON_PHASES[idx];
}

function getIlluminationPercent(phaseDeg: number): number {
  const rad = (normalizeDeg(phaseDeg) * Math.PI) / 180;
  return Math.round(((1 - Math.cos(rad)) / 2) * 100);
}

function getDayInCycle(phaseDeg: number): number {
  return (normalizeDeg(phaseDeg) / 360) * SYNODIC_DAYS;
}

function getTideStatus(phaseDeg: number): {
  label: string;
  detail: string;
  strength: number;
  tone: 'spring' | 'neap' | 'mid';
} {
  const rad = (normalizeDeg(phaseDeg) * Math.PI) / 180;
  // Alignment factor: 1 at 0/180 (Spring), 0 at 90/270 (Neap)
  const alignment = (Math.cos(2 * rad) + 1) / 2;
  if (alignment >= 0.72) {
    return {
      label: 'Spring Tide',
      detail: 'Sun & Moon pull in line — extra-high & extra-low ocean tides.',
      strength: alignment,
      tone: 'spring',
    };
  }
  if (alignment <= 0.28) {
    return {
      label: 'Neap Tide',
      detail: 'Sun & Moon pull at 90° — gentler, balanced tidal range.',
      strength: alignment,
      tone: 'neap',
    };
  }
  return {
    label: 'Transitional Tide',
    detail: 'Solar and lunar tidal bulges partially offset each other.',
    strength: alignment,
    tone: 'mid',
  };
}

/**
 * Generates a deterministic procedural lunar albedo & elevation buffer (size x size)
 * for crisp real-time 3D spherical phase lighting without external image assets.
 */
function buildMoonAlbedoBuffer(size: number): {
  albedo: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  inside: Uint8Array;
} {
  const len = size * size;
  const albedo = new Float32Array(len);
  const nx = new Float32Array(len);
  const ny = new Float32Array(len);
  const nz = new Float32Array(len);
  const inside = new Uint8Array(len);

  // Dark basaltic maria patches (normalized sphere-plane coords)
  const maria: Array<[number, number, number, number, number]> = [
    [-0.36, -0.14, 0.28, 0.36, 0.26], // Oceanus Procellarum
    [-0.14, -0.34, 0.22, 0.19, 0.24], // Mare Imbrium
    [0.18, -0.26, 0.17, 0.15, 0.23], // Mare Serenitatis
    [0.32, -0.05, 0.18, 0.16, 0.25], // Mare Tranquillitatis
    [0.44, -0.24, 0.1, 0.1, 0.22], // Mare Crisium
    [0.24, 0.16, 0.16, 0.14, 0.2], // Mare Fecunditatis
    [-0.16, 0.22, 0.16, 0.13, 0.18], // Mare Nubium
    [0.02, -0.08, 0.12, 0.1, 0.16], // Sinus Medii
  ];

  // Bright & shadowed craters [x, y, radius, depthSign]
  const craters: Array<[number, number, number, number]> = [
    [-0.1, 0.56, 0.085, 1], // Tycho (bright ray crater)
    [-0.25, -0.08, 0.075, 1], // Copernicus
    [-0.45, -0.05, 0.05, 1], // Kepler
    [-0.52, -0.3, 0.045, 1], // Aristarchus
    [0.14, -0.52, 0.06, -1], // Plato-like
    [0.36, 0.42, 0.07, -1],
    [-0.34, 0.36, 0.06, -1],
    [0.04, 0.28, 0.05, -1],
    [0.52, 0.12, 0.045, -1],
    [-0.08, -0.48, 0.04, -1],
  ];

  const half = size / 2;
  const rMax = size * 0.47;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const idx = py * size + px;
      const dx = (px + 0.5 - half) / rMax;
      const dy = (py + 0.5 - half) / rMax;
      const r2 = dx * dx + dy * dy;

      if (r2 > 1) {
        inside[idx] = 0;
        continue;
      }

      inside[idx] = 1;
      const z = Math.sqrt(Math.max(0, 1 - r2));
      nx[idx] = dx;
      ny[idx] = dy;
      nz[idx] = z;

      // Subtle highland regolith noise
      const n1 =
        Math.sin(dx * 11.3 + dy * 7.1) * 0.03 +
        Math.cos(dx * 23.7 - dy * 17.9) * 0.02 +
        Math.sin((dx + dy) * 37.0) * 0.012;
      let val = 0.78 + n1;

      // Maria darkening
      for (const [mx, my, rx, ry, darken] of maria) {
        const u = (dx - mx) / rx;
        const v = (dy - my) / ry;
        const dist = u * u + v * v + Math.sin(dx * 13 + dy * 9) * 0.18;
        if (dist < 1) {
          const weight = (1 - dist) * (1 - dist);
          val -= darken * weight;
        }
      }

      // Tycho ejecta rays
      const tdx = dx - -0.1;
      const tdy = dy - 0.56;
      const tDist = Math.sqrt(tdx * tdx + tdy * tdy);
      if (tDist > 0.07 && tDist < 0.55) {
        const angle = Math.atan2(tdy, tdx);
        const ray = Math.pow(Math.max(0, Math.sin(angle * 7 + 0.4)), 6);
        val += ray * (1 - tDist / 0.55) * 0.14;
      }

      // Craters (bright rim + slightly darker floor)
      for (const [cx, cy, cr, bright] of craters) {
        const cdx = dx - cx;
        const cdy = dy - cy;
        const cd = Math.sqrt(cdx * cdx + cdy * cdy);
        if (cd < cr * 1.45) {
          if (cd < cr * 0.72) {
            val -= 0.09;
          } else if (cd < cr * 1.08) {
            val += bright > 0 ? 0.16 : 0.08;
          }
        }
      }

      albedo[idx] = Math.min(0.98, Math.max(0.24, val));
    }
  }

  return { albedo, nx, ny, nz, inside };
}

export function MoonPhaseEclipseLab({
  onDiscover,
  calmMotion,
  focusId,
}: MoonPhaseEclipseLabProps) {
  const [phaseDeg, setPhaseDeg] = useState<number>(45);
  const [isPlaying, setIsPlaying] = useState<boolean>(!calmMotion);
  const [eclipseMode, setEclipseMode] = useState<EclipseMode>('none');

  const orbitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Refs synced for 60fps rAF loop without re-binding loops constantly
  const phaseRef = useRef<number>(phaseDeg);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const eclipseRef = useRef<EclipseMode>(eclipseMode);
  const calmRef = useRef<boolean>(calmMotion);
  const isDraggingRef = useRef<boolean>(false);

  phaseRef.current = phaseDeg;
  isPlayingRef.current = isPlaying;
  eclipseRef.current = eclipseMode;
  calmRef.current = calmMotion;

  // Offscreen Moon buffer (200x200) for fast per-pixel spherical phase shading
  const moonBuffer = useMemo(() => buildMoonAlbedoBuffer(200), []);
  const moonOffscreenRef = useRef<{
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    img: ImageData;
  } | null>(null);

  // Respect focusId teleportation from Cosmic Passport
  useEffect(() => {
    if (focusId === 'solar-eclipse') {
      setPhaseDeg(0);
      setEclipseMode('solar');
      setIsPlaying(false);
    } else if (focusId === 'lunar-eclipse') {
      setPhaseDeg(180);
      setEclipseMode('lunar');
      setIsPlaying(false);
    } else if (focusId === 'phases') {
      setEclipseMode('none');
      setPhaseDeg(52);
    }
  }, [focusId]);

  useEffect(() => {
    if (calmMotion) {
      setIsPlaying(false);
    }
  }, [calmMotion]);

  const markPhaseExplored = useCallback(() => {
    onDiscover('moon-phases');
  }, [onDiscover]);

  const applyPreset = (preset: 'new' | 'first-quarter' | 'full' | 'solar' | 'lunar') => {
    setIsPlaying(false);
    if (preset === 'new') {
      setPhaseDeg(0);
      setEclipseMode('none');
      onDiscover('moon-phases');
    } else if (preset === 'first-quarter') {
      setPhaseDeg(90);
      setEclipseMode('none');
      onDiscover('moon-phases');
    } else if (preset === 'full') {
      setPhaseDeg(180);
      setEclipseMode('none');
      onDiscover('moon-phases');
    } else if (preset === 'solar') {
      setPhaseDeg(0);
      setEclipseMode('solar');
      onDiscover('solar-eclipse');
    } else if (preset === 'lunar') {
      setPhaseDeg(180);
      setEclipseMode('lunar');
      onDiscover('lunar-eclipse');
    }
  };

  // Dragging Moon around orbit on the Left Canvas
  const updatePhaseFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = orbitCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const cx = rect.width * 0.54;
      const cy = rect.height * 0.5;
      const dx = clientX - rect.left - cx;
      const dy = clientY - rect.top - cy;
      // Top-down North Pole view: screenAngle = PI - phaseRad
      const screenAngle = Math.atan2(dy, dx);
      const nextPhase = normalizeDeg(((Math.PI - screenAngle) * 180) / Math.PI);
      setPhaseDeg(Math.round(nextPhase));
      setEclipseMode('none');
      setIsPlaying(false);
    },
    [],
  );

  const handleOrbitPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updatePhaseFromPointer(e.clientX, e.clientY);
    markPhaseExplored();
  };

  const handleOrbitPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    updatePhaseFromPointer(e.clientX, e.clientY);
  };

  const handleOrbitPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
  };

  // Main 60fps synchronized animation loop driving BOTH DPR canvases
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    if (!moonOffscreenRef.current && typeof document !== 'undefined') {
      const offCanvas = document.createElement('canvas');
      offCanvas.width = 200;
      offCanvas.height = 200;
      const offCtx = offCanvas.getContext('2d');
      if (offCtx) {
        moonOffscreenRef.current = {
          canvas: offCanvas,
          ctx: offCtx,
          img: offCtx.createImageData(200, 200),
        };
      }
    }

    const syncCanvasSize = (canvas: HTMLCanvasElement) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return { width: rect.width, height: rect.height, dpr };
    };

    const drawOrbitCanvas = (nowSec: number, curPhaseDeg: number, curEclipse: EclipseMode) => {
      const canvas = orbitCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width: w, height: h, dpr } = syncCanvasSize(canvas);
      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep observatory backdrop
      const bg = ctx.createRadialGradient(w * 0.12, h * 0.5, 10, w * 0.54, h * 0.5, w * 0.9);
      bg.addColorStop(0, '#13182e');
      bg.addColorStop(0.55, '#070c1c');
      bg.addColorStop(1, '#040714');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle background stars
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 197 + 43) % 100) * 0.01 * w;
        const sy = ((i * 263 + 17) % 100) * 0.01 * h;
        const alpha = 0.18 + ((i % 5) * 0.08);
        ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 3 === 0 ? 1.2 : 0.75), 0, Math.PI * 2);
        ctx.fill();
      }

      // Sun glow & streaming rays from the LEFT
      const sunGlow = ctx.createLinearGradient(0, 0, w * 0.42, 0);
      sunGlow.addColorStop(0, 'rgba(245, 196, 105, 0.30)');
      sunGlow.addColorStop(0.5, 'rgba(245, 196, 105, 0.06)');
      sunGlow.addColorStop(1, 'rgba(245, 196, 105, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w * 0.45, h);

      // Left edge solar rim
      ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.fillRect(0, 0, 4, h);

      // Sunlight rays
      const rayCount = 7;
      for (let i = 0; i < rayCount; i++) {
        const ry = ((i + 0.7) / (rayCount + 0.4)) * h;
        const rayGrad = ctx.createLinearGradient(0, ry, w * 0.92, ry);
        rayGrad.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
        rayGrad.addColorStop(0.45, 'rgba(245, 196, 105, 0.10)');
        rayGrad.addColorStop(1, 'rgba(245, 196, 105, 0)');
        ctx.strokeStyle = rayGrad;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(4, ry);
        ctx.lineTo(w * 0.92, ry);
        ctx.stroke();

        // Subtle drifting photon pulse along rays
        if (!calmRef.current) {
          const px = ((nowSec * 90 + i * 73) % (w * 0.85)) + 8;
          ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
          ctx.beginPath();
          ctx.arc(px, ry, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = 'rgba(245, 196, 105, 0.88)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('SUNLIGHT →', 12, 20);

      const cx = w * 0.54;
      const cy = h * 0.5;
      const orbitR = Math.min(w * 0.34, h * 0.37);
      const earthR = Math.max(16, Math.min(22, orbitR * 0.19));
      const moonR = Math.max(7.5, earthR * 0.42);

      const phaseRad = (curPhaseDeg * Math.PI) / 180;
      const moonOrbitAngle = Math.PI - phaseRad; // 0 deg -> Left (-x), counter-clockwise
      const moonX = cx + orbitR * Math.cos(moonOrbitAngle);
      const moonY = cy + orbitR * Math.sin(moonOrbitAngle);

      // Orbit ring
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Shadow cones (Earth's shadow always softly present; crisp Umbra/Penumbra during Lunar Eclipse)
      const isLunarAligned =
        curEclipse === 'lunar' || Math.abs(normalizeDeg(curPhaseDeg) - 180) < 7;
      const isSolarAligned =
        curEclipse === 'solar' ||
        normalizeDeg(curPhaseDeg) < 7 ||
        normalizeDeg(curPhaseDeg) > 353;

      // Earth Penumbra + Umbra behind Earth (+x)
      const shadowLen = w - cx + 20;
      // Penumbra
      ctx.fillStyle = isLunarAligned
        ? 'rgba(148, 163, 184, 0.16)'
        : 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - earthR);
      ctx.lineTo(cx + shadowLen, cy - earthR * 2.1);
      ctx.lineTo(cx + shadowLen, cy + earthR * 2.1);
      ctx.lineTo(cx, cy + earthR);
      ctx.closePath();
      ctx.fill();

      // Earth Umbra (converging cone)
      const umbraReach = orbitR * 1.48;
      const umbraTipX = cx + umbraReach;
      const umbraGrad = ctx.createLinearGradient(cx, cy, umbraTipX, cy);
      if (isLunarAligned) {
        umbraGrad.addColorStop(0, 'rgba(127, 29, 29, 0.65)');
        umbraGrad.addColorStop(0.7, 'rgba(185, 28, 28, 0.42)');
        umbraGrad.addColorStop(1, 'rgba(239, 68, 68, 0.18)');
      } else {
        umbraGrad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
        umbraGrad.addColorStop(1, 'rgba(2, 6, 23, 0.15)');
      }
      ctx.fillStyle = umbraGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy - earthR * 0.96);
      ctx.lineTo(umbraTipX, cy - earthR * 0.28);
      ctx.lineTo(umbraTipX, cy + earthR * 0.28);
      ctx.lineTo(cx, cy + earthR * 0.96);
      ctx.closePath();
      ctx.fill();

      if (isLunarAligned) {
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy - earthR * 0.96);
        ctx.lineTo(umbraTipX, cy - earthR * 0.28);
        ctx.moveTo(cx, cy + earthR * 0.96);
        ctx.lineTo(umbraTipX, cy + earthR * 0.28);
        ctx.stroke();

        ctx.fillStyle = 'rgba(251, 113, 133, 0.95)';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText('UMBRA', cx + orbitR * 0.38, cy - 4);
        ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
        ctx.fillText('PENUMBRA', cx + orbitR * 0.26, cy - earthR * 1.45);
      }

      // Moon's Shadow Cone onto Earth during Solar Eclipse alignment
      if (isSolarAligned && moonX < cx) {
        // Penumbra from Moon to Earth
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.beginPath();
        ctx.moveTo(moonX, moonY - moonR);
        ctx.lineTo(cx + earthR * 0.4, cy - moonR * 2.4);
        ctx.lineTo(cx + earthR * 0.4, cy + moonR * 2.4);
        ctx.lineTo(moonX, moonY + moonR);
        ctx.closePath();
        ctx.fill();

        // Crisp Moon Umbra converging to a totality point on Earth's day limb
        ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
        ctx.beginPath();
        ctx.moveTo(moonX, moonY - moonR * 0.95);
        ctx.lineTo(cx - earthR * 0.92, cy + (moonY - cy) * 0.15);
        ctx.lineTo(moonX, moonY + moonR * 0.95);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(245, 196, 105, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(moonX, moonY - moonR * 0.95);
        ctx.lineTo(cx - earthR * 0.92, cy + (moonY - cy) * 0.15);
        ctx.lineTo(moonX, moonY + moonR * 0.95);
        ctx.stroke();

        // Totality spot on Earth
        ctx.fillStyle = '#f5c469';
        ctx.beginPath();
        ctx.arc(cx - earthR * 0.92, cy + (moonY - cy) * 0.15, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f5c469';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText('UMBRA PATH', moonX + 10, moonY - moonR - 10);
      }

      // Dynamic Ocean Tidal Bulges around Earth (Quadrupole Moon + Sun sum)
      const steps = 72;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const lunarTide = 1.0 * Math.cos(2 * (theta - moonOrbitAngle));
        const solarTide = 0.46 * Math.cos(2 * theta);
        const tidalAmp = earthR * 0.24 * (lunarTide + solarTide);
        const r = earthR + 4.5 + tidalAmp;
        const tx = cx + r * Math.cos(theta);
        const ty = cy + r * Math.sin(theta);
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.closePath();
      const tideGrad = ctx.createRadialGradient(cx, cy, earthR * 0.8, cx, cy, earthR * 1.85);
      tideGrad.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
      tideGrad.addColorStop(1, 'rgba(56, 189, 248, 0.14)');
      ctx.fillStyle = tideGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();

      // Earth-to-Moon sightline
      ctx.strokeStyle = 'rgba(245, 196, 105, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(moonX, moonY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Earth Body (Left side lit, Right side night)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, earthR, 0, Math.PI * 2);
      ctx.clip();

      // Lit ocean base
      const earthGrad = ctx.createLinearGradient(cx - earthR, cy, cx + earthR, cy);
      earthGrad.addColorStop(0, '#38bdf8');
      earthGrad.addColorStop(0.45, '#1d4ed8');
      earthGrad.addColorStop(0.56, '#0f172a');
      earthGrad.addColorStop(1, '#020617');
      ctx.fillStyle = earthGrad;
      ctx.fillRect(cx - earthR, cy - earthR, earthR * 2, earthR * 2);

      // Stylized polar/continental patches
      ctx.fillStyle = 'rgba(52, 211, 153, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx - earthR * 0.3, cy - earthR * 0.2, earthR * 0.34, earthR * 0.25, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + earthR * 0.1, cy + earthR * 0.3, earthR * 0.28, earthR * 0.2, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Atmosphere rim
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, earthR - 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Earth label
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Earth', cx, cy + earthR + 18);

      // Interactive Moon Halo
      const pulse = calmRef.current ? 0 : Math.sin(nowSec * 3) * 1.5;
      ctx.strokeStyle = 'rgba(245, 196, 105, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR + 5 + pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Moon Body on Orbit (always left half sunlit unless in Lunar Eclipse umbra!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.clip();

      if (isLunarAligned && moonX > cx) {
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);
        const copper = ctx.createRadialGradient(
          moonX - moonR * 0.25,
          moonY,
          1,
          moonX,
          moonY,
          moonR,
        );
        copper.addColorStop(0, '#f97316');
        copper.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = copper;
        ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);
      } else {
        const mGrad = ctx.createLinearGradient(
          moonX - moonR,
          moonY,
          moonX + moonR,
          moonY,
        );
        mGrad.addColorStop(0, '#f8fafc');
        mGrad.addColorStop(0.47, '#cbd5e1');
        mGrad.addColorStop(0.53, '#1e293b');
        mGrad.addColorStop(1, '#090d1a');
        ctx.fillStyle = mGrad;
        ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);
      }
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.restore();
    };

    const drawEarthViewCanvas = (
      nowSec: number,
      curPhaseDeg: number,
      curEclipse: EclipseMode,
    ) => {
      const canvas = viewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width: w, height: h, dpr } = syncCanvasSize(canvas);
      ctx.save();
      ctx.scale(dpr, dpr);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const moonR = Math.min(w, h) * 0.34;

      const normDeg = normalizeDeg(curPhaseDeg);
      const isSolarEclipse =
        curEclipse === 'solar' && (normDeg < 5 || normDeg > 355);
      const isLunarEclipse =
        curEclipse === 'lunar' && Math.abs(normDeg - 180) < 5;

      // Sky background
      if (isSolarEclipse) {
        const sky = ctx.createRadialGradient(cx, cy, moonR * 0.85, cx, cy, w * 0.72);
        sky.addColorStop(0, '#1e293b');
        sky.addColorStop(0.38, '#090f24');
        sky.addColorStop(1, '#03050f');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
      } else {
        const sky = ctx.createRadialGradient(cx, cy, moonR * 0.5, cx, cy, w * 0.75);
        sky.addColorStop(0, isLunarEclipse ? '#1e0b12' : '#0d152b');
        sky.addColorStop(1, '#040714');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
      }

      // Faint stars visible in sky (also visible during Solar Eclipse totality!)
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 151 + 29) % 100) * 0.01 * w;
        const sy = ((i * 239 + 61) % 100) * 0.01 * h;
        const dist = Math.hypot(sx - cx, sy - cy);
        if (dist < moonR * 1.15) continue;
        const twinkle = calmRef.current ? 1 : 0.75 + 0.25 * Math.sin(nowSec * 2 + i);
        ctx.fillStyle = `rgba(241, 245, 249, ${(0.22 + (i % 4) * 0.1) * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 5 === 0 ? 1.3 : 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isSolarEclipse) {
        // Animated pearly solar corona streamers
        const streamerCount = 22;
        for (let i = 0; i < streamerCount; i++) {
          const baseAngle = (i / streamerCount) * Math.PI * 2;
          const sway = calmRef.current
            ? 0
            : Math.sin(nowSec * 0.8 + i * 1.7) * 0.04;
          const len =
            moonR *
            (1.45 +
              0.42 * Math.sin(i * 3.1) +
              (calmRef.current ? 0 : 0.08 * Math.cos(nowSec * 1.5 + i)));
          const angle = baseAngle + sway;

          const grad = ctx.createRadialGradient(cx, cy, moonR * 0.96, cx, cy, len);
          grad.addColorStop(0, 'rgba(255, 251, 235, 0.55)');
          grad.addColorStop(0.35, 'rgba(226, 232, 240, 0.22)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, len, angle - 0.16, angle + 0.16);
          ctx.closePath();
          ctx.fill();
        }

        // Inner pearly corona halo
        const corona = ctx.createRadialGradient(
          cx,
          cy,
          moonR * 0.94,
          cx,
          cy,
          moonR * 1.65,
        );
        corona.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        corona.addColorStop(0.12, 'rgba(254, 240, 138, 0.55)');
        corona.addColorStop(0.45, 'rgba(226, 232, 240, 0.18)');
        corona.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, cy, moonR * 1.65, 0, Math.PI * 2);
        ctx.fill();

        // Chromosphere faint rose-pink rim
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, moonR + 1, 0, Math.PI * 2);
        ctx.stroke();

        // Pitch-black New Moon silhouette blocking the Sun
        ctx.fillStyle = '#03050d';
        ctx.beginPath();
        ctx.arc(cx, cy, moonR, 0, Math.PI * 2);
        ctx.fill();

        // Diamond-ring sparkle at ~38° upper-right limb
        const dAngle = -0.62;
        const dx = cx + moonR * Math.cos(dAngle);
        const dy = cy + moonR * Math.sin(dAngle);
        const dScale = calmRef.current
          ? 1
          : 0.78 + 0.32 * Math.sin(nowSec * 3.2);

        const flare = ctx.createRadialGradient(dx, dy, 0, dx, dy, moonR * 0.36 * dScale);
        flare.addColorStop(0, 'rgba(255, 255, 255, 1)');
        flare.addColorStop(0.25, 'rgba(253, 224, 71, 0.85)');
        flare.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(dx, dy, moonR * 0.36 * dScale, 0, Math.PI * 2);
        ctx.fill();

        // Cross starburst spikes for the diamond ring
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1.5;
        const spike = moonR * 0.28 * dScale;
        ctx.beginPath();
        ctx.moveTo(dx - spike, dy);
        ctx.lineTo(dx + spike, dy);
        ctx.moveTo(dx, dy - spike);
        ctx.lineTo(dx, dy + spike);
        ctx.stroke();
      } else {
        // Render photorealistic spherical Moon phase via offscreen buffer
        const off = moonOffscreenRef.current;
        if (off) {
          const size = 200;
          const { albedo, nx, ny, nz, inside } = moonBuffer;
          const data = off.img.data;

          const rad = (normDeg * Math.PI) / 180;
          const sx = Math.sin(rad);
          const sz = -Math.cos(rad);
          const oppSurge = 1 + 0.14 * Math.max(0, sz);

          for (let i = 0; i < size * size; i++) {
            const p = i * 4;
            if (!inside[i]) {
              data[p + 3] = 0;
              continue;
            }
            const dot = nx[i] * sx + nz[i] * sz;
            // Lommel-Seeliger-like soft lunar limb + terminator rolloff
            const lit = dot > 0 ? Math.pow(dot, 0.62) * oppSurge : 0;
            const earthshine = 0.065;
            const a = albedo[i];

            if (isLunarEclipse) {
              // Earth's refracted copper-red/amber sunrise-sunset glow across the Moon
              const gradFactor = 0.65 + 0.35 * (0.5 - 0.5 * ny[i] + 0.2 * nx[i]);
              const rCol = Math.min(255, Math.round(a * (195 * gradFactor + 25)));
              const gCol = Math.min(255, Math.round(a * (68 * gradFactor + 10)));
              const bCol = Math.min(255, Math.round(a * (38 * gradFactor + 8)));
              data[p] = rCol;
              data[p + 1] = gCol;
              data[p + 2] = bCol;
              data[p + 3] = 255;
            } else {
              const lum = Math.min(1, lit + earthshine * (1 - lit));
              // Slight warm tint on bright regolith, cool slate on earthshine
              const rCol = Math.round(a * (244 * lum + 12 * (1 - lum)));
              const gCol = Math.round(a * (242 * lum + 20 * (1 - lum)));
              const bCol = Math.round(a * (235 * lum + 38 * (1 - lum)));
              data[p] = Math.min(255, rCol);
              data[p + 1] = Math.min(255, gCol);
              data[p + 2] = Math.min(255, bCol);
              data[p + 3] = 255;
            }
          }

          off.ctx.putImageData(off.img, 0, 0);

          // Soft ambient halo around Moon
          const illumFrac = (1 - Math.cos(rad)) / 2;
          const haloAlpha = isLunarEclipse ? 0.28 : 0.06 + illumFrac * 0.18;
          const haloColor = isLunarEclipse
            ? `rgba(239, 68, 68, ${haloAlpha})`
            : `rgba(226, 232, 240, ${haloAlpha})`;
          const halo = ctx.createRadialGradient(
            cx,
            cy,
            moonR * 0.85,
            cx,
            cy,
            moonR * 1.45,
          );
          halo.addColorStop(0, haloColor);
          halo.addColorStop(1, 'rgba(4, 7, 20, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, moonR * 1.45, 0, Math.PI * 2);
          ctx.fill();

          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(
            off.canvas,
            cx - moonR,
            cy - moonR,
            moonR * 2,
            moonR * 2,
          );
        }
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current && !isDraggingRef.current) {
        const next = normalizeDeg(phaseRef.current + dt * 24);
        phaseRef.current = next;
        setPhaseDeg(next);
        if (eclipseRef.current !== 'none') {
          eclipseRef.current = 'none';
          setEclipseMode('none');
        }
      }

      const nowSec = now / 1000;
      drawOrbitCanvas(nowSec, phaseRef.current, eclipseRef.current);
      drawEarthViewCanvas(nowSec, phaseRef.current, eclipseRef.current);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [moonBuffer]);

  const nearestPhase = getNearestPhaseInfo(phaseDeg);
  const illumination = getIlluminationPercent(phaseDeg);
  const dayInCycle = getDayInCycle(phaseDeg);
  const tide = getTideStatus(phaseDeg);

  const normDeg = normalizeDeg(phaseDeg);
  const isSolarPresetActive =
    eclipseMode === 'solar' && (normDeg < 5 || normDeg > 355);
  const isLunarPresetActive =
    eclipseMode === 'lunar' && Math.abs(normDeg - 180) < 5;

  const activeEclipseFact = isSolarPresetActive
    ? ECLIPSE_FACTS.find((f) => f.id === 'solar-eclipse')
    : isLunarPresetActive
      ? ECLIPSE_FACTS.find((f) => f.id === 'lunar-eclipse')
      : null;

  return (
    <section className="glass-card rounded-3xl p-5 sm:p-6">
      {/* Header & One-Click Presets */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/70 pb-5 lg:flex-row lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-[#f5c469]">
            <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interactive Lunar &amp; Shadow Laboratory</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
            Moon Phases, Ocean Tides &amp; Eclipses
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Drag the Moon around its orbit or scrub the 29.53-day cycle to watch sunlight, ocean tides, and cosmic shadows align.
          </p>
        </div>

        {/* One-Click Presets */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset('new')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              eclipseMode === 'none' && (normDeg < 15 || normDeg > 345)
                ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            New Moon
          </button>
          <button
            type="button"
            onClick={() => applyPreset('first-quarter')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              eclipseMode === 'none' && Math.abs(normDeg - 90) < 15
                ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            First Quarter
          </button>
          <button
            type="button"
            onClick={() => applyPreset('full')}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              eclipseMode === 'none' && Math.abs(normDeg - 180) < 15
                ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#38bdf8]'
                : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            Full Moon
          </button>
          <button
            type="button"
            onClick={() => applyPreset('solar')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              isSolarPresetActive
                ? 'border-[#f5c469]/70 bg-[#f5c469]/20 text-[#f5c469] shadow-lg shadow-[#f5c469]/10'
                : 'border-[#f5c469]/35 bg-[#f5c469]/10 text-[#f5c469] hover:border-[#f5c469]/60'
            }`}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Total Solar Eclipse</span>
          </button>
          <button
            type="button"
            onClick={() => applyPreset('lunar')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              isLunarPresetActive
                ? 'border-[#fb7185]/70 bg-[#fb7185]/20 text-[#fb7185] shadow-lg shadow-[#fb7185]/10'
                : 'border-[#fb7185]/35 bg-[#fb7185]/10 text-[#fb7185] hover:border-[#fb7185]/60'
            }`}
          >
            <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Total Lunar Eclipse (Blood Moon)</span>
          </button>
        </div>
      </div>

      {/* Dual Synchronized Canvases */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Canvas: Orbital Top-Down View */}
        <div className="flex flex-col rounded-2xl border border-slate-800/80 bg-[#050918]/90 p-3.5 lg:col-span-7">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Compass className="h-4 w-4 text-[#38bdf8]" aria-hidden="true" />
              <span>Orbital Top-Down View (Click or Drag Moon)</span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                tide.tone === 'spring'
                  ? 'border-[#38bdf8]/45 bg-[#38bdf8]/15 text-[#38bdf8]'
                  : tide.tone === 'neap'
                    ? 'border-[#34d399]/40 bg-[#34d399]/10 text-[#34d399]'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300'
              }`}
            >
              <Waves className="h-3 w-3" aria-hidden="true" />
              <span>{tide.label}</span>
            </span>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-800/60">
            <canvas
              ref={orbitCanvasRef}
              onPointerDown={handleOrbitPointerDown}
              onPointerMove={handleOrbitPointerMove}
              onPointerUp={handleOrbitPointerUp}
              onPointerCancel={handleOrbitPointerUp}
              aria-label="Interactive top-down orbital view of Sun rays, Earth ocean tides, and Moon orbit"
              className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
            />
          </div>

          {/* Orbit Controls & Slider */}
          <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying((prev) => !prev);
                  markPhaseExplored();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-3 py-1.5 text-xs font-semibold text-[#38bdf8] transition hover:bg-[#38bdf8]/25"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play Orbit</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setEclipseMode('none');
                  setPhaseDeg(45);
                }}
                title="Reset phase angle"
                className="inline-flex items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/70 p-1.5 text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-1 items-center gap-3">
              <label
                htmlFor="moon-phase-angle-slider"
                className="shrink-0 font-mono text-[11px] text-slate-400"
              >
                Angle: <strong className="text-white">{Math.round(normDeg)}°</strong>
              </label>
              <input
                id="moon-phase-angle-slider"
                type="range"
                min={0}
                max={360}
                step={1}
                value={Math.round(normDeg)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setEclipseMode('none');
                  setPhaseDeg(Number(e.target.value));
                  markPhaseExplored();
                }}
                className="h-1.5 w-full cursor-pointer accent-[#38bdf8]"
              />
            </div>
          </div>

          <p className="mt-2.5 text-xs text-slate-400">
            <strong className="text-slate-200">{tide.label}:</strong> {tide.detail}
          </p>
        </div>

        {/* Right Canvas: As Seen From Earth */}
        <div className="flex flex-col rounded-2xl border border-slate-800/80 bg-[#050918]/90 p-3.5 lg:col-span-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Eye className="h-4 w-4 text-[#f5c469]" aria-hidden="true" />
              <span>As Seen From Earth</span>
            </div>
            <span className="font-mono text-[11px] text-[#f5c469]">
              Day {dayInCycle.toFixed(1)} / {SYNODIC_DAYS}
            </span>
          </div>

          <div className="relative aspect-[16/11] w-full overflow-hidden rounded-xl border border-slate-800/60">
            <canvas
              ref={viewCanvasRef}
              aria-label="Realistic view of the Moon phase or eclipse as seen from Earth"
              className="h-full w-full"
            />

            {/* Floating Telemetry Badge */}
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-slate-950/80 px-3 py-2 backdrop-blur-md">
              <div>
                <p className="font-display text-sm font-bold text-white">
                  {isSolarPresetActive
                    ? 'Total Solar Eclipse'
                    : isLunarPresetActive
                      ? 'Total Lunar Eclipse (Blood Moon)'
                      : nearestPhase.name}
                </p>
                <p className="text-[11px] text-slate-300">
                  {isSolarPresetActive
                    ? 'Solar corona & diamond-ring flash visible'
                    : isLunarPresetActive
                      ? 'Earth’s sunrises & sunsets bent into copper light'
                      : nearestPhase.skyTiming}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-mono text-sm font-bold text-[#f5c469]">
                  {isSolarPresetActive
                    ? '0% Sun'
                    : isLunarPresetActive
                      ? 'Umbra'
                      : `${illumination}%`}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  {isSolarPresetActive
                    ? 'Totality'
                    : isLunarPresetActive
                      ? 'Blood Moon'
                      : 'Illuminated'}
                </p>
              </div>
            </div>
          </div>

          {/* Phase / Eclipse Explanation Box */}
          {activeEclipseFact ? (
            <div
              className={`mt-3.5 flex-1 rounded-xl border p-3.5 ${
                activeEclipseFact.id === 'solar-eclipse'
                  ? 'border-[#f5c469]/35 bg-[#f5c469]/10'
                  : 'border-[#fb7185]/35 bg-[#fb7185]/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                  {activeEclipseFact.alignment}
                </span>
                <Sparkles
                  className={`h-4 w-4 ${
                    activeEclipseFact.id === 'solar-eclipse'
                      ? 'text-[#f5c469]'
                      : 'text-[#fb7185]'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                {activeEclipseFact.explanation}
              </p>
              <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-slate-950/60 p-2 text-[11px] text-slate-300">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f5c469]" aria-hidden="true" />
                <span>{activeEclipseFact.safetyNote}</span>
              </div>
              <p className="mt-2 text-[11px] italic text-slate-300/90">
                Wonder fact: {activeEclipseFact.wonderFact}
              </p>
            </div>
          ) : (
            <div className="mt-3.5 flex flex-1 flex-col justify-between rounded-xl border border-slate-800/80 bg-slate-950/50 p-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#38bdf8]">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>What’s Happening</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {nearestPhase.summary}
                </p>
              </div>
              <p className="mt-3 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
                {EARTH_MOON_SUMMARY.story}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
