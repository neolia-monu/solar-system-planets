import { ArrowRight, Clock, Film, PlayCircle, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FeatureViewProps } from '../../types/cosmos';
import { CINEMA_REELS, type ReelId } from './reels';
import { VideoPlayerCanvas } from './VideoPlayerCanvas';

export function CinemaView({
  onDiscover,
  calmMotion,
  onNavigate,
  focusId,
}: FeatureViewProps) {
  const [selectedReelId, setSelectedReelId] = useState<ReelId>(() => {
    const matched = CINEMA_REELS.find((r) => r.id === focusId);
    return matched ? matched.id : 'photon-journey';
  });

  useEffect(() => {
    const matched = CINEMA_REELS.find((r) => r.id === focusId);
    if (matched) {
      setSelectedReelId(matched.id);
    }
  }, [focusId]);

  const activeReel =
    CINEMA_REELS.find((r) => r.id === selectedReelId) ?? CINEMA_REELS[0];

  const handleStartWatching = () => {
    onDiscover('watched-reel');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Theater Player */}
        <div className="space-y-4 lg:col-span-8">
          <VideoPlayerCanvas
            reel={activeReel}
            calmMotion={calmMotion}
            onStartWatching={handleStartWatching}
          />

          {/* Active Reel Companion Notes & Lab Link */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider"
                    style={{
                      color: activeReel.accentColor,
                      borderColor: `${activeReel.accentColor}55`,
                      backgroundColor: `${activeReel.accentColor}15`,
                    }}
                  >
                    Reel {activeReel.number} · {activeReel.tag}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {activeReel.durationSec}s
                  </span>
                </div>

                <h2 className="mt-2 font-display text-xl font-bold text-white">
                  {activeReel.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  {activeReel.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onNavigate(activeReel.relatedWorld, activeReel.relatedFocusId)
                }
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#38bdf8]/40 bg-[#38bdf8]/10 px-3.5 py-2 text-xs font-semibold text-[#38bdf8] transition hover:bg-[#38bdf8]/20"
              >
                Explore {activeReel.relatedWorldLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Chapter Breakdown Cards */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {activeReel.chapters.map((chapter, idx) => (
                <div
                  key={chapter.id}
                  className="rounded-xl border border-slate-800/80 bg-[#050918]/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-semibold text-white">
                      {idx + 1}. {chapter.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      0:{Math.floor(chapter.startSec).toString().padStart(2, '0')}–0:
                      {Math.floor(chapter.endSec).toString().padStart(2, '0')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {chapter.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 5-Reel Playlist Selector */}
        <aside className="space-y-3 lg:col-span-4">
          <div className="glass-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-[#f5c469]" />
                <h3 className="font-display text-sm font-semibold text-white">
                  Observatory Reels ({CINEMA_REELS.length})
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                <Sparkles className="h-3 w-3 text-[#f5c469]" />
                60fps Canvas
              </span>
            </div>

            <div className="space-y-2.5">
              {CINEMA_REELS.map((reel) => {
                const isSelected = reel.id === activeReel.id;
                return (
                  <button
                    key={reel.id}
                    type="button"
                    onClick={() => setSelectedReelId(reel.id)}
                    className={`group w-full rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-[#f5c469]/60 bg-[#0f1735]/95 shadow-lg shadow-[#f5c469]/5'
                        : 'border-slate-800/80 bg-[#060b1c]/65 hover:border-slate-700 hover:bg-[#0b122b]/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono text-[11px] font-bold"
                            style={{ color: reel.accentColor }}
                          >
                            {reel.number}
                          </span>
                          <span className="truncate font-mono text-[11px] uppercase tracking-wider text-slate-400">
                            {reel.tag}
                          </span>
                        </div>
                        <p className="mt-1 font-display text-sm font-semibold text-white group-hover:text-[#f5c469]">
                          {reel.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                          {reel.subtitle}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="rounded-full border border-slate-700/80 bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                          {reel.durationSec}s
                        </span>
                        <PlayCircle
                          className={`h-4 w-4 transition ${
                            isSelected
                              ? 'text-[#f5c469]'
                              : 'text-slate-500 group-hover:text-slate-300'
                          }`}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
