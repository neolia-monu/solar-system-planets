import type { FeatureViewProps } from '../../types/cosmos';
import { SOLAR_SYSTEM_BODIES } from '../../data/solarSystem';

export function SolarSystemView({ onDiscover, focusId }: FeatureViewProps) {
  return (
    <div className="glass-card rounded-2xl p-6">
      <h2 className="font-display text-lg font-semibold text-white">
        Solar System Observatory
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        {SOLAR_SYSTEM_BODIES.length} celestial bodies loaded and ready for interactive rendering.
        {focusId ? ` Active focus: ${focusId}.` : ''}
      </p>
      <button
        type="button"
        onClick={() => onDiscover('sun-core')}
        className="mt-4 rounded-xl border border-[#f5c469]/40 bg-[#f5c469]/10 px-3.5 py-2 text-xs font-semibold text-[#f5c469] transition hover:bg-[#f5c469]/20"
      >
        Preview Sun Core Stamp
      </button>
    </div>
  );
}
