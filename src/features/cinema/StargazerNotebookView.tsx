import type { FeatureViewProps } from '../../types/cosmos';

export function StargazerNotebookView({ onDiscover, focusId }: FeatureViewProps) {
  return (
    <div className="glass-card rounded-2xl p-6">
      <h2 className="font-display text-lg font-semibold text-white">
        Stargazer Notebook
      </h2>
      <p className="mt-1 text-sm text-slate-300">
        Night-sky field guide ready for Phase 2 observing checklists.
        {focusId ? ` Active focus: ${focusId}.` : ''}
      </p>
      <button
        type="button"
        onClick={() => onDiscover('stargazer-guide')}
        className="mt-4 rounded-xl border border-[#34d399]/40 bg-[#34d399]/10 px-3.5 py-2 text-xs font-semibold text-[#34d399] transition hover:bg-[#34d399]/20"
      >
        Preview Notebook Stamp
      </button>
    </div>
  );
}
