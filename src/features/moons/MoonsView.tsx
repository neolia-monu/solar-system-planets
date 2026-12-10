import { useEffect, useRef } from 'react';
import { ALIEN_MOONS, EARTH_MOON_SUMMARY } from '../../data/moons';
import type { FeatureViewProps } from '../../types/cosmos';
import { AlienMoonsGallery } from './AlienMoonsGallery';
import { MoonPhaseEclipseLab } from './MoonPhaseEclipseLab';

export function MoonsView({ onDiscover, calmMotion, focusId }: FeatureViewProps) {
  const alienSectionRef = useRef<HTMLDivElement | null>(null);
  const labSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!focusId) return;
    const isAlienFocus = ALIEN_MOONS.some((m) => m.id === focusId);
    const target = isAlienFocus ? alienSectionRef.current : labSectionRef.current;
    if (target) {
      target.scrollIntoView({
        behavior: calmMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [focusId, calmMotion]);

  return (
    <div className="space-y-8 overflow-x-hidden">
      {/* Compact Earth's Moon Reference Strip */}
      <section className="glass-card grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Primary Satellite
          </p>
          <p className="mt-0.5 font-display text-sm font-bold text-white">
            {EARTH_MOON_SUMMARY.name}
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Mean Distance
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#38bdf8]">
            {EARTH_MOON_SUMMARY.distanceKm.toLocaleString()} km
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Synodic Phase Cycle
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#f5c469]">
            {EARTH_MOON_SUMMARY.synodicMonthDays} days
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Surface Gravity
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#34d399]">
            {EARTH_MOON_SUMMARY.gravityMs2} m/s² (1/6 g)
          </p>
        </div>
      </section>

      {/* Module 1: Dual Canvas Lunar Phases, Tides & Eclipses Lab */}
      <div ref={labSectionRef}>
        <MoonPhaseEclipseLab
          onDiscover={onDiscover}
          calmMotion={calmMotion}
          focusId={focusId}
        />
      </div>

      {/* Module 2: Alien Moons Showcase */}
      <div ref={alienSectionRef}>
        <AlienMoonsGallery
          onDiscover={onDiscover}
          calmMotion={calmMotion}
          focusId={focusId}
        />
      </div>
    </div>
  );
}
