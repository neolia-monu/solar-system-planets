import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SOLAR_SYSTEM_BODIES } from '../../data/solarSystem';
import type { FeatureViewProps } from '../../types/cosmos';
import { OrreryCanvas, type OrreryScaleMode } from './OrreryCanvas';
import { PlanetDossier } from './PlanetDossier';
import { WeightAgeCalculator } from './WeightAgeCalculator';

export function SolarSystemView({
  onDiscover,
  calmMotion,
  onNavigate,
  focusId,
}: FeatureViewProps) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (focusId && SOLAR_SYSTEM_BODIES.some((b) => b.id === focusId)) {
      return focusId;
    }
    return 'earth';
  });
  const [scaleMode, setScaleMode] = useState<OrreryScaleMode>(() =>
    focusId === 'true-scale' ? 'logarithmic' : 'artistic',
  );
  const [highlightCalc, setHighlightCalc] = useState<boolean>(
    () => focusId === 'gravity-lab',
  );
  const calculatorSectionRef = useRef<HTMLDivElement | null>(null);

  const selectBody = useCallback(
    (id: string) => {
      setSelectedId(id);
      if (id === 'sun') {
        onDiscover('sun-core');
      } else if (id === 'saturn') {
        onDiscover('saturn-rings');
      }
    },
    [onDiscover],
  );

  // Sync incoming focusId from App / Cosmic Passport teleportation
  useEffect(() => {
    if (!focusId) return;

    if (SOLAR_SYSTEM_BODIES.some((b) => b.id === focusId)) {
      selectBody(focusId);
      setHighlightCalc(false);
      return;
    }

    if (focusId === 'true-scale') {
      setScaleMode('logarithmic');
      onDiscover('true-scale');
      setHighlightCalc(false);
      return;
    }

    if (focusId === 'gravity-lab') {
      setHighlightCalc(true);
      calculatorSectionRef.current?.scrollIntoView({
        behavior: calmMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }
  }, [focusId, calmMotion, onDiscover, selectBody]);

  const handleToggleScaleMode = useCallback(
    (nextMode: OrreryScaleMode) => {
      setScaleMode(nextMode);
      onDiscover('true-scale');
    },
    [onDiscover],
  );

  const handleCalculatorInteract = useCallback(() => {
    onDiscover('planet-weight');
  }, [onDiscover]);

  const selectedBody = useMemo(
    () =>
      SOLAR_SYSTEM_BODIES.find((b) => b.id === selectedId) ??
      SOLAR_SYSTEM_BODIES[3],
    [selectedId],
  );

  return (
    <div className="min-w-0 space-y-6">
      {/* Interactive 60fps 2D Orrery */}
      <OrreryCanvas
        bodies={SOLAR_SYSTEM_BODIES}
        selectedId={selectedBody.id}
        onSelectBody={selectBody}
        scaleMode={scaleMode}
        onToggleScaleMode={handleToggleScaleMode}
        calmMotion={calmMotion}
      />

      {/* Responsive Dossier + Weight/Age Explorer */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <PlanetDossier
            body={selectedBody}
            calmMotion={calmMotion}
            onNavigate={onNavigate}
          />
        </div>

        <div ref={calculatorSectionRef} className="min-w-0 lg:col-span-5">
          <WeightAgeCalculator
            body={selectedBody}
            onInteract={handleCalculatorInteract}
            highlighted={highlightCalc}
          />
        </div>
      </div>
    </div>
  );
}
