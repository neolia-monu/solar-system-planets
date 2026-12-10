import {
  BookOpen,
  CloudSun,
  Compass,
  Film,
  Moon,
  Orbit,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { WorldTab } from '../types/cosmos';
import { APP_VERSION } from '../version';

interface NavbarProps {
  activeTab: WorldTab;
  onSelectTab: (tab: WorldTab) => void;
  calmMotion: boolean;
  onToggleCalmMotion: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  discoveredCount: number;
  totalStamps: number;
  onOpenPassport: () => void;
  onOpenVersion: () => void;
}

interface NavTabConfig {
  id: WorldTab;
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
}

export const WORLD_TABS: NavTabConfig[] = [
  { id: 'solar-system', label: 'Solar System', shortLabel: 'Solar', icon: Orbit },
  { id: 'moons', label: 'Moons & Eclipses', shortLabel: 'Moons', icon: Moon },
  { id: 'stars', label: 'Stars & Sky', shortLabel: 'Stars', icon: Sparkles },
  { id: 'sky-theory', label: 'Sky Theory', shortLabel: 'Sky', icon: CloudSun },
  { id: 'cinema', label: 'Cosmic Cinema', shortLabel: 'Cinema', icon: Film },
  { id: 'notebook', label: 'Notebook', shortLabel: 'Guide', icon: BookOpen },
];

export function Navbar({
  activeTab,
  onSelectTab,
  calmMotion,
  onToggleCalmMotion,
  soundEnabled,
  onToggleSound,
  discoveredCount,
  totalStamps,
  onOpenPassport,
  onOpenVersion,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#040714]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* Top Row: Brand + Controls */}
        <div className="flex shrink-0 items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('solar-system')}
            className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#f5c469]/30 bg-[#0b1126] shadow-inner shadow-[#f5c469]/10 transition-colors group-hover:border-[#f5c469]/60">
              <Compass className="h-5 w-5 text-[#f5c469]" />
            </div>
            <div className="shrink-0">
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span className="font-display text-base font-bold tracking-tight text-slate-100 sm:text-lg">
                  Cosmos Atlas
                </span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenVersion();
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      onOpenVersion();
                    }
                  }}
                  title="View release history"
                  className="shrink-0 whitespace-nowrap rounded-full border border-slate-700/70 bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-300 transition hover:border-[#38bdf8]/50 hover:text-[#38bdf8]"
                >
                  v{APP_VERSION}
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-400 sm:block lg:hidden">
                Dark-Sky Observatory &amp; Discovery Lab
              </p>
            </div>
          </button>

          {/* Compact Utilities (always accessible on mobile & tablet) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:hidden">
            <UtilityControls
              calmMotion={calmMotion}
              onToggleCalmMotion={onToggleCalmMotion}
              soundEnabled={soundEnabled}
              onToggleSound={onToggleSound}
              discoveredCount={discoveredCount}
              totalStamps={totalStamps}
              onOpenPassport={onOpenPassport}
            />
          </div>
        </div>

        {/* Center: 6 World Tabs */}
        <nav
          aria-label="Observatory worlds"
          className="flex min-w-0 items-center gap-1 overflow-x-auto pb-0.5 lg:justify-center lg:overflow-visible lg:pb-0"
        >
          {WORLD_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-medium transition xl:px-3 xl:text-[13px] ${
                  isActive
                    ? 'border border-[#f5c469]/40 bg-[#f5c469]/12 text-[#f5c469] shadow-sm shadow-[#f5c469]/10'
                    : 'border border-transparent text-slate-300 hover:border-slate-700/70 hover:bg-slate-800/50 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" />
                <span className="hidden sm:inline lg:hidden xl:inline">{tab.label}</span>
                <span className="sm:hidden lg:inline xl:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Utilities */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <UtilityControls
            calmMotion={calmMotion}
            onToggleCalmMotion={onToggleCalmMotion}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            discoveredCount={discoveredCount}
            totalStamps={totalStamps}
            onOpenPassport={onOpenPassport}
          />
        </div>
      </div>
    </header>
  );
}

interface UtilityControlsProps {
  calmMotion: boolean;
  onToggleCalmMotion: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  discoveredCount: number;
  totalStamps: number;
  onOpenPassport: () => void;
}

function UtilityControls({
  calmMotion,
  onToggleCalmMotion,
  soundEnabled,
  onToggleSound,
  discoveredCount,
  totalStamps,
  onOpenPassport,
}: UtilityControlsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggleCalmMotion}
        aria-pressed={calmMotion}
        title={calmMotion ? 'Calm Motion enabled (reduced animations)' : 'Enable Calm Motion'}
        className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
          calmMotion
            ? 'border-[#34d399]/40 bg-[#34d399]/12 text-[#34d399]'
            : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:text-white'
        }`}
      >
        <Wind className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden 2xl:inline">Calm</span>
      </button>

      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={soundEnabled}
        title={soundEnabled ? 'Mute ambient audio & chimes' : 'Enable ambient observatory audio'}
        className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
          soundEnabled
            ? 'border-[#38bdf8]/40 bg-[#38bdf8]/12 text-[#38bdf8]'
            : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:text-white'
        }`}
      >
        {soundEnabled ? (
          <Volume2 className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 shrink-0" />
        )}
        <span className="hidden 2xl:inline">Audio</span>
      </button>

      <button
        type="button"
        onClick={onOpenPassport}
        title="Open Cosmic Passport discoveries"
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#f5c469]/35 bg-[#0b1126] px-3 py-1.5 text-xs font-semibold text-[#f5c469] transition hover:border-[#f5c469]/70 hover:bg-[#f5c469]/10"
      >
        <span aria-hidden="true">✦</span>
        <span className="font-mono tabular-nums">
          {discoveredCount} / {totalStamps}
        </span>
      </button>
    </>
  );
}
