import { ArrowRight, Compass, Layers, Sparkles, Sun } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { FeatureViewProps } from '../../types/cosmos';
import { AtmosphereElevator } from './AtmosphereElevator';
import { RayleighScatteringLab } from './RayleighScatteringLab';
import { SkyPhenomenaCards } from './SkyPhenomenaCards';

export function SkyTheoryView({
  onDiscover,
  calmMotion,
  onNavigate,
  focusId,
}: FeatureViewProps) {
  const rayleighRef = useRef<HTMLDivElement | null>(null);
  const elevatorRef = useRef<HTMLDivElement | null>(null);
  const phenomenaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!focusId) return;
    const behavior: ScrollBehavior = calmMotion ? 'auto' : 'smooth';
    if (focusId === 'rayleigh' || focusId === 'mars-sky') {
      rayleighRef.current?.scrollIntoView({ behavior, block: 'start' });
    } else if (focusId === 'thermosphere') {
      elevatorRef.current?.scrollIntoView({ behavior, block: 'start' });
    } else if (focusId === 'seasons') {
      phenomenaRef.current?.scrollIntoView({ behavior, block: 'start' });
    }
  }, [focusId, calmMotion]);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: calmMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      {/* Quick Lab Navigator Bar */}
      <div className="glass-card flex flex-col justify-between gap-3 rounded-2xl px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToSection(rayleighRef)}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#38bdf8]/50 hover:text-[#38bdf8]"
          >
            <Sun className="h-3.5 w-3.5 text-[#f5c469]" />
            <span>Rayleigh &amp; Alien Skies</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection(elevatorRef)}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#34d399]/50 hover:text-[#34d399]"
          >
            <Layers className="h-3.5 w-3.5 text-[#34d399]" />
            <span>Atmosphere Elevator</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection(phenomenaRef)}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#f5c469]/50 hover:text-[#f5c469]"
          >
            <Compass className="h-3.5 w-3.5 text-[#f5c469]" />
            <span>Seasons &amp; Scintillation</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('notebook')}
          className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#38bdf8] transition hover:text-sky-300 sm:self-auto"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Try Backyard Observing Tips</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Lab 1: Rayleigh & Mie Scattering */}
      <div ref={rayleighRef} className="scroll-mt-24">
        <RayleighScatteringLab
          onDiscover={onDiscover}
          calmMotion={calmMotion}
          initialWorld={focusId === 'mars-sky' ? 'mars' : 'earth'}
        />
      </div>

      {/* Lab 2: Vertical Atmosphere Column Explorer */}
      <div ref={elevatorRef} className="scroll-mt-24">
        <AtmosphereElevator
          onDiscover={onDiscover}
          calmMotion={calmMotion}
          initialAltitudeKm={focusId === 'thermosphere' ? 260 : 18}
        />
      </div>

      {/* Lab 3: Axial Tilt & Seasons + Star Scintillation */}
      <div ref={phenomenaRef} className="scroll-mt-24">
        <SkyPhenomenaCards onDiscover={onDiscover} calmMotion={calmMotion} />
      </div>
    </div>
  );
}
