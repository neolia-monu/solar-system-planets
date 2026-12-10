import { useCallback, useEffect, useState } from 'react';
import { CosmicPassportModal } from './components/CosmicPassportModal';
import { Navbar } from './components/Navbar';
import { StarfieldBackground } from './components/StarfieldBackground';
import { VersionModal } from './components/VersionModal';
import { DISCOVERY_STAMPS } from './data/starsAndSky';
import { CinemaView } from './features/cinema/CinemaView';
import { StargazerNotebookView } from './features/cinema/StargazerNotebookView';
import { MoonsView } from './features/moons/MoonsView';
import { SkyTheoryView } from './features/sky-theory/SkyTheoryView';
import { SolarSystemView } from './features/solar-system/SolarSystemView';
import { StarsView } from './features/stars/StarsView';
import type { WorldTab } from './types/cosmos';
import { playDiscoveryChime, setAmbientPad } from './utils/audio';

const STORAGE_KEY_DISCOVERED = 'cosmos-atlas:discovered-stamps:v1';
const STORAGE_KEY_CALM = 'cosmos-atlas:calm-motion:v1';

const WORLD_INTRO: Record<WorldTab, { eyebrow: string; title: string; subtitle: string }> = {
  'solar-system': {
    eyebrow: 'World 01 · Planetary Orrery',
    title: 'The Solar System',
    subtitle: 'Orbit from the Sun’s fusion core out to Pluto, compare gravity, and inspect true cosmic scale.',
  },
  moons: {
    eyebrow: 'World 02 · Satellites & Shadows',
    title: 'Moons & Eclipses',
    subtitle: 'Follow Earth’s 29.5-day lunar cycle, align cosmic shadows, and tour icy ocean worlds.',
  },
  stars: {
    eyebrow: 'World 03 · Deep Space Atlas',
    title: 'Stars & Constellations',
    subtitle: 'Chart stellar lifecycles, read the Hertzsprung–Russell diagram, and trace night-sky constellations.',
  },
  'sky-theory': {
    eyebrow: 'World 04 · Atmospheric Physics',
    title: 'Sky Theory & Seasons',
    subtitle: 'Test why sunsets glow coral, why Mars turns blue at dusk, and how axial tilt shapes seasons.',
  },
  cinema: {
    eyebrow: 'World 05 · Guided Story Reel',
    title: 'Cosmic Cinema',
    subtitle: 'Sit back for a narrated, animated tour weaving planets, moons, stars, and light together.',
  },
  notebook: {
    eyebrow: 'World 06 · Field Guide',
    title: 'Stargazer Notebook',
    subtitle: 'Practical naked-eye and binocular observing tips, dark-sky checklists, and sky events.',
  },
};

function readInitialDiscovered(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_DISCOVERED);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set(DISCOVERY_STAMPS.map((s) => s.id));
    return parsed.filter((item): item is string => typeof item === 'string' && validIds.has(item));
  } catch {
    return [];
  }
}

function readInitialCalmMotion(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CALM);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<WorldTab>('solar-system');
  const [focusId, setFocusId] = useState<string | null>(null);
  const [discoveredIds, setDiscoveredIds] = useState<string[]>(readInitialDiscovered);
  const [calmMotion, setCalmMotion] = useState<boolean>(readInitialCalmMotion);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [passportOpen, setPassportOpen] = useState<boolean>(false);
  const [versionOpen, setVersionOpen] = useState<boolean>(false);
  const [recentStampTitle, setRecentStampTitle] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_DISCOVERED, JSON.stringify(discoveredIds));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [discoveredIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CALM, String(calmMotion));
    } catch {
      // Ignore storage errors
    }
  }, [calmMotion]);

  useEffect(() => {
    setAmbientPad(soundEnabled);
    return () => {
      setAmbientPad(false);
    };
  }, [soundEnabled]);

  useEffect(() => {
    if (!recentStampTitle) return;
    const timer = window.setTimeout(() => setRecentStampTitle(null), 3800);
    return () => window.clearTimeout(timer);
  }, [recentStampTitle]);

  const handleDiscover = useCallback(
    (id: string) => {
      const stamp = DISCOVERY_STAMPS.find((s) => s.id === id);
      if (!stamp) return;

      setDiscoveredIds((prev) => {
        if (prev.includes(id)) return prev;
        playDiscoveryChime(soundEnabled);
        setRecentStampTitle(stamp.title);
        return [...prev, id];
      });
    },
    [soundEnabled],
  );

  const handleNavigate = useCallback((tab: WorldTab, targetFocusId?: string) => {
    setActiveTab(tab);
    setFocusId(targetFocusId ?? null);
  }, []);

  const intro = WORLD_INTRO[activeTab];

  const renderWorldView = () => {
    const sharedProps = {
      onDiscover: handleDiscover,
      calmMotion,
      soundEnabled,
      onNavigate: handleNavigate,
      focusId,
    };

    switch (activeTab) {
      case 'solar-system':
        return <SolarSystemView {...sharedProps} />;
      case 'moons':
        return <MoonsView {...sharedProps} />;
      case 'stars':
        return <StarsView {...sharedProps} />;
      case 'sky-theory':
        return <SkyTheoryView {...sharedProps} />;
      case 'cinema':
        return <CinemaView {...sharedProps} />;
      case 'notebook':
        return <StargazerNotebookView {...sharedProps} />;
    }
  };

  return (
    <div
      className={`observatory-glow relative min-h-screen bg-[#040714] text-slate-100 ${
        calmMotion ? 'calm-motion' : ''
      }`}
    >
      <StarfieldBackground calmMotion={calmMotion} />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          activeTab={activeTab}
          onSelectTab={(tab) => handleNavigate(tab)}
          calmMotion={calmMotion}
          onToggleCalmMotion={() => setCalmMotion((v) => !v)}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          discoveredCount={discoveredIds.length}
          totalStamps={DISCOVERY_STAMPS.length}
          onOpenPassport={() => setPassportOpen(true)}
          onOpenVersion={() => setVersionOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {/* Compact Inviting Observatory Header */}
          <section className="mb-6 flex flex-col justify-between gap-3 border-b border-slate-800/60 pb-5 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#38bdf8]">
                {intro.eyebrow}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {intro.title}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-300/90">
                {intro.subtitle}
              </p>
            </div>

            {focusId && (
              <div className="glass-pill inline-flex shrink-0 items-center gap-2 self-start rounded-full px-3 py-1 text-xs text-slate-300 sm:self-auto">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f5c469]" />
                <span>
                  Focus: <strong className="font-mono text-[#f5c469]">{focusId}</strong>
                </span>
              </div>
            )}
          </section>

          {renderWorldView()}
        </main>
      </div>

      {/* Subtle Discovery Stamp Toast */}
      {recentStampTitle && (
        <div
          role="status"
          aria-live="polite"
          className="glass-card fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-2xl border border-[#f5c469]/40 px-4 py-3 shadow-2xl"
        >
          <span className="text-lg text-[#f5c469]" aria-hidden="true">
            ✦
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#f5c469]">
              Discovery Stamp Unlocked
            </p>
            <p className="text-sm font-medium text-white">{recentStampTitle}</p>
          </div>
        </div>
      )}

      <CosmicPassportModal
        isOpen={passportOpen}
        onClose={() => setPassportOpen(false)}
        discoveredIds={discoveredIds}
        onTeleport={handleNavigate}
      />

      <VersionModal
        isOpen={versionOpen}
        onClose={() => setVersionOpen(false)}
      />
    </div>
  );
}

export default App;
