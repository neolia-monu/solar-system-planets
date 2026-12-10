import type { FeatureViewProps } from '../../types/cosmos';
import { CONSTELLATIONS, HR_STARS } from '../../data/starsAndSky';

export function StarsView({ onDiscover, focusId }: FeatureViewProps) {
  return (
    <div className="glass-card rounded-2xl p-6">
      <h2 className="font-display text-lg font-semibold text-white">
        Stars &amp; Constellations Observatory
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        {HR_STARS.length} H-R catalog stars and {CONSTELLATIONS.length} constellations loaded.
        {focusId ? ` Active focus: ${focusId}.` : ''}
      </p>
      <button
        type="button"
        onClick={() => onDiscover('hr-diagram')}
        className="mt-4 rounded-xl border border-[#34d399]/40 bg-[#34d399]/10 px-3.5 py-2 text-xs font-semibold text-[#34d399] transition hover:bg-[#34d399]/20"
      >
        Preview H-R Diagram Stamp
      </button>
    </div>
  );
}
