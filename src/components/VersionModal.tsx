import { useEffect } from 'react';
import { Sparkles, Tag, X } from 'lucide-react';
import { APP_VERSION, BUILD_CODENAME, RELEASE_HISTORY } from '../version';

interface VersionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VersionModal({ isOpen, onClose }: VersionModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-card relative flex max-h-[82vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700/70"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#38bdf8]/40 bg-[#38bdf8]/10">
              <Tag className="h-4 w-4 text-[#38bdf8]" />
            </div>
            <div>
              <h2 id="version-modal-title" className="font-display text-lg font-bold text-white">
                Cosmos Atlas Release Log
              </h2>
              <p className="font-mono text-xs text-slate-400">
                Current build: v{APP_VERSION} &ldquo;{BUILD_CODENAME}&rdquo;
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close release history"
            className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-2 text-slate-400 transition hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {RELEASE_HISTORY.map((entry) => (
            <article
              key={entry.version}
              className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-[#f5c469]/35 bg-[#f5c469]/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#f5c469]">
                    v{entry.version}
                  </span>
                  <span className="flex items-center gap-1 font-display text-sm font-semibold text-white">
                    <Sparkles className="h-3.5 w-3.5 text-[#38bdf8]" />
                    {entry.codename}
                  </span>
                </div>
                <time className="font-mono text-xs text-slate-400">{entry.date}</time>
              </div>

              <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-300">
                {entry.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#38bdf8]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
