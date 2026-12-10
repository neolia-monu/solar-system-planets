import type { FeatureViewProps } from '../../types/cosmos';
import { ALIEN_MOONS } from '../../data/moons';

export function MoonsView({ onDiscover, focusId }: FeatureViewProps) {
  return (
    <div className="glass-card rounded-2xl p-6">
      <h2 className="font-display text-lg font-semibold text-white">
        Moons &amp; Eclipses Observatory
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        Lunar cycle data and {ALIEN_MOONS.length} alien worlds loaded.
        {focusId ? ` Active focus: ${focusId}.` : ''}
      </p>
      <button
        type="button"
        onClick={() => onDiscover('moon-phases')}
        className="mt-4 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/10 px-3.5 py-2 text-xs font-semibold text-[#38bdf8] transition hover:bg-[#38bdf8]/20"
      >
        Preview Lunar Cycle Stamp
      </button>
    </div>
  );
}
