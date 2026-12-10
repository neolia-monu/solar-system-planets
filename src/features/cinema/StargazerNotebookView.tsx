import {
  ArrowRight,
  Compass,
  Eye,
  ExternalLink,
  History,
  MoonStar,
  Ruler,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import type { FeatureViewProps, WorldTab } from '../../types/cosmos';

interface ScaleReference {
  id: string;
  label: string;
  objectName: string;
  sunDiameterCm: number;
  note: string;
}

const SCALE_REFERENCES: ScaleReference[] = [
  {
    id: 'basketball',
    label: 'Sun = Basketball',
    objectName: 'Basketball (24 cm)',
    sunDiameterCm: 24,
    note: 'Walk across a neighborhood street or park field to pace out the inner worlds.',
  },
  {
    id: 'soccer',
    label: 'Sun = Soccer Ball',
    objectName: 'Size 5 Soccer Ball (22 cm)',
    sunDiameterCm: 22,
    note: 'Earth shrinks to a 2 mm grain of sand 24 meters away from the penalty spot.',
  },
  {
    id: 'grapefruit',
    label: 'Sun = Grapefruit',
    objectName: 'Grapefruit (10 cm)',
    sunDiameterCm: 10,
    note: 'Compact enough to walk all the way out to Neptune in just a few hundred meters.',
  },
  {
    id: 'beachball',
    label: 'Sun = Beach Ball',
    objectName: 'Beach Ball (50 cm)',
    sunDiameterCm: 50,
    note: 'At half a meter wide, Earth is finally big enough to hold between two fingers (4.6 mm)!',
  },
];

interface ScaledPlanetRow {
  name: string;
  au: number;
  realDiameterKm: number;
  color: string;
}

const SUN_REAL_DIAMETER_KM = 1_392_700;
const AU_IN_SOLAR_DIAMETERS = 149_597_870 / SUN_REAL_DIAMETER_KM; // ~107.416

const SCALED_PLANETS: ScaledPlanetRow[] = [
  { name: 'Mercury', au: 0.39, realDiameterKm: 4_879, color: '#94a3b8' },
  { name: 'Venus', au: 0.72, realDiameterKm: 12_104, color: '#fcd34d' },
  { name: 'Earth', au: 1.0, realDiameterKm: 12_742, color: '#38bdf8' },
  { name: 'Mars', au: 1.52, realDiameterKm: 6_779, color: '#fb7185' },
  { name: 'Jupiter', au: 5.2, realDiameterKm: 139_820, color: '#fdba74' },
  { name: 'Saturn', au: 9.58, realDiameterKm: 116_460, color: '#fde68a' },
  { name: 'Uranus', au: 19.2, realDiameterKm: 50_724, color: '#67e8f9' },
  { name: 'Neptune', au: 30.05, realDiameterKm: 49_244, color: '#60a5fa' },
];

function sizeComparisonLabel(mm: number): string {
  if (mm < 1.2) return 'pinhead / poppy seed';
  if (mm < 3.0) return 'peppercorn / mustard seed';
  if (mm < 6.0) return 'small lentil';
  if (mm < 11.0) return 'green pea';
  if (mm < 22.0) return 'blueberry / hazelnut';
  if (mm < 36.0) return 'grape / marble';
  return 'ping-pong / golf ball';
}

interface TimeMachineTarget {
  id: string;
  name: string;
  lightTravelLabel: string;
  distanceLabel: string;
  skyNote: string;
  earthSnapshotTitle: string;
  earthSnapshotBody: string;
  accentColor: string;
}

const TIME_MACHINE_TARGETS: TimeMachineTarget[] = [
  {
    id: 'moon',
    name: 'The Moon',
    lightTravelLabel: '1.3 seconds',
    distanceLabel: '384,400 km',
    skyNote: 'Brightest object in the night sky; visible even from city centers.',
    earthSnapshotTitle: 'Just one heartbeat ago',
    earthSnapshotBody:
      'The moonlight touching your retina reflected off lunar dust roughly one breath ago—so fast you can practically watch the Moon in real time.',
    accentColor: '#e2e8f0',
  },
  {
    id: 'sun',
    name: 'The Sun',
    lightTravelLabel: '8.3 minutes',
    distanceLabel: '150 million km (1 AU)',
    skyNote: 'Never look directly at the Sun; enjoy its reflected glow on evening clouds and moons.',
    earthSnapshotTitle: 'Eight minutes in the past',
    earthSnapshotBody:
      'That sunlight left the solar photosphere while you were still brewing tea or stepping out the door—every sunset shows the Sun where it stood 8 minutes earlier.',
    accentColor: '#f5c469',
  },
  {
    id: 'sirius',
    name: 'Sirius',
    lightTravelLabel: '8.6 years',
    distanceLabel: '8.6 light-years',
    skyNote: 'The brightest star in Earth’s night sky—follow Orion’s Belt downward to the left.',
    earthSnapshotTitle: 'Nearly a decade back',
    earthSnapshotBody:
      'The crisp blue-white photons arriving from Sirius tonight started crossing interstellar space almost nine years ago—around the time today’s elementary students were toddlers.',
    accentColor: '#7dd3fc',
  },
  {
    id: 'orion-nebula',
    name: 'Orion Nebula (M42)',
    lightTravelLabel: '1,344 years',
    distanceLabel: '1,344 light-years',
    skyNote: 'Look just below Orion’s Belt for a soft, misty "star" in his sword—even naked eyes can spot it under dark skies.',
    earthSnapshotTitle: 'Roughly 680 CE',
    earthSnapshotBody:
      'When this stellar-nursery glow departed Orion, Tang Dynasty poets were writing in Chang’an, Mayan cities flourished across Mesoamerica, and telescopes had not been invented for another 900 years.',
    accentColor: '#fb7185',
  },
  {
    id: 'andromeda',
    name: 'Andromeda Galaxy (M31)',
    lightTravelLabel: '2.5 million years',
    distanceLabel: '2.5 million light-years',
    skyNote: 'The farthest object visible to the unaided human eye—a faint oval smudge above the Great Square of Pegasus.',
    earthSnapshotTitle: 'Dawn of the Ice Ages',
    earthSnapshotBody:
      'Combined light from a trillion stars left Andromeda 2.5 million years ago, when early hominins were first shaping stone tools in East Africa and glaciers crept across the northern continents.',
    accentColor: '#a78bfa',
  },
];

interface CuriositySuggestion {
  title: string;
  invitation: string;
  labLabel: string;
  tab: WorldTab;
  focusId?: string;
}

const CURIOSITY_IDEAS: CuriositySuggestion[] = [
  {
    title: 'Watch Mars and Earth swap sunset colors',
    invitation:
      'Next time the evening horizon turns coral, compare how Earth’s nitrogen molecules and Mars’s iron-oxide dust bend light in opposite ways.',
    labLabel: 'Open Sky Theory Lab',
    tab: 'sky-theory',
    focusId: 'mars-sky',
  },
  {
    title: 'Check tonight’s Moon phase before stepping outside',
    invitation:
      'Crescents hang low near dusk, First Quarter rides high at sunset, and shadows along the crater terminator look sharpest with binoculars.',
    labLabel: 'Open Moons & Eclipses',
    tab: 'moons',
    focusId: 'phases',
  },
  {
    title: 'Compare star temperatures by color tonight',
    invitation:
      'Spot warm ruby Betelgeuse (~3,500 K) across from icy-blue Rigel (~12,100 K) in Orion—starlight color is a direct cosmic thermometer.',
    labLabel: 'Open Stars & Constellations',
    tab: 'stars',
    focusId: 'orion',
  },
  {
    title: 'Replay the 8-minute photon sprint',
    invitation:
      'Want a relaxing 36-second refresher before heading outside? Sit back with a narrated or captioned reel in Cosmic Cinema.',
    labLabel: 'Open Cosmic Cinema',
    tab: 'cinema',
    focusId: 'photon-journey',
  },
];

const EXTERNAL_RESOURCES = [
  {
    name: 'NASA Eyes on the Solar System',
    url: 'https://eyes.nasa.gov/apps/solar-system/',
    description:
      'Real-time 3D positions of planets, moons, asteroids, and active NASA spacecraft.',
    badge: 'Interactive 3D',
  },
  {
    name: 'James Webb Telescope Gallery',
    url: 'https://webbtelescope.org/images',
    description:
      'High-resolution infrared views of star-forming nebulae, exoplanet spectra, and deep galaxies.',
    badge: 'Deep Space',
  },
  {
    name: 'Stellarium Web Planetarium',
    url: 'https://stellarium-web.org/',
    description:
      'Check exactly which constellations and planets are above your local horizon tonight.',
    badge: 'Sky Map',
  },
];

export function StargazerNotebookView({
  onDiscover,
  onNavigate,
}: FeatureViewProps) {
  const [selectedScaleId, setSelectedScaleId] = useState<string>('basketball');
  const [selectedTimeId, setSelectedTimeId] = useState<string>('andromeda');
  const [skyLandmarkTab, setSkyLandmarkTab] = useState<'orion' | 'dipper'>(
    'orion',
  );
  const [guideBookmarked, setGuideBookmarked] = useState(false);

  const scaleRef =
    SCALE_REFERENCES.find((s) => s.id === selectedScaleId) ??
    SCALE_REFERENCES[0];
  const timeTarget =
    TIME_MACHINE_TARGETS.find((t) => t.id === selectedTimeId) ??
    TIME_MACHINE_TARGETS[0];

  const markExplored = () => {
    setGuideBookmarked(true);
    onDiscover('stargazer-guide');
  };

  return (
    <div className="space-y-8">
      {/* Warm Zero-Pressure Welcome Banner */}
      <section className="glass-card rounded-2xl border border-[#34d399]/25 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#34d399]/35 bg-[#34d399]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#34d399]">
              <MoonStar className="h-3.5 w-3.5" />
              Zero-Pressure Field Companion
            </div>
            <h2 className="mt-2.5 font-display text-xl font-bold text-white sm:text-2xl">
              Step outside whenever the sky clears
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-300">
              No checklists, no quizzes, and no telescope required. Pick up one
              small idea—or simply step onto a porch for five quiet minutes and
              let ancient starlight reach you.
            </p>
          </div>

          <button
            type="button"
            onClick={markExplored}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
              guideBookmarked
                ? 'border-[#34d399]/50 bg-[#34d399]/15 text-[#34d399]'
                : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-[#34d399]/50 hover:text-[#34d399]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            {guideBookmarked
              ? 'Field Guide Stamp Saved'
              : 'Collect Backyard Observer Stamp'}
          </button>
        </div>
      </section>

      {/* Section 1: Go Outside Tonight (Zero Telescope Needed) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5 text-[#38bdf8]" />
          <h3 className="font-display text-lg font-bold text-white">
            Go Outside Tonight (Zero Telescope Needed)
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Card 1: Dark Adaptation & Red Light */}
          <article className="glass-card glass-card-hover flex flex-col justify-between rounded-2xl p-5">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#fb7185]">
                01 · Eye Biology
              </span>
              <h4 className="mt-1.5 font-display text-base font-bold text-white">
                20-Minute Dark Adaptation &amp; Red Light
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Your retina builds a light-sensitive pigment called{' '}
                <strong className="text-white">rhodopsin</strong> in darkness.
                After 5 minutes you notice bright stars; after{' '}
                <strong className="text-[#f5c469]">20–25 minutes</strong>, the
                faint Milky Way band and star clusters quietly emerge.
              </p>
            </div>
            <div className="mt-4 rounded-xl border border-rose-500/25 bg-rose-950/25 p-3 text-xs leading-relaxed text-rose-200">
              <strong>Red-light tip:</strong> One glance at a bright white phone
              screen resets rhodopsin in seconds. Dim your screen or use a red
              screen filter to keep your night vision intact.
            </div>
          </article>

          {/* Card 2: Steady Planets vs Twinkling Stars */}
          <article className="glass-card glass-card-hover flex flex-col justify-between rounded-2xl p-5">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
                02 · Atmospheric Clue
              </span>
              <h4 className="mt-1.5 font-display text-base font-bold text-white">
                Spot Steady Planets vs. Twinkling Stars
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Distant stars are pinpoint dots—moving pockets of warm and cool
                air bend their tiny beams back and forth, making them{' '}
                <strong className="text-white">twinkle (scintillate)</strong>.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Nearby planets like Venus, Jupiter, Mars, and Saturn have tiny
                yet finite disks, so turbulent air cells cancel out—letting them
                shine with a{' '}
                <strong className="text-[#38bdf8]">calm, steady glow</strong>.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-mono">
              <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[#fde68a]">
                Venus: Brilliant white
              </span>
              <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[#fb7185]">
                Mars: Steady amber-red
              </span>
              <span className="rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-[#fdba74]">
                Jupiter: Cream-gold
              </span>
            </div>
          </article>

          {/* Card 3: Star-Hopping Orion & Big Dipper -> Polaris */}
          <article className="glass-card glass-card-hover flex flex-col justify-between rounded-2xl p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#34d399]">
                  03 · Sky Signposts
                </span>
                <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/80 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setSkyLandmarkTab('orion');
                      markExplored();
                    }}
                    className={`rounded-md px-2 py-0.5 font-medium transition ${
                      skyLandmarkTab === 'orion'
                        ? 'bg-[#34d399]/20 text-[#34d399]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Orion’s Belt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSkyLandmarkTab('dipper');
                      markExplored();
                    }}
                    className={`rounded-md px-2 py-0.5 font-medium transition ${
                      skyLandmarkTab === 'dipper'
                        ? 'bg-[#34d399]/20 text-[#34d399]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Big Dipper → Polaris
                  </button>
                </div>
              </div>

              {skyLandmarkTab === 'orion' ? (
                <>
                  <h4 className="mt-2 font-display text-base font-bold text-white">
                    Orion’s Belt Signpost
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                    Spot three evenly spaced stars in a crisp diagonal line.
                    Extend the line down-left to blazing{' '}
                    <strong className="text-[#7dd3fc]">Sirius</strong>, or
                    up-right past orange Aldebaran to the misty{' '}
                    <strong className="text-[#bae6fd]">Pleiades</strong> cluster.
                  </p>
                </>
              ) : (
                <>
                  <h4 className="mt-2 font-display text-base font-bold text-white">
                    Big Dipper → North Star (Polaris)
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                    Find the Big Dipper’s four-star bowl and three-star handle.
                    Draw a straight line through the two outer bowl stars (Merak
                    → Dubhe) and extend{' '}
                    <strong className="text-[#f5c469]">5× their spacing</strong>{' '}
                    straight to Polaris.
                  </p>
                </>
              )}
            </div>

            {/* Clean inline star-hopping diagram */}
            <svg
              viewBox="0 0 280 112"
              className="mt-3 w-full rounded-xl border border-slate-800/90 bg-[#040714]"
              aria-label={
                skyLandmarkTab === 'orion'
                  ? 'Star hopping diagram from Orion Belt to Sirius and Pleiades'
                  : 'Star hopping diagram from Big Dipper bowl to Polaris'
              }
            >
              {skyLandmarkTab === 'orion' ? (
                <>
                  <line
                    x1="46"
                    y1="24"
                    x2="232"
                    y2="88"
                    stroke="#38bdf8"
                    strokeDasharray="4 4"
                    strokeOpacity="0.6"
                  />
                  {/* Belt stars */}
                  <circle cx="122" cy="50" r="3.5" fill="#e0f2fe" />
                  <circle cx="138" cy="56" r="3.8" fill="#e0f2fe" />
                  <circle cx="154" cy="61" r="3.5" fill="#e0f2fe" />
                  <text x="138" y="40" textAnchor="middle" fill="#94a3b8" fontSize="9">
                    Orion’s Belt
                  </text>
                  {/* Pleiades */}
                  <circle cx="46" cy="24" r="2.2" fill="#bae6fd" />
                  <circle cx="52" cy="21" r="1.8" fill="#bae6fd" />
                  <circle cx="49" cy="28" r="1.8" fill="#bae6fd" />
                  <text x="48" y="15" textAnchor="middle" fill="#bae6fd" fontSize="9">
                    Pleiades
                  </text>
                  {/* Sirius */}
                  <circle cx="232" cy="88" r="5" fill="#7dd3fc" />
                  <text x="232" y="104" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="600">
                    Sirius
                  </text>
                </>
              ) : (
                <>
                  {/* Big Dipper outline */}
                  <polyline
                    points="30,68 58,58 84,64 106,54 114,82 148,79 144,50 106,54"
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="1.2"
                  />
                  {/* Pointer arrow from Merak (148,79) -> Dubhe (144,50) -> Polaris (228,26) */}
                  <line
                    x1="148"
                    y1="79"
                    x2="226"
                    y2="28"
                    stroke="#f5c469"
                    strokeDasharray="4 4"
                    strokeWidth="1.4"
                  />
                  {[
                    [30, 68],
                    [58, 58],
                    [84, 64],
                    [106, 54],
                    [114, 82],
                    [148, 79],
                    [144, 50],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="2.8" fill="#e2e8f0" />
                  ))}
                  <circle cx="228" cy="26" r="4.5" fill="#f5c469" />
                  <text x="228" y="16" textAnchor="middle" fill="#f5c469" fontSize="10" fontWeight="600">
                    Polaris
                  </text>
                  <text x="80" y="98" textAnchor="middle" fill="#94a3b8" fontSize="9">
                    Big Dipper (5× pointer spacing)
                  </text>
                </>
              )}
            </svg>
          </article>
        </div>
      </section>

      {/* Section 2: Pocket Solar System Scale Analogy */}
      <section className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-800/70 pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Ruler className="h-5 w-5 text-[#f5c469]" />
              <h3 className="font-display text-lg font-bold text-white">
                Pocket Solar System Scale Analogy
              </h3>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Choose an everyday object to represent the Sun—and see how tiny
              each world becomes and how far you would walk to reach it.
            </p>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Choose Sun scale object"
          >
            {SCALE_REFERENCES.map((refObj) => {
              const active = refObj.id === scaleRef.id;
              return (
                <button
                  key={refObj.id}
                  type="button"
                  onClick={() => {
                    setSelectedScaleId(refObj.id);
                    markExplored();
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-[#f5c469]/60 bg-[#f5c469]/15 text-[#f5c469]'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {refObj.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f5c469]/25 bg-[#060b1c]/80 px-4 py-3 text-xs text-slate-200">
          <span>
            <strong className="text-[#f5c469]">{scaleRef.objectName}</strong> at
            step 0 · {scaleRef.note}
          </span>
          <span className="font-mono text-slate-400">
            1 AU = {((scaleRef.sunDiameterCm / 100) * AU_IN_SOLAR_DIAMETERS).toFixed(1)} m
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCALED_PLANETS.map((planet) => {
            const sunMeters = scaleRef.sunDiameterCm / 100;
            const distanceMeters = planet.au * AU_IN_SOLAR_DIAMETERS * sunMeters;
            const diameterMm =
              (planet.realDiameterKm / SUN_REAL_DIAMETER_KM) *
              scaleRef.sunDiameterCm *
              10;
            const stepsApprox = Math.round(distanceMeters / 0.75);

            return (
              <div
                key={planet.name}
                className="rounded-xl border border-slate-800/80 bg-[#050918]/75 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: planet.color }}
                    />
                    <span className="font-display text-sm font-bold text-white">
                      {planet.name}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {planet.au} AU
                  </span>
                </div>

                <div className="mt-2.5 space-y-1 text-xs">
                  <p className="text-slate-300">
                    Size:{' '}
                    <strong className="font-mono text-white">
                      {diameterMm >= 10
                        ? `${(diameterMm / 10).toFixed(1)} cm`
                        : `${diameterMm.toFixed(1)} mm`}
                    </strong>{' '}
                    <span className="text-slate-400">
                      ({sizeComparisonLabel(diameterMm)})
                    </span>
                  </p>
                  <p className="text-slate-300">
                    Walk:{' '}
                    <strong className="font-mono text-[#38bdf8]">
                      {distanceMeters >= 1000
                        ? `${(distanceMeters / 1000).toFixed(2)} km`
                        : `${Math.round(distanceMeters)} m`}
                    </strong>{' '}
                    <span className="text-slate-400">
                      (~{stepsApprox.toLocaleString()} steps)
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Light-Travel Time Machine */}
      <section className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#a78bfa]" />
          <h3 className="font-display text-lg font-bold text-white">
            Light-Travel Time Machine
          </h3>
        </div>
        <p className="mt-1 text-sm text-slate-300">
          Every time you look up, you look backward in time. Select a target to
          see what was happening on Earth when tonight’s photons began their
          flight.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {TIME_MACHINE_TARGETS.map((target) => {
            const active = target.id === timeTarget.id;
            return (
              <button
                key={target.id}
                type="button"
                onClick={() => {
                  setSelectedTimeId(target.id);
                  markExplored();
                }}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#a78bfa]/60 bg-[#a78bfa]/15 text-white'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <span>{target.name}</span>{' '}
                <span
                  className="ml-1 font-mono text-[11px]"
                  style={{ color: target.accentColor }}
                >
                  {target.lightTravelLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-slate-800/80 bg-[#050918]/80 p-5 md:grid-cols-12">
          <div className="space-y-2 md:col-span-5">
            <p
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: timeTarget.accentColor }}
            >
              Lookback · {timeTarget.lightTravelLabel}
            </p>
            <h4 className="font-display text-2xl font-bold text-white">
              {timeTarget.name}
            </h4>
            <p className="font-mono text-xs text-slate-400">
              Distance: {timeTarget.distanceLabel}
            </p>
            <p className="pt-1 text-xs leading-relaxed text-slate-300">
              {timeTarget.skyNote}
            </p>
          </div>

          <div className="flex flex-col justify-center rounded-xl border border-slate-800 bg-[#0b1126]/80 p-4 md:col-span-7">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Meanwhile on Earth when this light left
            </p>
            <h5 className="mt-1 font-display text-lg font-bold text-white">
              {timeTarget.earthSnapshotTitle}
            </h5>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
              {timeTarget.earthSnapshotBody}
            </p>
          </div>
        </div>
      </section>

      {/* Section 4: Gentle Optional Curiosity Ideas & External Resources */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Optional Curiosity Ideas */}
        <div className="glass-card rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#34d399]" />
            <h3 className="font-display text-lg font-bold text-white">
              Gentle Optional Curiosity Ideas
            </h3>
          </div>
          <p className="mt-1 text-sm text-slate-300">
            No homework—just playful prompts you can revisit anytime inside the
            labs.
          </p>

          <div className="mt-4 space-y-3">
            {CURIOSITY_IDEAS.map((idea) => (
              <div
                key={idea.title}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#050918]/70 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <h4 className="font-display text-sm font-bold text-white">
                    {idea.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-400">
                    {idea.invitation}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(idea.tab, idea.focusId)}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/10 px-3 py-2 text-xs font-semibold text-[#38bdf8] transition hover:bg-[#38bdf8]/20 sm:self-center"
                >
                  {idea.labLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Curated External Resources */}
        <div className="glass-card rounded-2xl p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5 text-[#f5c469]" />
            <h3 className="font-display text-lg font-bold text-white">
              Curated Sky &amp; Space Tools
            </h3>
          </div>
          <p className="mt-1 text-sm text-slate-300">
            Trusted public observatories &amp; planetariums (open safely in a
            new tab).
          </p>

          <div className="mt-4 space-y-3">
            {EXTERNAL_RESOURCES.map((res) => (
              <a
                key={res.name}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-xl border border-slate-800/80 bg-[#050918]/70 p-4 transition hover:border-[#f5c469]/50 hover:bg-[#0b1126]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-white group-hover:text-[#f5c469]">
                    {res.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                      {res.badge}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#f5c469]" />
                  </div>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {res.description}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
