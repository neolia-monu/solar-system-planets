import { useEffect } from 'react';
import { CheckCircle2, Lock, Shuffle, X } from 'lucide-react';
import { DISCOVERY_STAMPS } from '../data/starsAndSky';
import type { DiscoveryStamp, WorldTab } from '../types/cosmos';

interface CosmicPassportModalProps {
  isOpen: boolean;
  onClose: () => void;
  discoveredIds: string[];
  onTeleport: (tab: WorldTab, focusId?: string) => void;
}

const WORLD_LABELS: { world: WorldTab; title: string }[] = [
  { world: 'solar-system', title: 'Solar System' },
  { world: 'moons', title: 'Moons & Eclipses' },
  { world: 'stars', title: 'Stars & Constellations' },
  { world: 'sky-theory', title: 'Sky Theory & Atmosphere' },
  { world: 'cinema', title: 'Cosmic Cinema' },
  { world: 'notebook', title: 'Stargazer Notebook' },
];

export function CosmicPassportModal({
  isOpen,
  onClose,
  discoveredIds,
  onTeleport,
}: CosmicPassportModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const discoveredSet = new Set(discoveredIds);
  const totalCount = DISCOVERY_STAMPS.length;
  const unlockedCount = DISCOVERY_STAMPS.filter((s) => discoveredSet.has(s.id)).length;
  const pct = Math.round((unlockedCount / totalCount) * 100);

  const handleSurpriseMe = () => {
    const remaining = DISCOVERY_STAMPS.filter((s) => !discoveredSet.has(s.id));
    const pool: DiscoveryStamp[] = remaining.length > 0 ? remaining : DISCOVERY_STAMPS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onTeleport(pick.world, pick.focusId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-card relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700/70"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg text-[#f5c469]" aria-hidden="true">
                ✦
              </span>
              <h2 id="passport-modal-title" className="font-display text-xl font-bold text-white">
                Cosmic Passport
              </h2>
              <span className="rounded-full border border-[#f5c469]/30 bg-[#f5c469]/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#f5c469]">
                {unlockedCount} / {totalCount}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Explore experiments and celestial worlds to collect every observatory stamp.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="flex items-center gap-1.5 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-3.5 py-2 text-xs font-semibold text-[#38bdf8] transition hover:border-[#38bdf8]/80 hover:bg-[#38bdf8]/25"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Surprise Me
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Cosmic Passport"
              className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-2 text-slate-400 transition hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="border-b border-slate-800/60 bg-slate-950/40 px-6 py-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-300">Observatory Completion</span>
            <span className="font-mono font-semibold text-[#f5c469]">{pct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#38bdf8] via-[#34d399] to-[#f5c469] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Stamps Grouped by World */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {WORLD_LABELS.map(({ world, title }) => {
            const stamps = DISCOVERY_STAMPS.filter((s) => s.world === world);
            if (stamps.length === 0) return null;

            return (
              <section key={world}>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {title}
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {stamps.map((stamp) => {
                    const unlocked = discoveredSet.has(stamp.id);
                    return (
                      <button
                        key={stamp.id}
                        type="button"
                        onClick={() => {
                          onTeleport(stamp.world, stamp.focusId);
                          onClose();
                        }}
                        className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                          unlocked
                            ? 'border-[#34d399]/35 bg-[#34d399]/8 hover:border-[#34d399]/60'
                            : 'border-slate-800/80 bg-slate-900/45 hover:border-slate-700 hover:bg-slate-900/80'
                        }`}
                      >
                        <div
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                          style={{
                            borderColor: unlocked
                              ? `${stamp.accentColor}66`
                              : 'rgba(148, 163, 184, 0.2)',
                            backgroundColor: unlocked
                              ? `${stamp.accentColor}1a`
                              : 'rgba(15, 23, 42, 0.6)',
                          }}
                        >
                          {unlocked ? (
                            <CheckCircle2
                              className="h-4 w-4"
                              style={{ color: stamp.accentColor }}
                            />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                unlocked ? 'text-white' : 'text-slate-300'
                              }`}
                            >
                              {stamp.title}
                            </span>
                            <span className="text-[11px] font-medium text-[#38bdf8]">
                              Visit →
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                            {stamp.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
