import { useEffect, useState } from 'react';
import { Compass, Flame, ScatterChart } from 'lucide-react';
import { CONSTELLATIONS } from '../../data/starsAndSky';
import type { FeatureViewProps } from '../../types/cosmos';
import { HRDiagramExplorer } from './HRDiagramExplorer';
import { NightSkyDome } from './NightSkyDome';
import { StarLifecycleLab } from './StarLifecycleLab';

type StarsLabTab = 'lifecycle' | 'hr-diagram' | 'sky-dome';

function resolveTabFromFocus(focusId?: string | null): StarsLabTab | null {
  if (!focusId) return null;
  if (focusId === 'lifecycle' || focusId === 'black-hole') return 'lifecycle';
  if (focusId === 'hr-diagram') return 'hr-diagram';
  if (CONSTELLATIONS.some((c) => c.id === focusId)) return 'sky-dome';
  return null;
}

const LAB_TABS: {
  id: StarsLabTab;
  label: string;
  subtitle: string;
  accent: string;
  icon: typeof Flame;
}[] = [
  {
    id: 'lifecycle',
    label: 'Stellar Lifecycle',
    subtitle: 'Nebula to Black Hole',
    accent: '#f5c469',
    icon: Flame,
  },
  {
    id: 'hr-diagram',
    label: 'H-R Diagram',
    subtitle: 'Temp vs. Luminosity',
    accent: '#38bdf8',
    icon: ScatterChart,
  },
  {
    id: 'sky-dome',
    label: 'Night Sky Dome',
    subtitle: 'Constellations & Bortle',
    accent: '#34d399',
    icon: Compass,
  },
];

export function StarsView({ onDiscover, calmMotion, focusId }: FeatureViewProps) {
  const [activeLab, setActiveLab] = useState<StarsLabTab>(
    () => resolveTabFromFocus(focusId) ?? 'lifecycle',
  );

  useEffect(() => {
    const target = resolveTabFromFocus(focusId);
    if (target) {
      setActiveLab(target);
    }
  }, [focusId]);

  return (
    <div className="space-y-6 overflow-x-hidden">
      {/* Lab Switcher Bar */}
      <nav
        aria-label="Stars and Constellations Labs"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
      >
        {LAB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeLab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveLab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`glass-card flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                isActive
                  ? 'border-[#f5c469]/55 bg-[#0b1126]/95 shadow-lg'
                  : 'opacity-80 hover:opacity-100'
              }`}
              style={
                isActive
                  ? {
                      borderColor: `${tab.accent}88`,
                      boxShadow: `0 12px 32px -18px ${tab.accent}66`,
                    }
                  : undefined
              }
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10"
                style={{
                  backgroundColor: `${tab.accent}18`,
                  color: tab.accent,
                }}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-white">
                  {tab.label}
                </p>
                <p className="truncate text-xs text-slate-400">{tab.subtitle}</p>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Active Interactive Lab */}
      {activeLab === 'lifecycle' && (
        <StarLifecycleLab
          onDiscover={onDiscover}
          calmMotion={calmMotion}
          focusId={focusId}
        />
      )}

      {activeLab === 'hr-diagram' && (
        <HRDiagramExplorer
          onDiscover={onDiscover}
          calmMotion={calmMotion}
        />
      )}

      {activeLab === 'sky-dome' && (
        <NightSkyDome
          onDiscover={onDiscover}
          calmMotion={calmMotion}
          focusId={focusId}
        />
      )}
    </div>
  );
}
