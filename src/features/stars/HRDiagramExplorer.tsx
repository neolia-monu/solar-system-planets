import { useMemo, useState } from 'react';
import { Compass, Info, Ruler, Thermometer } from 'lucide-react';
import { HR_STARS } from '../../data/starsAndSky';
import type { StarData } from '../../types/cosmos';

export interface HRDiagramExplorerProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
}

const SVG_W = 760;
const SVG_H = 500;
const PAD = { top: 46, right: 34, bottom: 58, left: 66 };
const PLOT_W = SVG_W - PAD.left - PAD.right;
const PLOT_H = SVG_H - PAD.top - PAD.bottom;

const TEMP_MIN = 2600;
const TEMP_MAX = 32000;
const LOG_L_MIN = -4;
const LOG_L_MAX = 6;

const TEMP_TICKS = [30000, 15000, 10000, 6000, 3000];
const SPECTRAL_TICKS: { label: string; tempK: number; color: string }[] = [
  { label: 'O', tempK: 30000, color: '#93c5fd' },
  { label: 'B', tempK: 18000, color: '#7dd3fc' },
  { label: 'A', tempK: 9500, color: '#e0f2fe' },
  { label: 'F', tempK: 6800, color: '#fef9c3' },
  { label: 'G', tempK: 5700, color: '#fde047' },
  { label: 'K', tempK: 4400, color: '#fdba74' },
  { label: 'M', tempK: 3100, color: '#fb7185' },
];
const LUM_EXPONENTS = [-4, -2, 0, 2, 4, 6];

const LABEL_OFFSETS: Record<string, { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }> = {
  sun: { dx: 11, dy: 4, anchor: 'start' },
  'sirius-a': { dx: -11, dy: 12, anchor: 'end' },
  vega: { dx: 11, dy: -8, anchor: 'start' },
  'sirius-b': { dx: 11, dy: 4, anchor: 'start' },
  betelgeuse: { dx: 12, dy: -8, anchor: 'start' },
  antares: { dx: -12, dy: 12, anchor: 'end' },
  rigel: { dx: -12, dy: 4, anchor: 'end' },
  deneb: { dx: 12, dy: -6, anchor: 'start' },
  polaris: { dx: 11, dy: 4, anchor: 'start' },
  arcturus: { dx: 11, dy: 10, anchor: 'start' },
  aldebaran: { dx: 11, dy: -8, anchor: 'start' },
  'proxima-centauri': { dx: -10, dy: -9, anchor: 'end' },
};

function tempToX(tempK: number): number {
  const minLog = Math.log10(TEMP_MIN);
  const maxLog = Math.log10(TEMP_MAX);
  const norm = (maxLog - Math.log10(tempK)) / (maxLog - minLog);
  return PAD.left + Math.max(0, Math.min(1, norm)) * PLOT_W;
}

function lumToY(luminositySolar: number): number {
  const logL = Math.log10(Math.max(1e-4, luminositySolar));
  const norm = (logL - LOG_L_MIN) / (LOG_L_MAX - LOG_L_MIN);
  return PAD.top + (1 - Math.max(0, Math.min(1, norm))) * PLOT_H;
}

function starVisualRadius(star: StarData): number {
  if (star.stage === 'White Dwarf') return 5;
  if (star.stage === 'Red Supergiant' || star.stage === 'Blue Supergiant') return 10;
  if (star.stage === 'Red Giant') return 8;
  return 6.5;
}

function formatLuminosity(lum: number): string {
  if (lum >= 1000) return `${lum.toLocaleString()} L☉`;
  if (lum >= 1) return `${lum} L☉`;
  return `${lum} L☉`;
}

function formatDistance(ly: number): string {
  if (ly < 0.001) return '8.3 light-minutes (0.000016 ly)';
  return `${ly.toLocaleString()} light-years`;
}

function getColorPhysicsExplanation(star: StarData): {
  headline: string;
  body: string;
} {
  if (star.tempK >= 10000) {
    return {
      headline: `Why ${star.name} glows icy blue-white (${star.tempK.toLocaleString()} K)`,
      body: 'Hotter objects emit higher-energy, shorter-wavelength photons (Wien’s Law). At over 10,000 K, peak light shifts into blue and ultraviolet—just like the hottest blue base of a blowtorch flame is far hotter than a red ember.',
    };
  }
  if (star.tempK >= 5200) {
    return {
      headline: `Why ${star.name} shines golden-white (${star.tempK.toLocaleString()} K)`,
      body: 'Around 5,500–6,000 K, thermal radiation peaks right near the middle of the visible rainbow. Combining green, yellow, blue, and red wavelengths evenly makes our Sun appear brilliant white-gold.',
    };
  }
  return {
    headline: `Why ${star.name} glows amber-red (${star.tempK.toLocaleString()} K)`,
    body: 'Counter-intuitively in astronomy, red stars are the coolest! Because their surfaces sit near 3,000–4,300 K, atoms vibrate with less energy and radiate longer, lower-energy red and infrared wavelengths.',
  };
}

export function HRDiagramExplorer({ onDiscover, calmMotion }: HRDiagramExplorerProps) {
  const [selectedId, setSelectedId] = useState<string>('sun');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<string>('all');

  const activeStar = useMemo(() => {
    const id = hoveredId ?? selectedId;
    return HR_STARS.find((s) => s.id === id) ?? HR_STARS[0];
  }, [hoveredId, selectedId]);

  const handleSelectStar = (star: StarData) => {
    setSelectedId(star.id);
    onDiscover('hr-diagram');
  };

  const handleHoverStar = (star: StarData) => {
    setHoveredId(star.id);
    onDiscover('hr-diagram');
  };

  // Main Sequence guide curve points
  const mainSeqPath = useMemo(() => {
    const pts: [number, number][] = [
      [tempToX(28000), lumToY(45000)],
      [tempToX(15000), lumToY(700)],
      [tempToX(9500), lumToY(32)],
      [tempToX(5800), lumToY(1)],
      [tempToX(4200), lumToY(0.12)],
      [tempToX(3000), lumToY(0.002)],
    ];
    return `M ${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L ')}`;
  }, []);

  const colorPhysics = getColorPhysicsExplanation(activeStar);

  return (
    <section className="space-y-5" aria-label="Hertzsprung-Russell Diagram Explorer">
      {/* Header & Quick Filter */}
      <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#38bdf8]">
            2 · Stellar Classification Map
          </p>
          <h2 className="mt-0.5 font-display text-lg font-semibold text-white">
            Hertzsprung–Russell (H-R) Diagram
          </h2>
          <p className="mt-0.5 text-xs text-slate-300/90">
            Hot blue stars sit on the left (`30,000 K`), cool red stars on the right (`3,000 K`), and brighter stars climb higher.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All 12 Stars' },
            { id: 'Main Sequence', label: 'Main Sequence' },
            { id: 'Red Giant', label: 'Giants' },
            { id: 'Supergiant', label: 'Supergiants' },
            { id: 'White Dwarf', label: 'White Dwarfs' },
          ].map((f) => {
            const active = stageFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStageFilter(f.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-white'
                    : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: SVG H-R Plot + Star Inspector */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Interactive SVG Diagram */}
        <div className="glass-card rounded-2xl p-3 sm:p-5 lg:col-span-8">
          <div className="w-full overflow-hidden rounded-xl border border-slate-800/80 bg-[#020510]">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="h-auto w-full select-none"
              role="img"
              aria-label="Interactive Hertzsprung-Russell diagram plotting 12 stars by surface temperature and luminosity"
            >
              <defs>
                <linearGradient id="hr-temp-strip" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
                  <stop offset="45%" stopColor="#f8fafc" stopOpacity="0.7" />
                  <stop offset="68%" stopColor="#fde047" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#fb7185" stopOpacity="0.85" />
                </linearGradient>

                <radialGradient id="hr-supergiants" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fb7185" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#fb7185" stopOpacity="0.02" />
                </radialGradient>

                <radialGradient id="hr-giants" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fdba74" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#fdba74" stopOpacity="0.02" />
                </radialGradient>

                <radialGradient id="hr-dwarfs" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.02" />
                </radialGradient>
              </defs>

              {/* Grid lines */}
              {LUM_EXPONENTS.map((exp) => {
                const y = lumToY(Math.pow(10, exp));
                return (
                  <g key={`lum-${exp}`}>
                    <line
                      x1={PAD.left}
                      y1={y}
                      x2={SVG_W - PAD.right}
                      y2={y}
                      stroke="rgba(148,163,184,0.12)"
                      strokeDasharray={exp === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={PAD.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {exp === 0 ? '1' : `10^${exp}`}
                    </text>
                  </g>
                );
              })}

              {TEMP_TICKS.map((tk) => {
                const x = tempToX(tk);
                return (
                  <g key={`temp-${tk}`}>
                    <line
                      x1={x}
                      y1={PAD.top}
                      x2={x}
                      y2={SVG_H - PAD.bottom}
                      stroke="rgba(148,163,184,0.12)"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={x}
                      y={SVG_H - PAD.bottom + 20}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tk.toLocaleString()} K
                    </text>
                  </g>
                );
              })}

              {/* Top Spectral Class Scale */}
              {SPECTRAL_TICKS.map((sp) => (
                <text
                  key={sp.label}
                  x={tempToX(sp.tempK)}
                  y={PAD.top - 16}
                  textAnchor="middle"
                  fill={sp.color}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Space Grotesk, sans-serif"
                >
                  {sp.label}
                </text>
              ))}

              {/* Temperature color bar along bottom axis */}
              <rect
                x={PAD.left}
                y={SVG_H - PAD.bottom}
                width={PLOT_W}
                height={3.5}
                rx={2}
                fill="url(#hr-temp-strip)"
              />

              {/* Labeled Stellar Regions */}
              {/* Supergiants */}
              <ellipse
                cx={tempToX(6000)}
                cy={lumToY(120000)}
                rx={225}
                ry={38}
                fill="url(#hr-supergiants)"
                stroke="rgba(251,113,133,0.28)"
                strokeDasharray="5 4"
              />
              <text
                x={tempToX(6000)}
                y={lumToY(450000)}
                textAnchor="middle"
                fill="rgba(253,164,175,0.85)"
                fontSize="11"
                fontWeight="600"
                fontFamily="Space Grotesk, sans-serif"
              >
                SUPERGIANTS
              </text>

              {/* Giants */}
              <ellipse
                cx={tempToX(4100)}
                cy={lumToY(240)}
                rx={76}
                ry={34}
                fill="url(#hr-giants)"
                stroke="rgba(253,186,116,0.32)"
                strokeDasharray="5 4"
              />
              <text
                x={tempToX(4100)}
                y={lumToY(1100)}
                textAnchor="middle"
                fill="rgba(253,186,116,0.9)"
                fontSize="11"
                fontWeight="600"
                fontFamily="Space Grotesk, sans-serif"
              >
                GIANTS
              </text>

              {/* Main Sequence Band */}
              <path
                d={mainSeqPath}
                fill="none"
                stroke="rgba(56,189,248,0.14)"
                strokeWidth="44"
                strokeLinecap="round"
              />
              <path
                d={mainSeqPath}
                fill="none"
                stroke="rgba(148,163,184,0.24)"
                strokeWidth="1.5"
                strokeDasharray="6 5"
              />
              <text
                x={tempToX(7400)}
                y={lumToY(10) - 18}
                transform={`rotate(27 ${tempToX(7400)} ${lumToY(10) - 18})`}
                textAnchor="middle"
                fill="rgba(186,230,253,0.75)"
                fontSize="11"
                fontWeight="600"
                fontFamily="Space Grotesk, sans-serif"
              >
                MAIN SEQUENCE
              </text>

              {/* White Dwarfs */}
              <ellipse
                cx={tempToX(19500)}
                cy={lumToY(0.035)}
                rx={82}
                ry={36}
                fill="url(#hr-dwarfs)"
                stroke="rgba(125,211,252,0.32)"
                strokeDasharray="5 4"
              />
              <text
                x={tempToX(19500)}
                y={lumToY(0.0028)}
                textAnchor="middle"
                fill="rgba(125,211,252,0.88)"
                fontSize="11"
                fontWeight="600"
                fontFamily="Space Grotesk, sans-serif"
              >
                WHITE DWARFS
              </text>

              {/* Axis Titles */}
              <text
                x={PAD.left + PLOT_W / 2}
                y={SVG_H - 12}
                textAnchor="middle"
                fill="#cbd5e1"
                fontSize="12"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                Surface Temperature (K) · Hot Blue ← → Cool Red
              </text>
              <text
                x={18}
                y={PAD.top + PLOT_H / 2}
                textAnchor="middle"
                transform={`rotate(-90 18 ${PAD.top + PLOT_H / 2})`}
                fill="#cbd5e1"
                fontSize="12"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                Luminosity (Solar Units, L☉)
              </text>

              {/* Plot All 12 Stars */}
              {HR_STARS.map((star) => {
                const x = tempToX(star.tempK);
                const y = lumToY(star.luminositySolar);
                const r = starVisualRadius(star);
                const isSelected = activeStar.id === star.id;
                const matchesFilter =
                  stageFilter === 'all' ||
                  (stageFilter === 'Supergiant'
                    ? star.stage.includes('Supergiant')
                    : star.stage === stageFilter);
                const offset = LABEL_OFFSETS[star.id] ?? { dx: 10, dy: 4, anchor: 'start' };

                return (
                  <g
                    key={star.id}
                    className="cursor-pointer"
                    opacity={matchesFilter ? 1 : 0.22}
                    onClick={() => handleSelectStar(star)}
                    onMouseEnter={() => handleHoverStar(star)}
                    onMouseLeave={() => setHoveredId(null)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${star.name}, ${star.stage}, ${star.tempK} Kelvin`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectStar(star);
                      }
                    }}
                  >
                    {/* Invisible generous hit target */}
                    <circle cx={x} cy={y} r={18} fill="transparent" />

                    {/* Selection Halo */}
                    {isSelected && (
                      <circle
                        cx={x}
                        cy={y}
                        r={r + 8}
                        fill="none"
                        stroke="#f5c469"
                        strokeWidth="1.8"
                        strokeDasharray={calmMotion ? undefined : '4 3'}
                      />
                    )}

                    {/* Outer glow */}
                    <circle
                      cx={x}
                      cy={y}
                      r={r * 2.1}
                      fill={star.colorHex}
                      opacity={isSelected ? 0.34 : 0.16}
                    />

                    {/* Star body */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isSelected ? r + 1.5 : r}
                      fill={star.colorHex}
                      stroke={isSelected ? '#ffffff' : 'rgba(15,23,42,0.7)'}
                      strokeWidth={isSelected ? 2 : 1.2}
                    />

                    {/* Star Label */}
                    <text
                      x={x + offset.dx}
                      y={y + offset.dy}
                      textAnchor={offset.anchor}
                      fill={isSelected ? '#ffffff' : '#cbd5e1'}
                      fontSize={isSelected ? '12' : '11'}
                      fontWeight={isSelected ? '700' : '500'}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {star.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Star & Color Physics Inspector */}
        <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5 lg:col-span-4">
          <div className="space-y-4">
            {/* Selected Star Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-3.5">
              <div className="flex items-center gap-3">
                <div
                  className="h-10 w-10 shrink-0 rounded-full border border-white/30"
                  style={{
                    backgroundColor: activeStar.colorHex,
                    boxShadow: `0 0 22px ${activeStar.colorHex}80`,
                  }}
                />
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {activeStar.name}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {activeStar.stage} · {activeStar.constellation}
                  </p>
                </div>
              </div>
              <span className="glass-pill rounded-lg px-2.5 py-1 font-mono text-xs font-bold text-[#f5c469]">
                {activeStar.spectralClass}
              </span>
            </div>

            {/* Key Stats Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-slate-400">
                  <Thermometer className="h-3 w-3 text-[#38bdf8]" />
                  Surface Temp
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  {activeStar.tempK.toLocaleString()} K
                </p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-slate-400">
                  <Info className="h-3 w-3 text-[#f5c469]" />
                  Luminosity
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  {formatLuminosity(activeStar.luminositySolar)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-slate-400">
                  <Ruler className="h-3 w-3 text-[#34d399]" />
                  Radius vs Sun
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-white">
                  {activeStar.radiusSolar} R☉
                </p>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
                <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-slate-400">
                  <Compass className="h-3 w-3 text-[#fb7185]" />
                  Distance
                </p>
                <p className="mt-1 text-xs font-semibold text-white">
                  {formatDistance(activeStar.distanceLy)}
                </p>
              </div>
            </div>

            {/* Color Physics Explanation */}
            <div className="rounded-xl border border-[#38bdf8]/25 bg-[#38bdf8]/8 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#38bdf8]">
                Color &amp; Temperature Physics
              </p>
              <p className="mt-1 text-xs font-semibold text-white">{colorPhysics.headline}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {colorPhysics.body}
              </p>
            </div>

            {/* Fun Fact */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#f5c469]">
                Observatory Note
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {activeStar.funFact}
              </p>
            </div>
          </div>

          {/* Quick Star Picker Pills */}
          <div className="border-t border-slate-800/80 pt-3">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Jump to Catalog Star
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HR_STARS.map((star) => {
                const active = star.id === activeStar.id;
                return (
                  <button
                    key={star.id}
                    type="button"
                    onClick={() => handleSelectStar(star)}
                    className={`rounded-md border px-2 py-1 text-[11px] transition ${
                      active
                        ? 'border-[#f5c469]/60 bg-[#f5c469]/15 font-semibold text-white'
                        : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    {star.name}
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
