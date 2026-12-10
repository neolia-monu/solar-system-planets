import { Eye, Sparkles, Sun } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

type WorldId = 'earth' | 'mars' | 'venus' | 'moon';

interface RayleighScatteringLabProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
  initialWorld?: WorldId;
}

interface WorldProfile {
  id: WorldId;
  name: string;
  subtitle: string;
  accent: string;
  scattererLabel: string;
  pressureLabel: string;
  physicsNote: string;
}

const WORLDS: WorldProfile[] = [
  {
    id: 'earth',
    name: 'Earth',
    subtitle: 'N₂ / O₂ gas molecules',
    accent: '#38bdf8',
    scattererLabel: 'Nitrogen & Oxygen (~0.4 nm)',
    pressureLabel: '1.00 bar',
    physicsNote:
      'Tiny gas molecules scatter short blue wavelengths ~5.5× more strongly than red (Rayleigh 1/λ⁴). At sunset, sunlight crosses ~10–38× more air—blue scatters away, leaving warm coral & gold.',
  },
  {
    id: 'mars',
    name: 'Mars',
    subtitle: 'Fine iron-oxide dust',
    accent: '#fb7185',
    scattererLabel: 'Iron-oxide dust (~1.5 µm)',
    pressureLabel: '0.006 bar',
    physicsNote:
      'Mars’s thin CO₂ air carries suspended rust-colored dust comparable in size to light waves (Mie scattering). Daytime skies glow butterscotch, while dust scatters blue light forward near the setting Sun!',
  },
  {
    id: 'venus',
    name: 'Venus',
    subtitle: 'Dense H₂SO₄ cloud deck',
    accent: '#f5c469',
    scattererLabel: 'Sulfuric acid droplets + 92 bar CO₂',
    pressureLabel: '92.0 bar',
    physicsNote:
      'Crushing CO₂ pressure and perpetual sulfuric cloud layers bounce sunlight thousands of times before it reaches the ground. Blue light is absorbed aloft, bathing the surface in thick amber haze.',
  },
  {
    id: 'moon',
    name: 'Airless Moon',
    subtitle: 'Hard vacuum (no sky)',
    accent: '#94a3b8',
    scattererLabel: 'None (Vacuum)',
    pressureLabel: '< 10⁻¹⁴ bar',
    physicsNote:
      'With no atmosphere to intercept photons, sunlight travels straight to the lunar regolith. Even at High Noon with a blazing Sun overhead, the sky remains pitch-black and stars shine beside the Sun.',
  },
];

const ELEVATION_PRESETS = [
  { label: 'High Noon', deg: 90 },
  { label: 'Golden Hour', deg: 15 },
  { label: 'Sunset', deg: 2 },
  { label: 'Twilight', deg: -8 },
  { label: 'Deep Night', deg: -25 },
];

interface RGB {
  r: number;
  g: number;
  b: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function lerpRgb(c1: RGB, c2: RGB, t: number): RGB {
  const k = clamp(t, 0, 1);
  return {
    r: Math.round(lerp(c1.r, c2.r, k)),
    g: Math.round(lerp(c1.g, c2.g, k)),
    b: Math.round(lerp(c1.b, c2.b, k)),
  };
}

function rgbCss(c: RGB, alpha = 1): string {
  return alpha >= 1
    ? `rgb(${c.r}, ${c.g}, ${c.b})`
    : `rgba(${c.r}, ${c.g}, ${c.b}, ${alpha})`;
}

/** Kasten–Young atmospheric air-mass approximation for Earth/Mars/Venus. */
function computeAirMass(world: WorldId, elevationDeg: number): {
  multiplier: number;
  label: string;
} {
  if (world === 'moon') {
    return { multiplier: 0, label: '0.00× (Vacuum)' };
  }
  if (elevationDeg <= -6) {
    return { multiplier: 38, label: 'Shadowed (>38×)' };
  }
  const el = Math.max(elevationDeg, -2.5);
  const rad = (el * Math.PI) / 180;
  const denom = Math.sin(rad) + 0.50572 * Math.pow(el + 6.07995, -1.6364);
  const am = clamp(1 / Math.max(denom, 0.024), 1, 38);
  const label = elevationDeg < 0 ? `${am.toFixed(1)}× (Grazing)` : `${am.toFixed(2)}×`;
  return { multiplier: am, label };
}

interface SkyColors {
  zenith: RGB;
  mid: RGB;
  horizon: RGB;
  sunCore: RGB;
  sunHalo: RGB;
  haloAlpha: number;
  starAlpha: number;
  terrainFar: RGB;
  terrainNear: RGB;
}

function getSkyPalette(world: WorldId, elev: number): SkyColors {
  if (world === 'moon') {
    const dayLit = clamp((elev + 4) / 16, 0, 1);
    return {
      zenith: { r: 2, g: 4, b: 10 },
      mid: { r: 3, g: 6, b: 14 },
      horizon: { r: 5, g: 9, b: 18 },
      sunCore: { r: 255, g: 254, b: 248 },
      sunHalo: { r: 226, g: 232, b: 240 },
      haloAlpha: elev > -2 ? 0.16 : 0,
      starAlpha: 0.95,
      terrainFar: lerpRgb({ r: 10, g: 12, b: 18 }, { r: 78, g: 82, b: 92 }, dayLit),
      terrainNear: lerpRgb({ r: 5, g: 7, b: 12 }, { r: 45, g: 48, b: 56 }, dayLit),
    };
  }

  if (world === 'earth') {
    if (elev >= 25) {
      const t = (elev - 25) / 65;
      return {
        zenith: lerpRgb({ r: 22, g: 78, b: 162 }, { r: 14, g: 74, b: 158 }, t),
        mid: lerpRgb({ r: 56, g: 145, b: 222 }, { r: 56, g: 168, b: 242 }, t),
        horizon: lerpRgb({ r: 175, g: 220, b: 248 }, { r: 186, g: 230, b: 253 }, t),
        sunCore: { r: 255, g: 252, b: 232 },
        sunHalo: { r: 254, g: 243, b: 199 },
        haloAlpha: 0.55,
        starAlpha: 0,
        terrainFar: { r: 22, g: 45, b: 78 },
        terrainNear: { r: 10, g: 20, b: 36 },
      };
    }
    if (elev >= 8) {
      const t = (elev - 8) / 17;
      return {
        zenith: lerpRgb({ r: 25, g: 46, b: 108 }, { r: 22, g: 78, b: 162 }, t),
        mid: lerpRgb({ r: 96, g: 112, b: 168 }, { r: 56, g: 145, b: 222 }, t),
        horizon: lerpRgb({ r: 248, g: 178, b: 112 }, { r: 175, g: 220, b: 248 }, t),
        sunCore: lerpRgb({ r: 255, g: 215, b: 140 }, { r: 255, g: 249, b: 220 }, t),
        sunHalo: lerpRgb({ r: 251, g: 146, b: 60 }, { r: 254, g: 240, b: 180 }, t),
        haloAlpha: lerp(0.75, 0.55, t),
        starAlpha: lerp(0.08, 0, t),
        terrainFar: lerpRgb({ r: 24, g: 24, b: 48 }, { r: 22, g: 45, b: 78 }, t),
        terrainNear: lerpRgb({ r: 10, g: 12, b: 24 }, { r: 10, g: 20, b: 36 }, t),
      };
    }
    if (elev >= -3) {
      const t = (elev + 3) / 11;
      return {
        zenith: lerpRgb({ r: 13, g: 20, b: 56 }, { r: 25, g: 46, b: 108 }, t),
        mid: lerpRgb({ r: 104, g: 48, b: 92 }, { r: 96, g: 112, b: 168 }, t),
        horizon: lerpRgb({ r: 244, g: 92, b: 72 }, { r: 248, g: 178, b: 112 }, t),
        sunCore: lerpRgb({ r: 255, g: 116, b: 72 }, { r: 255, g: 215, b: 140 }, t),
        sunHalo: lerpRgb({ r: 244, g: 63, b: 94 }, { r: 251, g: 146, b: 60 }, t),
        haloAlpha: lerp(0.82, 0.75, t),
        starAlpha: lerp(0.48, 0.08, t),
        terrainFar: lerpRgb({ r: 16, g: 14, b: 32 }, { r: 24, g: 24, b: 48 }, t),
        terrainNear: { r: 7, g: 9, b: 18 },
      };
    }
    if (elev >= -14) {
      const t = (elev + 14) / 11;
      return {
        zenith: lerpRgb({ r: 4, g: 7, b: 20 }, { r: 13, g: 20, b: 56 }, t),
        mid: lerpRgb({ r: 10, g: 18, b: 44 }, { r: 104, g: 48, b: 92 }, t),
        horizon: lerpRgb({ r: 28, g: 38, b: 78 }, { r: 244, g: 92, b: 72 }, t),
        sunCore: { r: 255, g: 100, b: 68 },
        sunHalo: { r: 244, g: 63, b: 94 },
        haloAlpha: lerp(0.18, 0.75, t),
        starAlpha: lerp(0.95, 0.48, t),
        terrainFar: lerpRgb({ r: 8, g: 12, b: 24 }, { r: 16, g: 14, b: 32 }, t),
        terrainNear: { r: 4, g: 6, b: 14 },
      };
    }
    return {
      zenith: { r: 3, g: 6, b: 16 },
      mid: { r: 6, g: 11, b: 28 },
      horizon: { r: 13, g: 21, b: 46 },
      sunCore: { r: 255, g: 95, b: 65 },
      sunHalo: { r: 244, g: 63, b: 94 },
      haloAlpha: 0,
      starAlpha: 1,
      terrainFar: { r: 7, g: 10, b: 20 },
      terrainNear: { r: 3, g: 5, b: 12 },
    };
  }

  if (world === 'mars') {
    if (elev >= 15) {
      const t = (elev - 15) / 75;
      return {
        zenith: lerpRgb({ r: 118, g: 78, b: 68 }, { r: 142, g: 92, b: 66 }, t),
        mid: lerpRgb({ r: 182, g: 122, b: 86 }, { r: 204, g: 145, b: 102 }, t),
        horizon: lerpRgb({ r: 224, g: 168, b: 124 }, { r: 234, g: 185, b: 140 }, t),
        sunCore: { r: 255, g: 246, b: 226 },
        sunHalo: lerpRgb({ r: 165, g: 195, b: 222 }, { r: 245, g: 218, b: 185 }, t),
        haloAlpha: 0.55,
        starAlpha: 0,
        terrainFar: { r: 112, g: 54, b: 36 },
        terrainNear: { r: 64, g: 26, b: 18 },
      };
    }
    if (elev >= -4) {
      const t = (elev + 4) / 19;
      return {
        zenith: lerpRgb({ r: 24, g: 22, b: 36 }, { r: 118, g: 78, b: 68 }, t),
        mid: lerpRgb({ r: 78, g: 68, b: 82 }, { r: 182, g: 122, b: 86 }, t),
        horizon: lerpRgb({ r: 138, g: 112, b: 108 }, { r: 224, g: 168, b: 124 }, t),
        sunCore: lerpRgb({ r: 196, g: 226, b: 255 }, { r: 255, g: 242, b: 220 }, t),
        sunHalo: lerpRgb({ r: 96, g: 165, b: 250 }, { r: 165, g: 195, b: 222 }, t),
        haloAlpha: lerp(0.92, 0.58, t),
        starAlpha: lerp(0.6, 0, t),
        terrainFar: lerpRgb({ r: 34, g: 18, b: 16 }, { r: 112, g: 54, b: 36 }, t),
        terrainNear: lerpRgb({ r: 18, g: 9, b: 9 }, { r: 64, g: 26, b: 18 }, t),
      };
    }
    const t = clamp((elev + 25) / 21, 0, 1);
    return {
      zenith: lerpRgb({ r: 5, g: 7, b: 16 }, { r: 24, g: 22, b: 36 }, t),
      mid: lerpRgb({ r: 14, g: 16, b: 28 }, { r: 78, g: 68, b: 82 }, t),
      horizon: lerpRgb({ r: 28, g: 28, b: 42 }, { r: 138, g: 112, b: 108 }, t),
      sunCore: { r: 186, g: 220, b: 255 },
      sunHalo: { r: 96, g: 165, b: 250 },
      haloAlpha: lerp(0, 0.65, t),
      starAlpha: lerp(0.95, 0.6, t),
      terrainFar: lerpRgb({ r: 14, g: 8, b: 8 }, { r: 34, g: 18, b: 16 }, t),
      terrainNear: { r: 9, g: 5, b: 6 },
    };
  }

  // Venus: Perpetual dense amber sulfuric clouds, zero stars visible
  const dayFactor = clamp((elev + 10) / 80, 0, 1);
  return {
    zenith: lerpRgb({ r: 28, g: 14, b: 6 }, { r: 158, g: 102, b: 28 }, dayFactor),
    mid: lerpRgb({ r: 44, g: 22, b: 8 }, { r: 204, g: 140, b: 42 }, dayFactor),
    horizon: lerpRgb({ r: 62, g: 30, b: 12 }, { r: 232, g: 175, b: 68 }, dayFactor),
    sunCore: { r: 255, g: 232, b: 158 },
    sunHalo: { r: 245, g: 182, b: 68 },
    haloAlpha: elev > -6 ? 0.52 * dayFactor : 0,
    starAlpha: 0,
    terrainFar: lerpRgb({ r: 22, g: 10, b: 4 }, { r: 92, g: 52, b: 16 }, dayFactor),
    terrainNear: lerpRgb({ r: 12, g: 6, b: 3 }, { r: 48, g: 26, b: 9 }, dayFactor),
  };
}

interface SpectralBand {
  label: string;
  nm: string;
  color: string;
  scatteredPct: number;
  transmittedPct: number;
}

function getSpectralBands(world: WorldId, elev: number, airMass: number): SpectralBand[] {
  const bands = [
    { label: 'Violet', nm: '410nm', color: '#a78bfa', rayleighK: 0.44, dustK: 0.25 },
    { label: 'Blue', nm: '470nm', color: '#38bdf8', rayleighK: 0.28, dustK: 0.34 },
    { label: 'Green', nm: '540nm', color: '#34d399', rayleighK: 0.14, dustK: 0.56 },
    { label: 'Amber', nm: '590nm', color: '#f5c469', rayleighK: 0.08, dustK: 0.78 },
    { label: 'Red', nm: '650nm', color: '#fb7185', rayleighK: 0.04, dustK: 0.88 },
  ];

  if (world === 'moon') {
    const lit = elev > -1 ? 100 : 0;
    return bands.map((b) => ({
      label: b.label,
      nm: b.nm,
      color: b.color,
      scatteredPct: 0,
      transmittedPct: lit,
    }));
  }

  const daylight = clamp((elev + 12) / 25, 0.04, 1);

  return bands.map((b) => {
    if (world === 'earth') {
      const opticalDepth = b.rayleighK * clamp(airMass, 1, 14) * 0.45;
      const transmitted = Math.exp(-opticalDepth) * 100 * daylight;
      const scattered = (1 - Math.exp(-b.rayleighK * 1.45)) * 100 * daylight;
      return {
        label: b.label,
        nm: b.nm,
        color: b.color,
        scatteredPct: Math.round(clamp(scattered, 2, 98)),
        transmittedPct: Math.round(clamp(transmitted, 1, 98)),
      };
    }

    if (world === 'mars') {
      const lowSunBlueBoost = elev < 14 && (b.label === 'Blue' || b.label === 'Violet')
        ? clamp((14 - elev) / 18, 0, 1) * 48
        : 0;
      const transmitted =
        (b.label === 'Blue' || b.label === 'Violet'
          ? 24 + lowSunBlueBoost
          : b.dustK * 65) * daylight;
      const scattered = (b.dustK * 85 - lowSunBlueBoost * 0.35) * daylight;
      return {
        label: b.label,
        nm: b.nm,
        color: b.color,
        scatteredPct: Math.round(clamp(scattered, 4, 96)),
        transmittedPct: Math.round(clamp(transmitted, 4, 96)),
      };
    }

    // Venus: short wavelengths heavily absorbed in upper sulfuric cloud deck
    const venusScale =
      b.label === 'Violet' ? 0.05 : b.label === 'Blue' ? 0.12 : b.label === 'Green' ? 0.42 : b.dustK;
    return {
      label: b.label,
      nm: b.nm,
      color: b.color,
      scatteredPct: Math.round(clamp(venusScale * 92 * daylight, 2, 95)),
      transmittedPct: Math.round(clamp(venusScale * 48 * daylight, 1, 65)),
    };
  });
}

const SKY_STARS = Array.from({ length: 68 }, (_, i) => ({
  x: ((i * 73 + 19) % 100) / 100,
  y: ((i * 41 + 7) % 68) / 100,
  r: 0.7 + ((i * 13) % 10) * 0.12,
  phase: (i * 1.7) % (Math.PI * 2),
}));

export function RayleighScatteringLab({
  onDiscover,
  calmMotion,
  initialWorld = 'earth',
}: RayleighScatteringLabProps) {
  const [world, setWorld] = useState<WorldId>(initialWorld);
  const [sunElevation, setSunElevation] = useState<number>(initialWorld === 'mars' ? 3 : 22);

  const horizonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photonCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setWorld(initialWorld);
    if (initialWorld === 'mars') {
      setSunElevation(3);
      onDiscover('mars-sky');
    }
  }, [initialWorld, onDiscover]);

  const activeWorld = useMemo(
    () => WORLDS.find((w) => w.id === world) ?? WORLDS[0],
    [world],
  );

  const airMass = useMemo(
    () => computeAirMass(world, sunElevation),
    [world, sunElevation],
  );

  const spectralBands = useMemo(
    () => getSpectralBands(world, sunElevation, airMass.multiplier),
    [world, sunElevation, airMass.multiplier],
  );

  const handleSelectWorld = (nextWorld: WorldId) => {
    setWorld(nextWorld);
    if (nextWorld === 'earth' && sunElevation <= 15) {
      onDiscover('rayleigh-sunset');
    } else if (nextWorld !== 'earth') {
      onDiscover('mars-sky');
    }
  };

  const handleElevationChange = (deg: number) => {
    setSunElevation(deg);
    if (world === 'earth') {
      onDiscover('rayleigh-sunset');
    } else {
      onDiscover('mars-sky');
    }
  };

  // Canvas 1: Live Animated Sky Horizon Scene
  useEffect(() => {
    const canvas = horizonCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 480;
    let height = 280;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect?.width ?? 480));
      height = Math.max(240, Math.floor(rect?.height ?? 280));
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

    const drawHorizonScene = (timeMs: number) => {
      const t = calmMotion ? 0 : timeMs * 0.001;
      const palette = getSkyPalette(world, sunElevation);
      const horizonY = height * 0.76;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, rgbCss(palette.zenith));
      skyGrad.addColorStop(0.58, rgbCss(palette.mid));
      skyGrad.addColorStop(1, rgbCss(palette.horizon));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY + 2);

      // Stars fading in during twilight/night (or always on Airless Moon)
      if (palette.starAlpha > 0.02) {
        for (let i = 0; i < SKY_STARS.length; i++) {
          const s = SKY_STARS[i];
          const twinkle = calmMotion ? 1 : 0.65 + 0.35 * Math.sin(t * 2.1 + s.phase);
          ctx.fillStyle = `rgba(226, 232, 240, ${palette.starAlpha * twinkle * 0.9})`;
          ctx.beginPath();
          ctx.arc(s.x * width, s.y * horizonY, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sun vertical position mapped from -25°..90°
      const sunX = width * 0.5;
      const sunY = horizonY - (sunElevation / 90) * (horizonY * 0.82);

      // Clip sky area above horizon so setting sun dips cleanly behind hills
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, horizonY + 8);
      ctx.clip();

      if (palette.haloAlpha > 0.01) {
        const haloRadius = world === 'venus' ? width * 0.45 : world === 'mars' ? 92 : 105;
        const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, haloRadius);
        halo.addColorStop(0, rgbCss(palette.sunHalo, palette.haloAlpha));
        halo.addColorStop(0.45, rgbCss(palette.sunHalo, palette.haloAlpha * 0.35));
        halo.addColorStop(1, rgbCss(palette.sunHalo, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, haloRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sun disk (Venus only shows veiled diffused glow)
      if (sunElevation > -6 && world !== 'venus') {
        const diskR = world === 'mars' ? 11 : 16;
        ctx.fillStyle = rgbCss(palette.sunCore);
        ctx.beginPath();
        ctx.arc(sunX, sunY, diskR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting clouds / dust haze per world
      if (world === 'earth' || world === 'venus') {
        const cloudCount = world === 'venus' ? 5 : 3;
        for (let i = 0; i < cloudCount; i++) {
          const cx = ((i * 150 + t * (world === 'venus' ? 14 : 6)) % (width + 140)) - 70;
          const cy = horizonY * (0.25 + (i % 3) * 0.2);
          ctx.fillStyle =
            world === 'venus'
              ? `rgba(245, 196, 105, ${0.08 + 0.04 * (i % 2)})`
              : rgbCss(palette.horizon, 0.12);
          ctx.beginPath();
          ctx.ellipse(cx, cy, 85, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // World-specific horizon terrain silhouettes
      // Far ridge
      ctx.fillStyle = rgbCss(palette.terrainFar);
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, horizonY - 8);
      if (world === 'mars') {
        // Flat-topped mesas
        ctx.lineTo(width * 0.16, horizonY - 12);
        ctx.lineTo(width * 0.21, horizonY - 28);
        ctx.lineTo(width * 0.34, horizonY - 28);
        ctx.lineTo(width * 0.4, horizonY - 10);
        ctx.lineTo(width * 0.68, horizonY - 14);
        ctx.lineTo(width * 0.74, horizonY - 32);
        ctx.lineTo(width * 0.88, horizonY - 31);
        ctx.lineTo(width * 0.94, horizonY - 11);
        ctx.lineTo(width, horizonY - 10);
      } else if (world === 'moon') {
        // Crater rim profile
        ctx.lineTo(width * 0.14, horizonY - 18);
        ctx.quadraticCurveTo(width * 0.26, horizonY - 2, width * 0.38, horizonY - 16);
        ctx.lineTo(width * 0.54, horizonY - 7);
        ctx.quadraticCurveTo(width * 0.72, horizonY - 24, width * 0.86, horizonY - 8);
        ctx.lineTo(width, horizonY - 15);
      } else {
        // Rolling hills / volcanic ridge
        ctx.quadraticCurveTo(width * 0.2, horizonY - 28, width * 0.42, horizonY - 10);
        ctx.quadraticCurveTo(width * 0.65, horizonY + 2, width * 0.84, horizonY - 24);
        ctx.lineTo(width, horizonY - 10);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Near foreground
      ctx.fillStyle = rgbCss(palette.terrainNear);
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, horizonY + 8);
      ctx.quadraticCurveTo(width * 0.3, horizonY - 4, width * 0.56, horizonY + 12);
      ctx.quadraticCurveTo(width * 0.82, horizonY + 22, width, horizonY + 4);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Iconic silhouette details (observatory dome on Earth, rover on Mars)
      if (world === 'earth') {
        const dx = width * 0.18;
        const dy = horizonY + 5;
        ctx.fillStyle = rgbCss(palette.terrainNear);
        ctx.fillRect(dx - 8, dy - 7, 16, 10);
        ctx.beginPath();
        ctx.arc(dx, dy - 7, 8, Math.PI, 0);
        ctx.fill();
      } else if (world === 'mars') {
        const rx = width * 0.78;
        const ry = horizonY + 11;
        ctx.strokeStyle = rgbCss(palette.terrainNear);
        ctx.fillStyle = rgbCss(palette.terrainNear);
        ctx.fillRect(rx - 10, ry - 8, 20, 6);
        ctx.fillRect(rx + 4, ry - 18, 3, 10);
        ctx.fillRect(rx + 2, ry - 20, 7, 4);
        for (const wx of [-8, 0, 8]) {
          ctx.beginPath();
          ctx.arc(rx + wx, ry, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Overlay badge
      ctx.fillStyle = 'rgba(4, 7, 20, 0.65)';
      ctx.beginPath();
      ctx.roundRect(10, 10, 154, 24, 999);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(`${activeWorld.name} · ${sunElevation}° Sun`, 20, 26);

      if (!calmMotion) {
        rafId = requestAnimationFrame(drawHorizonScene);
      }
    };

    if (calmMotion) {
      drawHorizonScene(0);
    } else {
      rafId = requestAnimationFrame(drawHorizonScene);
    }

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [world, sunElevation, calmMotion, activeWorld.name]);

  // Canvas 2: Light-Ray Photon Visualizer
  useEffect(() => {
    const canvas = photonCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 480;
    let height = 280;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect?.width ?? 480));
      height = Math.max(240, Math.floor(rect?.height ?? 280));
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

    const drawPhotonVisualizer = (timeMs: number) => {
      const t = calmMotion ? 0.35 : timeMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Deep space background
      ctx.fillStyle = '#050918';
      ctx.fillRect(0, 0, width, height);

      const atmoTopY = height * 0.24;
      const groundY = height * 0.84;
      const observerX = width * 0.72;

      // Atmosphere layer shading
      if (world !== 'moon') {
        const atmoGrad = ctx.createLinearGradient(0, atmoTopY, 0, groundY);
        if (world === 'earth') {
          atmoGrad.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
          atmoGrad.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
        } else if (world === 'mars') {
          atmoGrad.addColorStop(0, 'rgba(251, 113, 133, 0.04)');
          atmoGrad.addColorStop(1, 'rgba(217, 119, 6, 0.24)');
        } else {
          atmoGrad.addColorStop(0, 'rgba(245, 196, 105, 0.14)');
          atmoGrad.addColorStop(1, 'rgba(217, 119, 6, 0.38)');
        }
        ctx.fillStyle = atmoGrad;
        ctx.fillRect(0, atmoTopY, width, groundY - atmoTopY);

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, atmoTopY);
        ctx.lineTo(width, atmoTopY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Ground strip
      ctx.fillStyle =
        world === 'mars'
          ? '#3b1912'
          : world === 'venus'
            ? '#2e1a08'
            : world === 'moon'
              ? '#1e222d'
              : '#0b1628';
      ctx.fillRect(0, groundY, width, height - groundY);

      // Draw atmospheric particles / dust / cloud droplets
      if (world !== 'moon') {
        const count = world === 'venus' ? 42 : 24;
        for (let i = 0; i < count; i++) {
          const px = ((i * 59 + 23) % Math.floor(width - 24)) + 12;
          const py = atmoTopY + 16 + ((i * 37 + 11) % Math.floor(groundY - atmoTopY - 28));
          const drift = calmMotion ? 0 : Math.sin(t * 1.3 + i) * 2.5;
          ctx.fillStyle =
            world === 'earth'
              ? 'rgba(125, 211, 252, 0.38)'
              : world === 'mars'
                ? 'rgba(245, 158, 11, 0.45)'
                : 'rgba(251, 191, 36, 0.38)';
          ctx.beginPath();
          ctx.arc(px + drift, py, world === 'earth' ? 2 : world === 'mars' ? 3 : 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Incoming sunlight vector toward observer
      const effectiveAngleDeg = clamp(sunElevation, 2, 90);
      const rad = (effectiveAngleDeg * Math.PI) / 180;
      const dx = Math.cos(rad);
      const dy = Math.sin(rad);

      // Trace back from observer at groundY along (-dx, -dy)
      const rayLen = (groundY - 18) / Math.max(dy, 0.14);
      const startX = clamp(observerX - dx * rayLen, 16, width - 20);
      const startY = 18;
      const enterT = (atmoTopY - startY) / (groundY - startY);
      const entryX = lerp(startX, observerX, enterT);
      const entryY = atmoTopY;

      if (sunElevation <= -4 && world !== 'moon') {
        // Sun below horizon: rays pass overhead in upper atmosphere
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, atmoTopY - 10);
        ctx.lineTo(width - 16, atmoTopY + 26);
        ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Sun below horizon — planet shadow blocks direct beam', 16, groundY - 18);
      } else {
        // White sunlight beam from space to atmosphere boundary
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(entryX, entryY);
        ctx.stroke();

        // Inside atmosphere
        if (world === 'moon') {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(entryX, entryY);
          ctx.lineTo(observerX, groundY - 6);
          ctx.stroke();
        } else if (world === 'earth') {
          const isLowSun = sunElevation <= 14;
          // Surviving direct ray turns gold -> coral -> red at low angle
          const directColor = isLowSun
            ? 'rgba(251, 113, 133, 0.95)'
            : sunElevation <= 30
              ? 'rgba(253, 224, 71, 0.92)'
              : 'rgba(255, 252, 232, 0.92)';
          const directGrad = ctx.createLinearGradient(entryX, entryY, observerX, groundY);
          directGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
          directGrad.addColorStop(1, directColor);
          ctx.strokeStyle = directGrad;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(entryX, entryY);
          ctx.lineTo(observerX, groundY - 6);
          ctx.stroke();

          // Blue Rayleigh scattered wavelets shooting out sideways along the path
          const scatterNodes = isLowSun ? 5 : 4;
          for (let n = 0; n < scatterNodes; n++) {
            const frac = 0.2 + n * 0.17;
            const sx = lerp(entryX, observerX, frac);
            const sy = lerp(entryY, groundY - 6, frac);
            const pulse = calmMotion ? 1 : 0.65 + 0.35 * Math.sin(t * 3 - n);
            for (let a = 0; a < 5; a++) {
              const ang = (a / 5) * Math.PI * 2 + (calmMotion ? 0 : t * 0.4 + n);
              const len = (14 + (a % 2) * 8) * pulse;
              ctx.strokeStyle = `rgba(56, 189, 248, ${isLowSun && n > 2 ? 0.25 : 0.78})`;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
              ctx.stroke();
            }
          }
        } else if (world === 'mars') {
          const isBlueSunset = sunElevation <= 12;
          const beamColor = isBlueSunset ? 'rgba(96, 165, 250, 0.92)' : 'rgba(245, 180, 120, 0.9)';
          ctx.strokeStyle = beamColor;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(entryX, entryY);
          ctx.lineTo(observerX, groundY - 6);
          ctx.stroke();

          for (let n = 0; n < 4; n++) {
            const frac = 0.22 + n * 0.19;
            const sx = lerp(entryX, observerX, frac);
            const sy = lerp(entryY, groundY - 6, frac);
            for (let a = 0; a < 4; a++) {
              const ang = (a / 4) * Math.PI * 2 + n * 0.5;
              ctx.strokeStyle = 'rgba(234, 138, 76, 0.65)';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + Math.cos(ang) * 18, sy + Math.sin(ang) * 18);
              ctx.stroke();
            }
          }
        } else {
          // Venus: scattered diffuse amber bounces
          const midX = lerp(entryX, observerX, 0.4);
          const midY = lerp(entryY, groundY, 0.42);
          ctx.strokeStyle = 'rgba(245, 196, 105, 0.72)';
          ctx.lineWidth = 2;
          for (let b = 0; b < 6; b++) {
            const bx = midX + Math.sin(b * 2.1) * 44;
            const by = midY + Math.cos(b * 1.7) * 28;
            ctx.beginPath();
            ctx.moveTo(entryX, entryY);
            ctx.lineTo(bx, by);
            ctx.lineTo(observerX, groundY - 6);
            ctx.stroke();
          }
        }

        // Animated photon pulses traveling down the ray
        if (!calmMotion) {
          for (let p = 0; p < 3; p++) {
            const phase = (t * 0.42 + p / 3) % 1;
            const px = lerp(startX, observerX, phase);
            const py = lerp(startY, groundY - 6, phase);
            ctx.fillStyle =
              phase < enterT || world === 'moon'
                ? '#ffffff'
                : world === 'mars' && sunElevation <= 12
                  ? '#7dd3fc'
                  : world === 'earth' && sunElevation <= 14
                    ? '#fb7185'
                    : '#fde047';
            ctx.beginPath();
            ctx.arc(px, py, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Observer eye icon marker
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(observerX, groundY - 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('Observer', observerX - 24, groundY + 16);

      // Top labels
      ctx.fillStyle = 'rgba(4, 7, 20, 0.7)';
      ctx.beginPath();
      ctx.roundRect(10, 10, 178, 24, 999);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText('Photon Scattering Path', 20, 26);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillText(
        world === 'moon' ? 'Vacuum (No Atmosphere)' : 'Top of Atmosphere',
        12,
        atmoTopY - 6,
      );

      if (!calmMotion) {
        rafId = requestAnimationFrame(drawPhotonVisualizer);
      }
    };

    if (calmMotion) {
      drawPhotonVisualizer(0);
    } else {
      rafId = requestAnimationFrame(drawPhotonVisualizer);
    }

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [world, sunElevation, calmMotion]);

  return (
    <section className="glass-card rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/70 pb-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-[#f5c469]" />
            <span className="font-mono text-xs uppercase tracking-widest text-[#f5c469]">
              Lab 01 · Rayleigh &amp; Mie Scattering
            </span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
            Sky Color &amp; Light Physics Lab
          </h2>
          <p className="mt-1 text-sm text-slate-300/90">
            Slide the Sun toward the horizon and swap planetary atmospheres to see how particle size decides sky color.
          </p>
        </div>

        {/* World Atmosphere Selector */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="World atmosphere selector">
          {WORLDS.map((item) => {
            const active = item.id === world;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectWorld(item.id)}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-white shadow-sm shadow-[#38bdf8]/20'
                    : 'border-slate-700/70 bg-slate-900/60 text-slate-300 hover:border-slate-500/70 hover:text-white'
                }`}
              >
                <div className="text-xs font-semibold">{item.name}</div>
                <div className="text-[10px] text-slate-400">{item.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls Row */}
      <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-slate-800/80 bg-[#050918]/70 p-4 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="sun-elevation-slider" className="font-semibold text-slate-200">
              Sun Elevation Angle
            </label>
            <span className="font-mono font-semibold text-[#f5c469]">{sunElevation}°</span>
          </div>
          <input
            id="sun-elevation-slider"
            type="range"
            min={-25}
            max={90}
            step={1}
            value={sunElevation}
            onChange={(e) => handleElevationChange(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-[#38bdf8]"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ELEVATION_PRESETS.map((preset) => {
              const isSelected = sunElevation === preset.deg;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleElevationChange(preset.deg)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    isSelected
                      ? 'border-[#f5c469]/60 bg-[#f5c469]/15 text-[#f5c469]'
                      : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {preset.label} ({preset.deg}°)
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Telemetry Readouts */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-6">
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Air-Mass Path</div>
            <div className="mt-1 font-mono text-sm font-bold text-[#38bdf8]">{airMass.label}</div>
          </div>
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Surface Pressure</div>
            <div className="mt-1 font-mono text-sm font-bold text-slate-100">
              {activeWorld.pressureLabel}
            </div>
          </div>
          <div className="col-span-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 sm:col-span-1">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Scatterer</div>
            <div className="mt-1 truncate text-xs font-semibold text-[#f5c469]">
              {activeWorld.scattererLabel}
            </div>
          </div>
        </div>
      </div>

      {/* Dual Canvases */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="relative h-64 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#040714] sm:h-72">
          <canvas ref={horizonCanvasRef} className="block h-full w-full" />
        </div>
        <div className="relative h-64 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#050918] sm:h-72">
          <canvas ref={photonCanvasRef} className="block h-full w-full" />
        </div>
      </div>

      {/* Spectral Scattering Bars + Physics Takeaway */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800/80 bg-[#050918]/70 p-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Eye className="h-3.5 w-3.5 text-[#38bdf8]" />
              Violet-to-Red Scattering vs Direct Transmission
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              Top bar: sky scatter · Bottom: direct beam
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {spectralBands.map((band) => (
              <div key={band.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                <div className="col-span-3 flex items-center gap-1.5 font-mono text-[11px] text-slate-300">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: band.color }}
                  />
                  <span>{band.label}</span>
                  <span className="hidden text-slate-500 sm:inline">{band.nm}</span>
                </div>
                <div className="col-span-7 space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${band.scatteredPct}%`,
                        backgroundColor: band.color,
                        opacity: 0.9,
                      }}
                    />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${band.transmittedPct}%`,
                        backgroundColor: band.color,
                        opacity: 0.45,
                      }}
                    />
                  </div>
                </div>
                <div className="col-span-2 text-right font-mono text-[10px] text-slate-400">
                  {band.scatteredPct}% / {band.transmittedPct}%
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#050918]/70 p-4 lg:col-span-5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f5c469]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Why {activeWorld.name} Looks Like This</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{activeWorld.physicsNote}</p>
          </div>
          {world === 'mars' && sunElevation <= 12 && (
            <div className="mt-3 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/10 px-3 py-2 text-xs text-sky-200">
              Blue Martian Sunset active: forward-scattering dust funnels cool blue light around the setting Sun while turning the outer sky dusty mauve.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
