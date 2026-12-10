import type { FeatureViewProps } from '../../types/cosmos';

export function CinemaView({ onDiscover, focusId }: FeatureViewProps) {
  return (
    <div className="glass-card rounded-2xl p-6">
      <h2 className="font-display text-lg font-semibold text-white">
        Cosmic Cinema Reel
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        Animated observatory theater ready for Phase 2 chapters.
        {focusId ? ` Active focus: ${focusId}.` : ''}
      </p>
      <button
        type="button"
        onClick={() => onDiscover('watched-reel')}
        className="mt-4 rounded-xl border border-[#f5c469]/40 bg-[#f5c469]/10 px-3.5 py-2 text-xs font-semibold text-[#f5c469] transition hover:bg-[#f5c469]/20"
      >
        Preview Cinema Stamp
      </button>
    </div>
  );
}
