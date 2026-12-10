import type { FeatureViewProps } from '../../types/cosmos';
import { ATMOSPHERE_LAYERS } from '../../data/starsAndSky';

export function SkyTheoryView({ onDiscover, focusId }: FeatureViewProps) {
  return (
    <div className="glass-card rounded-2xl p-6">
      <h2 className="font-display text-lg font-semibold text-white">
        Sky Theory &amp; Atmospheric Physics
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        {ATMOSPHERE_LAYERS.length} atmospheric layers loaded for scattering &amp; altitude labs.
        {focusId ? ` Active focus: ${focusId}.` : ''}
      </p>
      <button
        type="button"
        onClick={() => onDiscover('rayleigh-sunset')}
        className="mt-4 rounded-xl border border-[#fb7185]/40 bg-[#fb7185]/10 px-3.5 py-2 text-xs font-semibold text-[#fb7185] transition hover:bg-[#fb7185]/20"
      >
        Preview Rayleigh Sunset Stamp
      </button>
    </div>
  );
}
