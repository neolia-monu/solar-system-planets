import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Maximize2,
  Pause,
  Play,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { PlanetData } from '../../types/cosmos';

export type OrreryScaleMode = 'artistic' | 'logarithmic';

interface OrreryCanvasProps {
  bodies: PlanetData[];
  selectedId: string;
  onSelectBody: (id: string) => void;
  scaleMode: OrreryScaleMode;
  onToggleScaleMode: (mode: OrreryScaleMode) => void;
  calmMotion: boolean;
}

interface RenderedBodyPos {
  id: string;
  name: string;
  x: number;
  y: number;
  hitRadius: number;
  tagline: string;
  orbitalAU: number;
  meanTempC: number;
}

interface CometHoverPos {
  x: number;
  y: number;
  hitRadius: number;
}

interface StarParticle {
  x: number;
  y: number;
  size: number;
  alpha: number;
  twinklePhase: number;
}

interface BeltParticle {
  angle: number;
  radialFraction: number;
  size: number;
  alpha: number;
  speedMul: number;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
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
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const ORBIT_ECCENTRICITY: Record<string, number> = {
  mercury: 0.08,
  venus: 0.01,
  earth: 0.017,
  mars: 0.06,
  jupiter: 0.03,
  saturn: 0.04,
  uranus: 0.03,
  neptune: 0.01,
  pluto: 0.11,
};

const INITIAL_PHASE_RAD: Record<string, number> = {
  mercury: 0.6,
  venus: 2.3,
  earth: 4.1,
  mars: 5.4,
  jupiter: 1.2,
  saturn: 3.3,
  uranus: 5.0,
  neptune: 2.0,
  pluto: 0.3,
};

export function OrreryCanvas({
  bodies,
  selectedId,
  onSelectBody,
  scaleMode,
  onToggleScaleMode,
  calmMotion,
}: OrreryCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(() => !calmMotion);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1.0);
  const [showOrbits, setShowOrbits] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [hoveredInfo, setHoveredInfo] = useState<{
    title: string;
    subtitle: string;
    x: number;
    y: number;
  } | null>(null);

  // Sync play/pause gently when calmMotion toggles on
  useEffect(() => {
    if (calmMotion) {
      setIsPlaying(false);
    }
  }, [calmMotion]);

  // Animation state refs so 60fps loop never rebinds listeners unnecessarily
  const simTimeRef = useRef<number>(18);
  const shimmerTimeRef = useRef<number>(0);
  const scaleBlendRef = useRef<number>(scaleMode === 'logarithmic' ? 1 : 0);
  const hitTargetsRef = useRef<RenderedBodyPos[]>([]);
  const cometTargetRef = useRef<CometHoverPos | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 900,
    height: 480,
  });

  const propsRef = useRef({
    bodies,
    selectedId,
    scaleMode,
    isPlaying,
    speedMultiplier,
    showOrbits,
    showLabels,
    calmMotion,
  });
  propsRef.current = {
    bodies,
    selectedId,
    scaleMode,
    isPlaying,
    speedMultiplier,
    showOrbits,
    showLabels,
    calmMotion,
  };

  // Precompute deterministic starfield, asteroid belt & Kuiper belt particles
  const { bgStars, asteroidBelt, kuiperBelt } = useMemo(() => {
    const rng = seededRandom(4219);
    const stars: StarParticle[] = Array.from({ length: 110 }, () => ({
      x: rng(),
      y: rng(),
      size: 0.6 + rng() * 1.3,
      alpha: 0.18 + rng() * 0.55,
      twinklePhase: rng() * Math.PI * 2,
    }));

    const asteroids: BeltParticle[] = Array.from({ length: 170 }, () => ({
      angle: rng() * Math.PI * 2,
      radialFraction: rng(),
      size: 0.7 + rng() * 1.4,
      alpha: 0.28 + rng() * 0.45,
      speedMul: 0.8 + rng() * 0.4,
    }));

    const kuiper: BeltParticle[] = Array.from({ length: 140 }, () => ({
      angle: rng() * Math.PI * 2,
      radialFraction: rng(),
      size: 0.7 + rng() * 1.3,
      alpha: 0.16 + rng() * 0.34,
      speedMul: 0.75 + rng() * 0.5,
    }));

    return { bgStars: stars, asteroidBelt: asteroids, kuiperBelt: kuiper };
  }, []);

  // ResizeObserver for crisp DPR-aware canvas
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      sizeRef.current = { width: w, height: h };
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Main 60fps render loop
  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();

    const getOrbitRadius = (
      au: number,
      index: number,
      totalPlanets: number,
      minR: number,
      maxR: number,
      blend: number,
    ): number => {
      if (au <= 0) return 0;
      const tArt = (index + 1) / totalPlanets;
      const artR = minR + tArt * (maxR - minR);

      // Logarithmic AU mapping (0.39 AU -> ~minR, 39.48 AU -> maxR)
      const logMin = Math.log10(1 + 0.39 * 2.1);
      const logMax = Math.log10(1 + 39.5 * 2.1);
      const logVal = Math.log10(1 + au * 2.1);
      const tLog = Math.max(0, Math.min(1, (logVal - logMin) / (logMax - logMin)));
      const logR = minR + (0.06 + tLog * 0.94) * (maxR - minR);

      return artR * (1 - blend) + logR * blend;
    };

    const getBodyRenderRadius = (
      body: PlanetData,
      scaleFactor: number,
      blend: number,
    ): number => {
      const artRadius = Math.max(4, body.visual.radiusPx * 0.62 * scaleFactor);
      // Logarithmic size scaling preserves relative hierarchy (Sun > Jupiter > Earth > Pluto)
      const logKm = Math.log10(Math.max(500, body.radiusKm));
      const minLog = Math.log10(1188); // Pluto
      const maxLog = Math.log10(696340); // Sun
      const norm = (logKm - minLog) / (maxLog - minLog);
      const logRadius = (3.6 + Math.pow(norm, 1.35) * 30) * scaleFactor;
      return artRadius * (1 - blend) + logRadius * blend;
    };

    const drawFrame = (now: number) => {
      const dtSec = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const {
        bodies: currentBodies,
        selectedId: activeId,
        scaleMode: mode,
        isPlaying: playing,
        speedMultiplier: speed,
        showOrbits: orbitsVisible,
        showLabels: labelsVisible,
        calmMotion: calm,
      } = propsRef.current;

      // Smoothly interpolate scale mode blend
      const targetBlend = mode === 'logarithmic' ? 1 : 0;
      if (calm) {
        scaleBlendRef.current = targetBlend;
      } else {
        scaleBlendRef.current += (targetBlend - scaleBlendRef.current) * Math.min(1, dtSec * 8);
      }
      const blend = scaleBlendRef.current;

      // Advance orbital & shimmer clocks
      if (playing) {
        const motionDampen = calm ? 0.25 : 1.0;
        simTimeRef.current += dtSec * speed * motionDampen;
      }
      if (!calm) {
        shimmerTimeRef.current += dtSec;
      }

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = sizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep observatory backdrop
      ctx.clearRect(0, 0, width, height);
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        10,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72,
      );
      bgGrad.addColorStop(0, '#0a122a');
      bgGrad.addColorStop(0.55, '#050918');
      bgGrad.addColorStop(1, '#030612');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Background twinkling starfield
      for (const s of bgStars) {
        const twinkle = calm
          ? 1
          : 0.72 + 0.28 * Math.sin(shimmerTimeRef.current * 1.4 + s.twinklePhase);
        ctx.fillStyle = `rgba(226, 232, 240, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);
      const aspectCompression = height < width ? 0.78 : 0.86;
      const scaleFactor = Math.max(0.64, Math.min(1.12, minDim / 480));

      const sunBody = currentBodies.find((b) => b.id === 'sun') ?? currentBodies[0];
      const orbitingBodies = currentBodies.filter((b) => b.id !== 'sun');
      const totalOrbiters = orbitingBodies.length;

      const sunRenderRadius = getBodyRenderRadius(sunBody, scaleFactor, blend);
      const minOrbitX = sunRenderRadius + 24 * scaleFactor;
      const maxOrbitX = Math.min(width * 0.46, (height * 0.45) / aspectCompression);

      // 1. Goldilocks Habitable Zone (0.95 - 1.40 AU)
      const earthIdx = orbitingBodies.findIndex((b) => b.id === 'earth');
      const marsIdx = orbitingBodies.findIndex((b) => b.id === 'mars');
      const innerHzArt =
        minOrbitX + ((earthIdx + 0.82) / totalOrbiters) * (maxOrbitX - minOrbitX);
      const outerHzArt =
        minOrbitX + ((marsIdx + 0.88) / totalOrbiters) * (maxOrbitX - minOrbitX);
      const innerHzLog = getOrbitRadius(0.95, earthIdx, totalOrbiters, minOrbitX, maxOrbitX, 1);
      const outerHzLog = getOrbitRadius(1.4, marsIdx, totalOrbiters, minOrbitX, maxOrbitX, 1);
      const hzInnerR = innerHzArt * (1 - blend) + innerHzLog * blend;
      const hzOuterR = outerHzArt * (1 - blend) + outerHzLog * blend;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, hzOuterR, hzOuterR * aspectCompression, 0, 0, Math.PI * 2);
      ctx.ellipse(cx, cy, hzInnerR, hzInnerR * aspectCompression, 0, 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.085)';
      ctx.fill();

      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, hzInnerR, hzInnerR * aspectCompression, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, hzOuterR, hzOuterR * aspectCompression, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (labelsVisible && width >= 460) {
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(52, 211, 153, 0.82)';
        ctx.textAlign = 'center';
        ctx.fillText(
          'HABITABLE ZONE (0.95–1.4 AU)',
          cx,
          cy - ((hzInnerR + hzOuterR) * 0.5) * aspectCompression - 3,
        );
      }
      ctx.restore();

      // 2. Asteroid Belt (between Mars ~1.52 AU and Jupiter ~5.2 AU)
      const marsOrbitR = getOrbitRadius(1.52, marsIdx, totalOrbiters, minOrbitX, maxOrbitX, blend);
      const jupIdx = orbitingBodies.findIndex((b) => b.id === 'jupiter');
      const jupOrbitR = getOrbitRadius(5.2, jupIdx, totalOrbiters, minOrbitX, maxOrbitX, blend);
      const beltInner = marsOrbitR + (jupOrbitR - marsOrbitR) * 0.26;
      const beltOuter = marsOrbitR + (jupOrbitR - marsOrbitR) * 0.72;

      for (const p of asteroidBelt) {
        const a = p.angle + simTimeRef.current * 0.045 * p.speedMul;
        const r = beltInner + p.radialFraction * (beltOuter - beltInner);
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r * aspectCompression;
        ctx.fillStyle = `rgba(148, 163, 184, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Kuiper Belt hints (beyond Neptune / around Pluto)
      const nepIdx = orbitingBodies.findIndex((b) => b.id === 'neptune');
      const nepOrbitR = getOrbitRadius(30.05, nepIdx, totalOrbiters, minOrbitX, maxOrbitX, blend);
      const kuiperInner = nepOrbitR + 8;
      const kuiperOuter = maxOrbitX + 18;

      for (const k of kuiperBelt) {
        const a = k.angle + simTimeRef.current * 0.012 * k.speedMul;
        const r = kuiperInner + k.radialFraction * (kuiperOuter - kuiperInner);
        const kx = cx + Math.cos(a) * r;
        const ky = cy + Math.sin(a) * r * aspectCompression;
        ctx.fillStyle = `rgba(125, 211, 252, ${k.alpha})`;
        ctx.beginPath();
        ctx.arc(kx, ky, k.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Orbit ellipses
      const orbitParams = orbitingBodies.map((body, idx) => {
        const rx = getOrbitRadius(
          body.orbitalAU,
          idx,
          totalOrbiters,
          minOrbitX,
          maxOrbitX,
          blend,
        );
        const ecc = ORBIT_ECCENTRICITY[body.id] ?? 0.02;
        const ry = rx * aspectCompression * (1 - ecc * 0.35);
        const focusOffsetX = rx * ecc;
        return { body, rx, ry, focusOffsetX };
      });

      if (orbitsVisible) {
        for (const { body, rx, ry, focusOffsetX } of orbitParams) {
          const isSelected = body.id === activeId;
          const isHovered = body.id === hoveredIdRef.current;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(cx - focusOffsetX, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = isSelected
            ? hexToRgba(body.visual.primaryColor, 0.7)
            : isHovered
              ? 'rgba(226, 232, 240, 0.38)'
              : 'rgba(148, 163, 184, 0.17)';
          ctx.lineWidth = isSelected ? 1.7 : 1;
          if (body.id === 'pluto') {
            ctx.setLineDash([4, 4]);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // 5. Animated Halley's Comet with ion + dust tails always pointing away from Sun
      const cometSemiMajor = maxOrbitX * 0.62;
      const cometSemiMinor = cometSemiMajor * 0.36 * aspectCompression;
      const cometFocusShift = cometSemiMajor * 0.72;
      const cometAngle = 0.8 + simTimeRef.current * 0.24;
      const cometTilt = -0.35;
      const localCometX = Math.cos(cometAngle) * cometSemiMajor - cometFocusShift;
      const localCometY = Math.sin(cometAngle) * cometSemiMinor;
      const cometX =
        cx + localCometX * Math.cos(cometTilt) - localCometY * Math.sin(cometTilt);
      const cometY =
        cy + localCometX * Math.sin(cometTilt) + localCometY * Math.cos(cometTilt);

      // Vector from Sun to Comet (anti-solar tail direction)
      const dxSun = cometX - cx;
      const dySun = cometY - cy;
      const sunDist = Math.max(1, Math.hypot(dxSun, dySun));
      const ux = dxSun / sunDist;
      const uy = dySun / sunDist;
      const proximityBoost = Math.max(0.35, Math.min(1.4, 150 / sunDist));
      const tailLength = 42 * scaleFactor * proximityBoost;

      if (orbitsVisible) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(cometTilt);
        ctx.beginPath();
        ctx.ellipse(-cometFocusShift, 0, cometSemiMajor, cometSemiMinor, 0, 0, Math.PI * 2);
        ctx.setLineDash([2, 6]);
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Ion tail (straight, crisp cyan-blue pointing strictly away from Sun)
      const ionGrad = ctx.createLinearGradient(
        cometX,
        cometY,
        cometX + ux * tailLength * 1.15,
        cometY + uy * tailLength * 1.15,
      );
      ionGrad.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
      ionGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.beginPath();
      ctx.moveTo(cometX - uy * 2, cometY + ux * 2);
      ctx.lineTo(cometX + ux * tailLength * 1.15, cometY + uy * tailLength * 1.15);
      ctx.lineTo(cometX + uy * 2, cometY - ux * 2);
      ctx.closePath();
      ctx.fillStyle = ionGrad;
      ctx.fill();

      // Dust tail (slightly curved warm gold-white, offset slightly from anti-solar axis)
      const dustDirX = ux * 0.94 - uy * 0.25;
      const dustDirY = uy * 0.94 + ux * 0.25;
      const dustGrad = ctx.createLinearGradient(
        cometX,
        cometY,
        cometX + dustDirX * tailLength * 0.85,
        cometY + dustDirY * tailLength * 0.85,
      );
      dustGrad.addColorStop(0, 'rgba(253, 230, 138, 0.55)');
      dustGrad.addColorStop(1, 'rgba(253, 230, 138, 0)');
      ctx.beginPath();
      ctx.moveTo(cometX - uy * 3, cometY + ux * 3);
      ctx.quadraticCurveTo(
        cometX + ux * tailLength * 0.45,
        cometY + uy * tailLength * 0.45,
        cometX + dustDirX * tailLength * 0.85,
        cometY + dustDirY * tailLength * 0.85,
      );
      ctx.lineTo(cometX + uy * 2.5, cometY - ux * 2.5);
      ctx.closePath();
      ctx.fillStyle = dustGrad;
      ctx.fill();

      // Comet coma & nucleus
      const comaGrad = ctx.createRadialGradient(cometX, cometY, 0.5, cometX, cometY, 8 * scaleFactor);
      comaGrad.addColorStop(0, '#ffffff');
      comaGrad.addColorStop(0.45, 'rgba(125, 211, 252, 0.8)');
      comaGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = comaGrad;
      ctx.beginPath();
      ctx.arc(cometX, cometY, 8 * scaleFactor, 0, Math.PI * 2);
      ctx.fill();

      if (labelsVisible) {
        ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
        ctx.textAlign = 'left';
        ctx.fillText("Halley's Comet", cometX + 8, cometY - 6);
      }

      cometTargetRef.current = {
        x: cometX,
        y: cometY,
        hitRadius: 14,
      };

      // 6. Glowing Sun at center with animated corona & solar flare shimmer
      const shimmerPulse = calm ? 0 : Math.sin(shimmerTimeRef.current * 2.1) * 0.08;
      const coronaR = sunRenderRadius * (2.35 + shimmerPulse);

      const outerCorona = ctx.createRadialGradient(cx, cy, sunRenderRadius * 0.4, cx, cy, coronaR);
      outerCorona.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      outerCorona.addColorStop(0.32, 'rgba(245, 196, 105, 0.52)');
      outerCorona.addColorStop(0.65, 'rgba(249, 115, 22, 0.16)');
      outerCorona.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = outerCorona;
      ctx.beginPath();
      ctx.arc(cx, cy, coronaR, 0, Math.PI * 2);
      ctx.fill();

      // Animated solar flare prominence wisps
      if (!calm) {
        ctx.save();
        for (let i = 0; i < 6; i++) {
          const flareAngle = shimmerTimeRef.current * 0.25 + (i * Math.PI) / 3;
          const flareLen =
            sunRenderRadius * (1.28 + 0.18 * Math.sin(shimmerTimeRef.current * 3.1 + i * 1.7));
          const fx = cx + Math.cos(flareAngle) * flareLen;
          const fy = cy + Math.sin(flareAngle) * flareLen;
          const flareGrad = ctx.createRadialGradient(
            cx + Math.cos(flareAngle) * sunRenderRadius * 0.85,
            cy + Math.sin(flareAngle) * sunRenderRadius * 0.85,
            1,
            fx,
            fy,
            sunRenderRadius * 0.5,
          );
          flareGrad.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
          flareGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = flareGrad;
          ctx.beginPath();
          ctx.arc(fx, fy, sunRenderRadius * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Sun photosphere disk
      const sunDiskGrad = ctx.createRadialGradient(
        cx - sunRenderRadius * 0.25,
        cy - sunRenderRadius * 0.25,
        sunRenderRadius * 0.1,
        cx,
        cy,
        sunRenderRadius,
      );
      sunDiskGrad.addColorStop(0, '#fffbeb');
      sunDiskGrad.addColorStop(0.55, '#f5c469');
      sunDiskGrad.addColorStop(1, '#ea580c');
      ctx.fillStyle = sunDiskGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, sunRenderRadius, 0, Math.PI * 2);
      ctx.fill();

      if (activeId === sunBody.id || hoveredIdRef.current === sunBody.id) {
        ctx.strokeStyle = activeId === sunBody.id ? '#f5c469' : 'rgba(245, 196, 105, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, sunRenderRadius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (labelsVisible) {
        ctx.font = '600 11px "Space Grotesk", sans-serif';
        ctx.fillStyle = '#fde68a';
        ctx.textAlign = 'center';
        ctx.fillText('Sun', cx, cy + sunRenderRadius + 15);
      }

      const nextHitTargets: RenderedBodyPos[] = [
        {
          id: sunBody.id,
          name: sunBody.name,
          x: cx,
          y: cy,
          hitRadius: Math.max(sunRenderRadius + 10, 22),
          tagline: sunBody.tagline,
          orbitalAU: sunBody.orbitalAU,
          meanTempC: sunBody.meanTempC,
        },
      ];

      // 7. Planets + Pluto
      for (const { body, rx, ry, focusOffsetX } of orbitParams) {
        // Keplerian-style angular velocity: inner planets faster, outer slower
        const keplerRate = 3.1 / Math.pow(Math.max(0.2, body.orbitalAU), 0.72);
        const phase = INITIAL_PHASE_RAD[body.id] ?? 0;
        const theta = phase + simTimeRef.current * keplerRate;

        const px = cx - focusOffsetX + Math.cos(theta) * rx;
        const py = cy + Math.sin(theta) * ry;
        const pr = getBodyRenderRadius(body, scaleFactor, blend);
        const isSelected = body.id === activeId;
        const isHovered = body.id === hoveredIdRef.current;

        // Soft planet aura glow
        const glowGrad = ctx.createRadialGradient(px, py, pr * 0.4, px, py, pr * 2.2);
        glowGrad.addColorStop(0, body.visual.glowColor);
        glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(px, py, pr * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Back half of rings for Saturn / Uranus
        if (body.visual.hasRings && (body.id === 'saturn' || body.id === 'uranus')) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(body.id === 'uranus' ? Math.PI * 0.46 : -0.32);
          ctx.strokeStyle = body.visual.ringColor ?? 'rgba(245, 224, 173, 0.7)';
          ctx.lineWidth = body.id === 'saturn' ? Math.max(2.2, pr * 0.34) : Math.max(1.2, pr * 0.14);
          ctx.beginPath();
          ctx.ellipse(0, 0, pr * 2.15, pr * 0.62, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Planet sphere clipped with directional sunlight shading toward Sun
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.clip();

        // Vector toward Sun for highlight side
        const toSunX = (cx - px) / Math.max(1, Math.hypot(cx - px, cy - py));
        const toSunY = (cy - py) / Math.max(1, Math.hypot(cx - px, cy - py));
        const sphereGrad = ctx.createRadialGradient(
          px + toSunX * pr * 0.42,
          py + toSunY * pr * 0.42,
          pr * 0.12,
          px,
          py,
          pr * 1.15,
        );
        sphereGrad.addColorStop(0, body.visual.primaryColor);
        sphereGrad.addColorStop(0.7, body.visual.secondaryColor);
        sphereGrad.addColorStop(1, '#090d1a');
        ctx.fillStyle = sphereGrad;
        ctx.fillRect(px - pr - 1, py - pr - 1, pr * 2 + 2, pr * 2 + 2);

        // Atmospheric bands for gas giants / Venus
        if (body.visual.hasBands && body.visual.bandColors && pr >= 5) {
          const bands = body.visual.bandColors;
          bands.forEach((bColor, bIdx) => {
            const bandY = py - pr * 0.55 + (bIdx / Math.max(1, bands.length - 1)) * pr * 1.1;
            ctx.fillStyle = hexToRgba(bColor, 0.36);
            ctx.fillRect(px - pr, bandY, pr * 2, Math.max(1.2, pr * 0.22));
          });
        }
        ctx.restore();

        // Front half of rings for Saturn / Uranus
        if (body.visual.hasRings && (body.id === 'saturn' || body.id === 'uranus')) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(body.id === 'uranus' ? Math.PI * 0.46 : -0.32);
          ctx.strokeStyle = body.visual.ringColor ?? 'rgba(245, 224, 173, 0.78)';
          ctx.lineWidth = body.id === 'saturn' ? Math.max(2.2, pr * 0.34) : Math.max(1.2, pr * 0.14);
          ctx.beginPath();
          ctx.ellipse(0, 0, pr * 2.15, pr * 0.62, 0, 0, Math.PI);
          ctx.stroke();

          if (body.id === 'saturn' && pr >= 8) {
            ctx.strokeStyle = 'rgba(11, 17, 38, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(0, 0, pr * 1.85, pr * 0.52, 0, 0, Math.PI);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Selection / hover reticle ring
        if (isSelected || isHovered) {
          ctx.save();
          ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(248, 250, 252, 0.65)';
          ctx.lineWidth = isSelected ? 2 : 1.25;
          ctx.beginPath();
          ctx.arc(px, py, pr + 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Label
        if (labelsVisible) {
          ctx.font = isSelected
            ? '600 11px "Space Grotesk", sans-serif'
            : '500 10.5px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(226, 232, 240, 0.85)';
          ctx.textAlign = 'center';
          ctx.fillText(body.name, px, py + pr + 14);
        }

        nextHitTargets.push({
          id: body.id,
          name: body.name,
          x: px,
          y: py,
          hitRadius: Math.max(pr + 10, 17),
          tagline: body.tagline,
          orbitalAU: body.orbitalAU,
          meanTempC: body.meanTempC,
        });
      }

      hitTargetsRef.current = nextHitTargets;
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [bgStars, asteroidBelt, kuiperBelt]);

  const findTargetAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Check planets/Sun (reverse order so outer/drawn-on-top targets win)
    const targets = hitTargetsRef.current;
    let best: RenderedBodyPos | null = null;
    let bestDist = Infinity;
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      const d = Math.hypot(x - t.x, y - t.y);
      if (d <= t.hitRadius && d < bestDist) {
        best = t;
        bestDist = d;
      }
    }
    if (best) {
      return { kind: 'body' as const, body: best, x, y };
    }

    const comet = cometTargetRef.current;
    if (comet && Math.hypot(x - comet.x, y - comet.y) <= comet.hitRadius) {
      return { kind: 'comet' as const, x, y };
    }
    return null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hit = findTargetAt(e.clientX, e.clientY);
    if (!hit) {
      hoveredIdRef.current = null;
      setHoveredInfo(null);
      return;
    }

    if (hit.kind === 'body') {
      hoveredIdRef.current = hit.body.id;
      setHoveredInfo({
        title: hit.body.name,
        subtitle:
          hit.body.orbitalAU === 0
            ? '0 AU · Center Star · Click to inspect'
            : `${hit.body.orbitalAU} AU · ${hit.body.meanTempC} °C · Click to focus`,
        x: hit.x,
        y: hit.y,
      });
    } else {
      hoveredIdRef.current = null;
      setHoveredInfo({
        title: "1P/Halley's Comet",
        subtitle: 'Ion & dust tails always sweep away from the Sun',
        x: hit.x,
        y: hit.y,
      });
    }
  };

  const handlePointerLeave = () => {
    hoveredIdRef.current = null;
    setHoveredInfo(null);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findTargetAt(e.clientX, e.clientY);
    if (hit && hit.kind === 'body') {
      onSelectBody(hit.body.id);
    }
  };

  return (
    <section className="glass-card overflow-hidden rounded-2xl">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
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
                <span>Play</span>
              </>
            )}
          </button>

          <label className="glass-pill flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <span className="text-slate-400">Speed</span>
            <input
              type="range"
              min={0.2}
              max={5}
              step={0.1}
              value={speedMultiplier}
              onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
              aria-label="Orbital speed multiplier"
              className="h-1.5 w-20 cursor-pointer accent-[#38bdf8] sm:w-24"
            />
            <span className="w-9 text-right font-mono font-semibold text-[#f5c469]">
              {speedMultiplier.toFixed(1)}×
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Artistic vs Logarithmic Scale Toggle */}
          <div
            role="group"
            aria-label="Orrery scale mode"
            className="glass-pill inline-flex rounded-xl p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleScaleMode('artistic')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                scaleMode === 'artistic'
                  ? 'bg-[#38bdf8]/20 text-[#38bdf8] shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Artistic Scale
            </button>
            <button
              type="button"
              onClick={() => onToggleScaleMode('logarithmic')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                scaleMode === 'logarithmic'
                  ? 'bg-[#34d399]/20 text-[#34d399] shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span>Logarithmic Scale</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowOrbits((v) => !v)}
            aria-pressed={showOrbits}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
              showOrbits
                ? 'border-slate-600/70 bg-slate-800/70 text-slate-100'
                : 'border-slate-800 bg-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {showOrbits ? (
              <Eye className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Orbits</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            aria-pressed={showLabels}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
              showLabels
                ? 'border-slate-600/70 bg-slate-800/70 text-slate-100'
                : 'border-slate-800 bg-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Tag className="h-3.5 w-3.5 text-[#f5c469]" aria-hidden="true" />
            <span>Labels</span>
          </button>
        </div>
      </div>

      {/* Interactive 60fps Canvas Viewport */}
      <div
        ref={containerRef}
        className="relative h-[340px] w-full select-none sm:h-[440px] lg:h-[500px]"
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleCanvasClick}
          className={`block h-full w-full ${hoveredInfo ? 'cursor-pointer' : 'cursor-crosshair'}`}
          aria-label="Interactive Solar System Orrery Canvas"
        />

        {/* Hover Tooltip */}
        {hoveredInfo && (
          <div
            className="glass-card pointer-events-none absolute z-20 max-w-[230px] rounded-xl border border-[#38bdf8]/40 px-3 py-2 shadow-xl"
            style={{
              left: `${Math.min(
                Math.max(hoveredInfo.x + 14, 12),
                Math.max(12, sizeRef.current.width - 240),
              )}px`,
              top: `${Math.max(12, hoveredInfo.y - 54)}px`,
            }}
          >
            <p className="font-display text-xs font-semibold text-white">
              {hoveredInfo.title}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-300">
              {hoveredInfo.subtitle}
            </p>
          </div>
        )}

        {/* Scale / Calm Mode Corner Badges */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
          <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-slate-300">
            <Sparkles className="h-3 w-3 text-[#34d399]" aria-hidden="true" />
            {scaleMode === 'logarithmic'
              ? 'Logarithmic AU & Radius Scale'
              : 'Artistic Visibility Scale'}
          </span>
          {calmMotion && (
            <span className="glass-pill rounded-full border border-[#38bdf8]/30 px-2.5 py-1 text-[11px] text-[#38bdf8]">
              Calm Motion Active
            </span>
          )}
        </div>
      </div>

      {/* Quick-Select Body Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/70 bg-[#050918]/60 px-4 py-3 sm:px-5">
        <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-slate-400">
          Bodies:
        </span>
        {bodies.map((body) => {
          const active = body.id === selectedId;
          return (
            <button
              key={body.id}
              type="button"
              onClick={() => onSelectBody(body.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'border-[#38bdf8]/60 bg-[#38bdf8]/20 text-white shadow-sm'
                  : 'border-slate-800/90 bg-slate-900/60 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: body.visual.primaryColor }}
                aria-hidden="true"
              />
              <span>{body.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
