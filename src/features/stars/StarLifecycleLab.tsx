import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';

export interface StarLifecycleLabProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
  focusId?: string | null;
}

type MassPresetId = 'red-dwarf' | 'sun-like' | 'blue-giant' | 'hypergiant';

interface StageCopy {
  id: 'nebula' | 'protostar' | 'main-sequence' | 'giant' | 'remnant';
  shortLabel: string;
  title: string;
  gravityLevel: number; // 0-100 visual meter
  fusionLevel: number; // 0-100 visual meter
  forceBalanceLabel: string;
  gravityVsFusion: string;
  ageMarker: string;
}

interface MassTrack {
  id: MassPresetId;
  massSolar: number;
  massLabel: string;
  name: string;
  accentHex: string;
  coreTemp: string;
  lifespan: string;
  remnantBadge: string;
  stages: StageCopy[];
}

const MASS_TRACKS: MassTrack[] = [
  {
    id: 'red-dwarf',
    massSolar: 0.3,
    massLabel: '0.3 M☉',
    name: 'Red Dwarf',
    accentHex: '#f87171',
    coreTemp: '~8–10 million K',
    lifespan: '100+ billion – 1 trillion yrs',
    remnantBadge: 'Helium White Dwarf',
    stages: [
      {
        id: 'nebula',
        shortLabel: 'Nebula',
        title: 'Cold Molecular Cloud',
        gravityLevel: 58,
        fusionLevel: 0,
        forceBalanceLabel: 'Gravity leads collapse',
        gravityVsFusion:
          'A pocket of cold hydrogen gas and dust begins to collapse inward under its own gravity. Fusion has not started yet—the cloud is gently warming as molecules collide.',
        ageMarker: '0 – 1 Myr',
      },
      {
        id: 'protostar',
        shortLabel: 'Protostar',
        title: 'Slowly Contracting Protostar',
        gravityLevel: 76,
        fusionLevel: 12,
        forceBalanceLabel: 'Gravity compresses the core',
        gravityVsFusion:
          'Gravity squeezes the spinning core until it glows deep red in infrared light. Because total mass is low, compression builds heat slowly while a dusty disk feeds the young star.',
        ageMarker: '1 – 50 Myr',
      },
      {
        id: 'main-sequence',
        shortLabel: 'Main Sequence',
        title: 'Convective Red Dwarf',
        gravityLevel: 50,
        fusionLevel: 50,
        forceBalanceLabel: 'Gentle equilibrium',
        gravityVsFusion:
          'Hydrogen fuses into helium at a thrifty pace. Unlike the Sun, the entire star churns from core to surface, recycling fresh hydrogen so it can shine steadily for trillions of years.',
        ageMarker: '50 Myr – 800 Gyr',
      },
      {
        id: 'giant',
        shortLabel: 'Blue Dwarf',
        title: 'Slowly Brightening Blue Dwarf',
        gravityLevel: 60,
        fusionLevel: 56,
        forceBalanceLabel: 'Core contracts & heats',
        gravityVsFusion:
          'Because a 0.3 M☉ star mixes almost all its hydrogen, it never puffs into a giant red shell. Instead, as helium accumulates, the star shrinks slightly and glows hotter and bluer.',
        ageMarker: '~1 Trillion yrs',
      },
      {
        id: 'remnant',
        shortLabel: 'White Dwarf',
        title: 'Quiet Helium White Dwarf',
        gravityLevel: 85,
        fusionLevel: 0,
        forceBalanceLabel: 'Electron degeneracy halts collapse',
        gravityVsFusion:
          'Fusion gently shuts off without any explosion. Gravity crushes the remaining helium core to Earth-like size until quantum electron pressure pushes back and holds it forever.',
        ageMarker: 'Final remnant',
      },
    ],
  },
  {
    id: 'sun-like',
    massSolar: 1.0,
    massLabel: '1.0 M☉',
    name: 'Sun-like Star',
    accentHex: '#fde047',
    coreTemp: '~15 million K → 100 million K',
    lifespan: '~10 billion yrs',
    remnantBadge: 'Planetary Nebula + White Dwarf',
    stages: [
      {
        id: 'nebula',
        shortLabel: 'Nebula',
        title: 'Swirling Solar Nebula',
        gravityLevel: 64,
        fusionLevel: 0,
        forceBalanceLabel: 'Gravity pulls gas inward',
        gravityVsFusion:
          'A shockwave nudges a giant interstellar cloud. Gravity pulls hydrogen, helium, and star-dust toward the center, spinning faster like an ice skater pulling in their arms.',
        ageMarker: '0 – 100 kyr',
      },
      {
        id: 'protostar',
        shortLabel: 'Protostar',
        title: 'Igniting Protostar & Jets',
        gravityLevel: 78,
        fusionLevel: 24,
        forceBalanceLabel: 'Core heats toward 10M K',
        gravityVsFusion:
          'Infalling gas heats the dense core to millions of degrees while magnetic fields launch twin jets from the poles. Soon the core crosses the threshold where protons fuse.',
        ageMarker: '100 kyr – 30 Myr',
      },
      {
        id: 'main-sequence',
        shortLabel: 'Main Sequence',
        title: 'Balanced Yellow Dwarf (Sun)',
        gravityLevel: 55,
        fusionLevel: 55,
        forceBalanceLabel: 'Hydrostatic balance',
        gravityVsFusion:
          'Every second, 600 million tons of hydrogen fuse into helium. Outward radiation pressure matches inward gravity in a razor-sharp balance that lasts roughly 10 billion years.',
        ageMarker: '30 Myr – 10 Gyr',
      },
      {
        id: 'giant',
        shortLabel: 'Red Giant',
        title: 'Expanding Red Giant',
        gravityLevel: 68,
        fusionLevel: 82,
        forceBalanceLabel: 'Shell fusion overwhelms gravity',
        gravityVsFusion:
          'Core hydrogen runs dry, so gravity squeezes the core hotter until helium fuses into carbon. Meanwhile a fierce hydrogen-burning shell pushes outer layers out past Earth’s orbit!',
        ageMarker: '10 – 11.5 Gyr',
      },
      {
        id: 'remnant',
        shortLabel: 'White Dwarf',
        title: 'Planetary Nebula & White Dwarf',
        gravityLevel: 88,
        fusionLevel: 0,
        forceBalanceLabel: 'Outer shells drift; core crushed',
        gravityVsFusion:
          'Thermal pulses gently blow off the star’s outer atmosphere into a glowing planetary nebula. At the center, gravity compresses the carbon-oxygen core into a diamond-dense White Dwarf.',
        ageMarker: 'Final remnant',
      },
    ],
  },
  {
    id: 'blue-giant',
    massSolar: 8.0,
    massLabel: '8.0 M☉',
    name: 'Blue Giant',
    accentHex: '#7dd3fc',
    coreTemp: '~30 million K → 3 billion K',
    lifespan: '~35 million yrs',
    remnantBadge: 'Supernova → Neutron Star (Pulsar)',
    stages: [
      {
        id: 'nebula',
        shortLabel: 'Nebula',
        title: 'Dense Massive Cloud Core',
        gravityLevel: 74,
        fusionLevel: 0,
        forceBalanceLabel: 'Rapid gravitational infall',
        gravityVsFusion:
          'With 8 times the Sun’s mass packed into one cloud, gravity is fierce. Gas plunges inward far faster than in a solar-mass nursery.',
        ageMarker: '0 – 30 kyr',
      },
      {
        id: 'protostar',
        shortLabel: 'Protostar',
        title: 'Blazing Massive Protostar',
        gravityLevel: 84,
        fusionLevel: 40,
        forceBalanceLabel: 'Intense compression & ignition',
        gravityVsFusion:
          'Gravity crushes the core to fusion temperatures in mere tens of thousands of years—the star ignites before its birth cocoon has even cleared.',
        ageMarker: '30 – 200 kyr',
      },
      {
        id: 'main-sequence',
        shortLabel: 'Main Sequence',
        title: 'Hot B-Type Blue Giant',
        gravityLevel: 72,
        fusionLevel: 72,
        forceBalanceLabel: 'High-pressure equilibrium',
        gravityVsFusion:
          'To hold up 8 solar masses against crushing gravity, the core burns fuel furiously via the CNO cycle. It shines thousands of times brighter than the Sun—but runs out fast.',
        ageMarker: '200 kyr – 30 Myr',
      },
      {
        id: 'giant',
        shortLabel: 'Supergiant',
        title: 'Onion-Layer Red Supergiant',
        gravityLevel: 82,
        fusionLevel: 94,
        forceBalanceLabel: 'Heavy element shell fusion',
        gravityVsFusion:
          'Gravity keeps squeezing deeper, igniting helium, carbon, neon, oxygen, and silicon in nested onion shells. Outward energy swells the star into an enormous crimson supergiant.',
        ageMarker: '30 – 35 Myr',
      },
      {
        id: 'remnant',
        shortLabel: 'Pulsar',
        title: 'Supernova → Spinning Neutron Star',
        gravityLevel: 95,
        fusionLevel: 0,
        forceBalanceLabel: 'Core collapse & rebound shockwave',
        gravityVsFusion:
          'When an iron core forms, fusion steals energy instead of releasing it. Gravity wins in under a second: the core collapses, rebounds in a supernova, and leaves a city-sized spinning Pulsar.',
        ageMarker: 'Final remnant',
      },
    ],
  },
  {
    id: 'hypergiant',
    massSolar: 25.0,
    massLabel: '25.0 M☉',
    name: 'Hypergiant',
    accentHex: '#38bdf8',
    coreTemp: '~40 million K → 5+ billion K',
    lifespan: '~7 million yrs',
    remnantBadge: 'Hypernova → Black Hole',
    stages: [
      {
        id: 'nebula',
        shortLabel: 'Nebula',
        title: 'Turbulent Starburst Cloud',
        gravityLevel: 82,
        fusionLevel: 0,
        forceBalanceLabel: 'Runaway gravitational collapse',
        gravityVsFusion:
          'An extraordinary reservoir of gas collapses violently under immense self-gravity, sculpting dense filaments inside a giant stellar nursery.',
        ageMarker: '0 – 15 kyr',
      },
      {
        id: 'protostar',
        shortLabel: 'Protostar',
        title: 'Furious Hyper-Protostar',
        gravityLevel: 90,
        fusionLevel: 55,
        forceBalanceLabel: 'Gravity slams core into fusion',
        gravityVsFusion:
          'Extreme gravity ignites nuclear fusion almost immediately while fierce ultraviolet light carves cavities into the surrounding nebula.',
        ageMarker: '15 – 80 kyr',
      },
      {
        id: 'main-sequence',
        shortLabel: 'Main Sequence',
        title: 'O-Type Blue Hypergiant',
        gravityLevel: 84,
        fusionLevel: 84,
        forceBalanceLabel: 'Near-Eddington radiation storm',
        gravityVsFusion:
          'Outward radiation pressure is so colossal it blows ferocious stellar winds into space. Gravity and fusion wrestle at extreme intensity—burning through fuel in just a few million years.',
        ageMarker: '80 kyr – 6 Myr',
      },
      {
        id: 'giant',
        shortLabel: 'Supergiant',
        title: 'Unstable Red Hypergiant',
        gravityLevel: 90,
        fusionLevel: 98,
        forceBalanceLabel: 'Fusing up to iron in days',
        gravityVsFusion:
          'The core races through carbon, neon, oxygen, and silicon fusion—the final silicon stage lasts only days! Meanwhile the outer envelope billows hundreds of times wider than the Sun.',
        ageMarker: '6 – 7 Myr',
      },
      {
        id: 'remnant',
        shortLabel: 'Black Hole',
        title: 'Hypernova → Stellar Black Hole',
        gravityLevel: 100,
        fusionLevel: 0,
        forceBalanceLabel: 'Absolute gravitational victory',
        gravityVsFusion:
          'When iron builds up, fusion stops dead. Not even neutron pressure can withstand 25 solar masses: gravity crushes the core past its event horizon, warping spacetime and feeding a glowing accretion disk.',
        ageMarker: 'Final remnant',
      },
    ],
  },
];

const STAGE_ANCHORS = [8, 25, 48, 72, 95] as const;

function getStageIndex(progress: number): number {
  if (progress < 16) return 0;
  if (progress < 34) return 1;
  if (progress < 62) return 2;
  if (progress < 82) return 3;
  return 4;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function mixRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const k = clamp01(t);
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `${r}, ${g}, ${b}`;
}

export function StarLifecycleLab({ onDiscover, calmMotion, focusId }: StarLifecycleLabProps) {
  const [selectedMassId, setSelectedMassId] = useState<MassPresetId>(() =>
    focusId === 'black-hole' ? 'hypergiant' : 'sun-like',
  );
  const [progress, setProgress] = useState<number>(() =>
    focusId === 'black-hole' ? 95 : 48,
  );
  const [playing, setPlaying] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    massId: selectedMassId,
    progress,
    calmMotion,
  });

  stateRef.current = { massId: selectedMassId, progress, calmMotion };

  // Handle focusId changes (e.g. teleporting from Cosmic Passport)
  useEffect(() => {
    if (focusId === 'black-hole') {
      setSelectedMassId('hypergiant');
      setProgress(95);
      setPlaying(false);
    } else if (focusId === 'lifecycle') {
      setPlaying(false);
    }
  }, [focusId]);

  // Trigger discovery stamps cleanly
  useEffect(() => {
    if (selectedMassId === 'hypergiant' && progress >= 88) {
      onDiscover('black-hole');
    }
  }, [selectedMassId, progress, onDiscover]);

  const activeTrack = useMemo(
    () => MASS_TRACKS.find((t) => t.id === selectedMassId) ?? MASS_TRACKS[1],
    [selectedMassId],
  );
  const stageIdx = getStageIndex(progress);
  const activeStage = activeTrack.stages[stageIdx];
  const massIndex = MASS_TRACKS.findIndex((t) => t.id === selectedMassId);

  // Playback loop
  useEffect(() => {
    if (!playing) return;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const speed = calmMotion ? 4.5 : 8.5; // % per second
      setProgress((prev) => {
        const next = prev + dt * speed;
        if (next >= 100) {
          setPlaying(false);
          return 100;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, calmMotion]);

  // 60fps DPR Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 640;
    let height = 360;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    // Deterministic dust particles for nebula & accretion swirl
    const dustParticles = Array.from({ length: 78 }, (_, idx) => ({
      angle: (idx * 2.39996) % (Math.PI * 2),
      distNorm: 0.12 + ((idx * 17) % 100) / 115,
      size: 0.9 + ((idx * 13) % 10) * 0.22,
      speed: 0.18 + ((idx * 7) % 10) * 0.04,
      hueShift: idx % 3,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(280, rect.width);
      height = Math.max(240, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (timeMs: number) => {
      const { massId, progress: p, calmMotion: isCalm } = stateRef.current;
      const t = isCalm ? 12.4 : timeMs * 0.001;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);

      ctx.clearRect(0, 0, width, height);

      // Subtle deep space radial backdrop
      const bgGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, minDim * 0.72);
      bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
      bgGrad.addColorStop(1, 'rgba(4, 7, 20, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Mass-dependent colors
      const msColors: Record<MassPresetId, [number, number, number]> = {
        'red-dwarf': [248, 113, 113],
        'sun-like': [253, 224, 71],
        'blue-giant': [125, 211, 252],
        hypergiant: [186, 230, 253],
      };
      const msRadii: Record<MassPresetId, number> = {
        'red-dwarf': minDim * 0.1,
        'sun-like': minDim * 0.14,
        'blue-giant': minDim * 0.19,
        hypergiant: minDim * 0.23,
      };

      const msRgb = msColors[massId];
      const msRadius = msRadii[massId];

      // 1. MOLECULAR NEBULA (0% -> 24% fade out)
      if (p < 28) {
        const nebulaAlpha = p < 16 ? 1 : 1 - clamp01((p - 16) / 12);
        const collapseFactor = lerp(1.0, 0.28, clamp01(p / 22));
        const cloudRadius = minDim * 0.42 * collapseFactor;

        for (let lobe = 0; lobe < 3; lobe++) {
          const ang = (isCalm ? 0 : t * 0.16) + (lobe * Math.PI * 2) / 3;
          const lx = cx + Math.cos(ang) * cloudRadius * 0.25;
          const ly = cy + Math.sin(ang) * cloudRadius * 0.2;
          const lobeColor =
            lobe === 0
              ? '56, 189, 248'
              : lobe === 1
                ? '167, 139, 250'
                : '251, 113, 133';
          const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, cloudRadius * 1.15);
          g.addColorStop(0, `rgba(${lobeColor}, ${0.28 * nebulaAlpha})`);
          g.addColorStop(0.55, `rgba(${lobeColor}, ${0.1 * nebulaAlpha})`);
          g.addColorStop(1, 'rgba(4, 7, 20, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(lx, ly, cloudRadius * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }

        // Inward spiraling dust grains
        for (const d of dustParticles) {
          const spin = d.angle + (isCalm ? 0 : t * d.speed) + (p * 0.08);
          const dist = d.distNorm * cloudRadius * 1.05;
          const px = cx + Math.cos(spin) * dist;
          const py = cy + Math.sin(spin) * dist * 0.78;
          ctx.fillStyle =
            d.hueShift === 0
              ? `rgba(186, 230, 253, ${0.65 * nebulaAlpha})`
              : d.hueShift === 1
                ? `rgba(245, 196, 105, ${0.55 * nebulaAlpha})`
                : `rgba(251, 113, 133, ${0.45 * nebulaAlpha})`;
          ctx.beginPath();
          ctx.arc(px, py, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. PROTOSTAR DISK & BIPOLAR JETS (12% -> 38%)
      if (p >= 12 && p < 38) {
        const protoAlpha =
          p < 20 ? clamp01((p - 12) / 8) : p > 30 ? 1 - clamp01((p - 30) / 8) : 1;

        // Bipolar jets
        const jetLen = minDim * 0.36 * protoAlpha;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.22);
        const jetGradTop = ctx.createLinearGradient(0, 0, 0, -jetLen);
        jetGradTop.addColorStop(0, `rgba(56, 189, 248, ${0.55 * protoAlpha})`);
        jetGradTop.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = jetGradTop;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-14, -jetLen);
        ctx.lineTo(14, -jetLen);
        ctx.lineTo(4, 0);
        ctx.closePath();
        ctx.fill();

        const jetGradBot = ctx.createLinearGradient(0, 0, 0, jetLen);
        jetGradBot.addColorStop(0, `rgba(56, 189, 248, ${0.55 * protoAlpha})`);
        jetGradBot.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = jetGradBot;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-14, jetLen);
        ctx.lineTo(14, jetLen);
        ctx.lineTo(4, 0);
        ctx.closePath();
        ctx.fill();

        // Equatorial accretion disk
        ctx.strokeStyle = `rgba(245, 196, 105, ${0.42 * protoAlpha})`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(0, 0, minDim * 0.25, minDim * 0.065, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. CENTRAL STAR BODY (8% -> 84%, plus White Dwarf / Neutron Star later)
      if (p >= 6 && p < 85) {
        let radius = msRadius;
        let rgb = msRgb;
        let glowScale = 2.1;

        if (p < 34) {
          // Protostar warming up
          const k = clamp01((p - 6) / 28);
          radius = lerp(minDim * 0.03, msRadius, k);
          rgb = [
            Math.round(lerp(251, msRgb[0], k)),
            Math.round(lerp(113, msRgb[1], k)),
            Math.round(lerp(60, msRgb[2], k)),
          ];
          glowScale = lerp(2.8, 2.1, k);
        } else if (p >= 62) {
          // Giant / Supergiant / Blue Dwarf transition
          const k = clamp01((p - 62) / 20);
          if (massId === 'red-dwarf') {
            radius = lerp(msRadius, msRadius * 0.85, k);
            rgb = [
              Math.round(lerp(248, 147, k)),
              Math.round(lerp(113, 197, k)),
              Math.round(lerp(113, 253, k)),
            ];
          } else if (massId === 'sun-like') {
            radius = lerp(msRadius, minDim * 0.31, k);
            rgb = [
              Math.round(lerp(msRgb[0], 251, k)),
              Math.round(lerp(msRgb[1], 108, k)),
              Math.round(lerp(msRgb[2], 78, k)),
            ];
          } else {
            radius = lerp(msRadius, minDim * 0.36, k);
            rgb = [
              Math.round(lerp(msRgb[0], 244, k)),
              Math.round(lerp(msRgb[1], 63, k)),
              Math.round(lerp(msRgb[2], 94, k)),
            ];
          }
        }

        const pulse = isCalm ? 1 : 1 + Math.sin(t * 2.2) * 0.025;
        const rDraw = radius * pulse;
        const rgbStr = `${rgb[0]}, ${rgb[1]}, ${rgb[2]}`;

        // Outer corona glow
        const corona = ctx.createRadialGradient(cx, cy, rDraw * 0.4, cx, cy, rDraw * glowScale);
        corona.addColorStop(0, `rgba(${rgbStr}, 0.55)`);
        corona.addColorStop(0.5, `rgba(${rgbStr}, 0.16)`);
        corona.addColorStop(1, 'rgba(4, 7, 20, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(cx, cy, rDraw * glowScale, 0, Math.PI * 2);
        ctx.fill();

        // Photosphere sphere with limb darkening
        const bodyGrad = ctx.createRadialGradient(
          cx - rDraw * 0.25,
          cy - rDraw * 0.25,
          rDraw * 0.1,
          cx,
          cy,
          rDraw,
        );
        bodyGrad.addColorStop(0, '#ffffff');
        bodyGrad.addColorStop(0.45, `rgb(${rgbStr})`);
        bodyGrad.addColorStop(1, `rgba(${mixRgb(rgb, [15, 23, 42], 0.45)}, 1)`);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, rDraw, 0, Math.PI * 2);
        ctx.fill();

        // Convective cells on Red Giant / Supergiant stage
        if (p >= 66 && massId !== 'red-dwarf') {
          const cellAlpha = clamp01((p - 66) / 14) * 0.24;
          for (let c = 0; c < 6; c++) {
            const ang = c * 1.047 + (isCalm ? 0 : t * 0.18);
            const dist = rDraw * (0.32 + (c % 2) * 0.24);
            const sx = cx + Math.cos(ang) * dist;
            const sy = cy + Math.sin(ang) * dist;
            const cellGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rDraw * 0.28);
            cellGrad.addColorStop(0, `rgba(254, 240, 138, ${cellAlpha})`);
            cellGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
            ctx.fillStyle = cellGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, rDraw * 0.28, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 4. FINAL REMNANTS (>= 82%)
      if (p >= 82) {
        const remT = clamp01((p - 82) / 18);

        if (massId === 'red-dwarf') {
          // Quiet Helium White Dwarf
          const wdRadius = lerp(msRadius * 0.85, 11, remT);
          const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, wdRadius * 4.2);
          glow.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
          glow.addColorStop(0.35, 'rgba(125, 211, 252, 0.35)');
          glow.addColorStop(1, 'rgba(4, 7, 20, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, wdRadius * 4.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(cx, cy, wdRadius, 0, Math.PI * 2);
          ctx.fill();
        } else if (massId === 'sun-like') {
          // Expanding Planetary Nebula + White Dwarf core
          const shellR = lerp(minDim * 0.14, minDim * 0.42, remT);
          const nebAlpha = lerp(0.85, 0.65, remT);

          // Outer emerald/cyan shell
          const shellGrad = ctx.createRadialGradient(cx, cy, shellR * 0.45, cx, cy, shellR);
          shellGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
          shellGrad.addColorStop(0.62, `rgba(52, 211, 153, ${0.26 * nebAlpha})`);
          shellGrad.addColorStop(0.82, `rgba(56, 189, 248, ${0.48 * nebAlpha})`);
          shellGrad.addColorStop(0.95, `rgba(251, 113, 133, ${0.32 * nebAlpha})`);
          shellGrad.addColorStop(1, 'rgba(4, 7, 20, 0)');
          ctx.fillStyle = shellGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, shellR, 0, Math.PI * 2);
          ctx.fill();

          // Dual elliptical nebula lobes
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(isCalm ? 0.35 : 0.35 + t * 0.04);
          ctx.strokeStyle = `rgba(125, 211, 252, ${0.42 * nebAlpha})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, shellR * 0.92, shellR * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = `rgba(245, 196, 105, ${0.28 * nebAlpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, shellR * 0.6, shellR * 0.88, 0.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Glowing White Dwarf center
          const wdGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 36);
          wdGlow.addColorStop(0, '#ffffff');
          wdGlow.addColorStop(0.25, 'rgba(186, 230, 253, 0.85)');
          wdGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = wdGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, 36, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (massId === 'blue-giant') {
          // 82-89%: Supernova shockwave; 89-100%: Spinning Pulsar
          if (p < 89) {
            const snT = clamp01((p - 82) / 7);
            const waveR = lerp(minDim * 0.08, minDim * 0.46, snT);
            const flashAlpha = 1 - snT * 0.45;

            const flash = ctx.createRadialGradient(cx, cy, 2, cx, cy, waveR);
            flash.addColorStop(0, `rgba(255, 255, 255, ${0.95 * flashAlpha})`);
            flash.addColorStop(0.3, `rgba(125, 211, 252, ${0.65 * flashAlpha})`);
            flash.addColorStop(0.75, `rgba(251, 113, 133, ${0.42 * flashAlpha})`);
            flash.addColorStop(1, 'rgba(4, 7, 20, 0)');
            ctx.fillStyle = flash;
            ctx.beginPath();
            ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = `rgba(224, 242, 254, ${0.85 * (1 - snT * 0.3)})`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(cx, cy, waveR * 0.92, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            // Fading supernova remnant ring
            const remRingR = minDim * 0.42;
            const ringGrad = ctx.createRadialGradient(cx, cy, remRingR * 0.72, cx, cy, remRingR);
            ringGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            ringGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.14)');
            ringGrad.addColorStop(0.88, 'rgba(251, 113, 133, 0.18)');
            ringGrad.addColorStop(1, 'rgba(4, 7, 20, 0)');
            ctx.fillStyle = ringGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, remRingR, 0, Math.PI * 2);
            ctx.fill();

            // Twin magnetic pulsar beams sweeping rapidly
            const sweepAngle = isCalm ? -0.55 : t * 2.8;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(sweepAngle);

            for (const dir of [-1, 1]) {
              const beamLen = minDim * 0.44;
              const beamGrad = ctx.createLinearGradient(0, 0, 0, dir * beamLen);
              beamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
              beamGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.45)');
              beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
              ctx.fillStyle = beamGrad;
              ctx.beginPath();
              ctx.moveTo(-2, 0);
              ctx.lineTo(-22, dir * beamLen);
              ctx.lineTo(22, dir * beamLen);
              ctx.lineTo(2, 0);
              ctx.closePath();
              ctx.fill();
            }

            // Magnetic field dipole loops
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(24, 0, 24, 42, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(-24, 0, 24, 42, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            // Tiny super-dense Neutron Star core
            const nsGlow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 24);
            nsGlow.addColorStop(0, '#ffffff');
            nsGlow.addColorStop(0.35, 'rgba(125, 211, 252, 0.9)');
            nsGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = nsGlow;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // 25 M☉ Hypergiant -> Hypernova (82-88%) -> Black Hole (88-100%)
          if (p < 88) {
            const hnT = clamp01((p - 82) / 6);
            const waveR = lerp(minDim * 0.1, minDim * 0.48, hnT);
            const burst = ctx.createRadialGradient(cx, cy, 2, cx, cy, waveR);
            burst.addColorStop(0, '#ffffff');
            burst.addColorStop(0.28, `rgba(245, 196, 105, ${0.85 * (1 - hnT * 0.25)})`);
            burst.addColorStop(0.65, `rgba(251, 113, 133, ${0.55 * (1 - hnT * 0.35)})`);
            burst.addColorStop(1, 'rgba(4, 7, 20, 0)');
            ctx.fillStyle = burst;
            ctx.beginPath();
            ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const bhT = clamp01((p - 88) / 12);
            const bhRadius = lerp(minDim * 0.08, minDim * 0.115, bhT);

            // Outer relativistic halo
            const halo = ctx.createRadialGradient(cx, cy, bhRadius * 0.9, cx, cy, bhRadius * 3.2);
            halo.addColorStop(0, 'rgba(245, 196, 105, 0.62)');
            halo.addColorStop(0.35, 'rgba(251, 113, 133, 0.26)');
            halo.addColorStop(0.7, 'rgba(56, 189, 248, 0.08)');
            halo.addColorStop(1, 'rgba(4, 7, 20, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(cx, cy, bhRadius * 3.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-0.16);

            // Gravitationally lensed upper/lower warped back-disk arch
            ctx.strokeStyle = 'rgba(245, 196, 105, 0.72)';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.ellipse(0, -bhRadius * 0.18, bhRadius * 1.55, bhRadius * 1.15, 0, Math.PI, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, bhRadius * 0.16, bhRadius * 1.48, bhRadius * 1.05, 0, 0, Math.PI);
            ctx.stroke();

            // Back half of equatorial accretion disk
            const diskGradBack = ctx.createLinearGradient(-bhRadius * 2.9, 0, bhRadius * 2.9, 0);
            diskGradBack.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
            diskGradBack.addColorStop(0.35, 'rgba(245, 158, 11, 0.78)');
            diskGradBack.addColorStop(0.75, 'rgba(225, 29, 72, 0.55)');
            diskGradBack.addColorStop(1, 'rgba(136, 19, 55, 0.25)');
            ctx.strokeStyle = diskGradBack;
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.ellipse(0, 0, bhRadius * 2.75, bhRadius * 0.56, 0, Math.PI, Math.PI * 2);
            ctx.stroke();

            // Event Horizon black sphere
            ctx.fillStyle = '#02040b';
            ctx.beginPath();
            ctx.arc(0, 0, bhRadius, 0, Math.PI * 2);
            ctx.fill();

            // Razor-bright photon ring around event horizon
            ctx.strokeStyle = 'rgba(254, 243, 199, 0.92)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, bhRadius + 1.5, 0, Math.PI * 2);
            ctx.stroke();

            // Front half of accretion disk crossing over the shadow
            const diskGradFront = ctx.createLinearGradient(-bhRadius * 2.9, 0, bhRadius * 2.9, 0);
            diskGradFront.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
            diskGradFront.addColorStop(0.3, 'rgba(245, 196, 105, 0.92)');
            diskGradFront.addColorStop(0.7, 'rgba(251, 113, 133, 0.7)');
            diskGradFront.addColorStop(1, 'rgba(159, 18, 57, 0.35)');
            ctx.strokeStyle = diskGradFront;
            ctx.lineWidth = 11;
            ctx.beginPath();
            ctx.ellipse(0, 0, bhRadius * 2.75, bhRadius * 0.56, 0, 0, Math.PI);
            ctx.stroke();

            // Spiraling bright plasma streaks in disk
            for (let s = 0; s < 5; s++) {
              const phase = (isCalm ? 0.5 : t * 1.4) + s * 1.25;
              const startA = phase % (Math.PI * 2);
              ctx.strokeStyle = 'rgba(255, 251, 235, 0.55)';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.ellipse(0, 0, bhRadius * (1.8 + (s % 3) * 0.42), bhRadius * 0.42, 0, startA, startA + 0.55);
              ctx.stroke();
            }

            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const handleSelectMass = (massId: MassPresetId) => {
    setSelectedMassId(massId);
    onDiscover('star-lifecycle');
  };

  const handleStageJump = (stageIndex: number) => {
    setPlaying(false);
    setProgress(STAGE_ANCHORS[stageIndex]);
    onDiscover('star-lifecycle');
  };

  const handleScrub = (nextProgress: number) => {
    setPlaying(false);
    setProgress(nextProgress);
    onDiscover('star-lifecycle');
  };

  const handleTogglePlay = () => {
    if (progress >= 99.5) {
      setProgress(0);
    }
    setPlaying((v) => !v);
    onDiscover('star-lifecycle');
  };

  return (
    <section className="space-y-5" aria-label="Stellar Lifecycle Simulator">
      {/* Birth-Mass Selector Row (Buttons + Slider) */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#f5c469]">
              1 · Choose Birth Mass
            </p>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-white">
              Stellar Evolution Simulator
            </h2>
            <p className="mt-0.5 text-xs text-slate-300/90">
              A star’s birth mass decides its color, lifespan, and dramatic finale—from quiet white dwarfs to black holes.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:min-w-[340px]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MASS_TRACKS.map((track) => {
                const isSelected = track.id === selectedMassId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleSelectMass(track.id)}
                    aria-pressed={isSelected}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? 'border-[#f5c469]/60 bg-[#f5c469]/12 text-white shadow-sm'
                        : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:border-slate-500/70 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: track.accentHex }}
                      />
                      <span className="font-mono text-xs font-bold">{track.massLabel}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-300">{track.name}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 px-1">
              <span className="font-mono text-[10px] text-slate-400">0.3 M☉</span>
              <input
                type="range"
                min={0}
                max={MASS_TRACKS.length - 1}
                step={1}
                value={massIndex}
                onChange={(e) => handleSelectMass(MASS_TRACKS[Number(e.target.value)].id)}
                aria-label="Birth mass preset slider"
                className="h-1.5 w-full cursor-pointer accent-[#f5c469]"
              />
              <span className="font-mono text-[10px] text-slate-400">25 M☉</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Simulator Stage + Physics Explanation */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Canvas + Timeline Scrubber */}
        <div className="glass-card flex flex-col justify-between rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#38bdf8]">
                {activeTrack.massLabel} {activeTrack.name} · {activeStage.ageMarker}
              </span>
              <h3 className="font-display text-xl font-bold text-white">
                {activeStage.title}
              </h3>
            </div>
            <span className="glass-pill rounded-full px-3 py-1 font-mono text-xs text-[#f5c469]">
              {Math.round(progress)}% Life Progress
            </span>
          </div>

          {/* 60fps DPR Canvas */}
          <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-800/80 bg-[#020510] sm:h-80">
            <canvas
              ref={canvasRef}
              className="h-full w-full"
              aria-label={`Animated simulation of ${activeTrack.name} at stage ${activeStage.title}`}
            />

            {/* Subtle overlay badge on Black Hole / Pulsar */}
            {selectedMassId === 'hypergiant' && progress >= 88 && (
              <div className="glass-pill pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-full border-[#fb7185]/40 px-3 py-1 text-[11px] font-medium text-[#fda4af]">
                <Sparkles className="h-3.5 w-3.5 text-[#fb7185]" />
                Event Horizon &amp; Gravitational Lensing Active
              </div>
            )}
            {selectedMassId === 'blue-giant' && progress >= 89 && (
              <div className="glass-pill pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-full border-[#38bdf8]/40 px-3 py-1 text-[11px] font-medium text-[#7dd3fc]">
                <Sparkles className="h-3.5 w-3.5 text-[#38bdf8]" />
                Spinning Magnetic Pulsar Beams
              </div>
            )}
          </div>

          {/* Stage Timeline Pills */}
          <div className="mt-4 grid grid-cols-5 gap-1.5">
            {activeTrack.stages.map((st, idx) => {
              const isActive = idx === stageIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleStageJump(idx)}
                  className={`rounded-lg border px-1.5 py-2 text-center text-[11px] font-medium transition sm:px-2 ${
                    isActive
                      ? 'border-[#38bdf8]/70 bg-[#38bdf8]/15 text-white'
                      : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  <span className="block font-mono text-[9px] text-slate-400">0{idx + 1}</span>
                  <span className="block truncate">{st.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Play / Pause & Timeline Scrubber */}
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 px-3 py-2.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f5c469] text-[#040714] transition hover:bg-[#fbd485]"
              aria-label={playing ? 'Pause timeline' : 'Play timeline'}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
            </button>

            <div className="flex flex-1 flex-col gap-1">
              <div className="flex justify-between font-mono text-[10px] text-slate-400">
                <span>0% Birth</span>
                <span>50% Prime</span>
                <span>100% Remnant</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={0.5}
                value={progress}
                onChange={(e) => handleScrub(Number(e.target.value))}
                aria-label="Stellar evolution timeline scrubber"
                className="h-1.5 w-full cursor-pointer accent-[#38bdf8]"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setProgress(0);
              }}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/70 text-slate-300 transition hover:border-slate-500 hover:text-white"
              aria-label="Reset timeline to birth"
              title="Reset to 0%"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right: Gravity vs. Nuclear Fusion Explainer */}
        <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#f5c469]" />
                <h3 className="font-display text-base font-semibold text-white">
                  Gravity vs. Nuclear Fusion
                </h3>
              </div>
              <span className="rounded-full bg-[#38bdf8]/12 px-2.5 py-0.5 font-mono text-[11px] text-[#38bdf8]">
                {activeStage.forceBalanceLabel}
              </span>
            </div>

            {/* Force Tug-of-War Bars */}
            <div className="space-y-3 rounded-xl border border-slate-800/80 bg-slate-950/50 p-3.5">
              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-[#fb7185]">Inward Gravity Pull</span>
                  <span className="font-mono text-slate-300">{activeStage.gravityLevel}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#fb7185] to-[#f43f5e] transition-all duration-300"
                    style={{ width: `${activeStage.gravityLevel}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-[#f5c469]">Outward Fusion Pressure</span>
                  <span className="font-mono text-slate-300">{activeStage.fusionLevel}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#f5c469] to-[#38bdf8] transition-all duration-300"
                    style={{ width: `${activeStage.fusionLevel}%` }}
                  />
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-200">
              {activeStage.gravityVsFusion}
            </p>
          </div>

          {/* Star Track Specs */}
          <div className="grid grid-cols-1 gap-2.5 border-t border-slate-800/80 pt-4 sm:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Total Lifespan
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white">{activeTrack.lifespan}</p>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Peak Core Temperature
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#f5c469]">{activeTrack.coreTemp}</p>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Final Fate
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#34d399]">{activeTrack.remnantBadge}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
