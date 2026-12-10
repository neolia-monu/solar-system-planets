import { useState } from 'react';
import { ArrowUp, Calendar, Scale, Sun } from 'lucide-react';
import type { PlanetData } from '../../types/cosmos';

interface WeightAgeCalculatorProps {
  body: PlanetData;
  onInteract: () => void;
  highlighted?: boolean;
}

const EARTH_GRAVITY = 9.81;
const EARTH_AVG_JUMP_M = 0.45;
const AU_IN_MILLION_KM = 149.6;

function formatSunlightTime(minutes: number): string {
  if (minutes <= 0) return '0 sec (Source)';
  if (minutes >= 60) {
    const hrs = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hrs} hr ${mins} min`;
  }
  const mins = Math.floor(minutes);
  const secs = Math.round((minutes - mins) * 60);
  if (mins === 0) return `${secs} sec`;
  return `${mins} min ${secs.toString().padStart(2, '0')} sec`;
}

function formatJumpHeight(meters: number): string {
  if (meters < 0.1) {
    return `${(meters * 100).toFixed(1)} cm`;
  }
  return `${meters.toFixed(2)} m`;
}

export function WeightAgeCalculator({
  body,
  onInteract,
  highlighted = false,
}: WeightAgeCalculatorProps) {
  const [earthWeightKg, setEarthWeightKg] = useState<number>(65);
  const [earthAgeYears, setEarthAgeYears] = useState<number>(25);

  const gravityRatio = body.gravityMs2 / EARTH_GRAVITY;
  const localWeightKg = earthWeightKg * gravityRatio;
  const jumpHeightM = EARTH_AVG_JUMP_M * (EARTH_GRAVITY / body.gravityMs2);
  const jumpRatio = EARTH_GRAVITY / body.gravityMs2;

  const planetAgeYears =
    body.orbitalPeriodDays > 0
      ? (earthAgeYears * 365.25) / body.orbitalPeriodDays
      : null;

  const handleWeightChange = (val: number) => {
    setEarthWeightKg(val);
    onInteract();
  };

  const handleAgeChange = (val: number) => {
    setEarthAgeYears(val);
    onInteract();
  };

  const distanceMillionKm = body.orbitalAU * AU_IN_MILLION_KM;

  return (
    <section
      className={`glass-card min-w-0 rounded-2xl p-5 transition sm:p-6 ${
        highlighted ? 'border-[#38bdf8]/60 ring-1 ring-[#38bdf8]/30' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-800/70 pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#38bdf8]">
            Gravity &amp; Relativity Lab
          </p>
          <h3 className="mt-0.5 font-display text-xl font-bold text-white">
            You on {body.name}
          </h3>
        </div>
        <span className="glass-pill shrink-0 rounded-full px-2.5 py-1 font-mono text-xs text-[#f5c469]">
          {gravityRatio.toFixed(2)}× Earth g
        </span>
      </div>

      {/* Interactive Sliders */}
      <div className="mt-4 space-y-4">
        <label className="block">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Your Earth Weight</span>
            <span className="font-mono font-semibold text-white">
              {earthWeightKg} kg
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={150}
            step={1}
            value={earthWeightKg}
            onChange={(e) => handleWeightChange(Number(e.target.value))}
            aria-label="Your Earth weight in kilograms"
            className="mt-2 h-2 w-full cursor-pointer accent-[#38bdf8]"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>20 kg</span>
            <span>85 kg</span>
            <span>150 kg</span>
          </div>
        </label>

        <label className="block">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Your Earth Age</span>
            <span className="font-mono font-semibold text-white">
              {earthAgeYears} yrs
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={100}
            step={1}
            value={earthAgeYears}
            onChange={(e) => handleAgeChange(Number(e.target.value))}
            aria-label="Your Earth age in years"
            className="mt-2 h-2 w-full cursor-pointer accent-[#f5c469]"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>5 yrs</span>
            <span>50 yrs</span>
            <span>100 yrs</span>
          </div>
        </label>
      </div>

      {/* Computed Results Grid */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/75 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Scale className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
            <span>Local Weight</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-white">
            {localWeightKg >= 1000
              ? `${Math.round(localWeightKg).toLocaleString()} kg`
              : `${localWeightKg.toFixed(1)} kg`}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {body.id === 'sun'
              ? 'Crushing 27.9× solar surface pull'
              : gravityRatio < 1
                ? `${Math.round((1 - gravityRatio) * 100)}% lighter than on Earth`
                : gravityRatio > 1.02
                  ? `${gravityRatio.toFixed(2)}× heavier than on Earth`
                  : 'Exact Earth baseline (1.00× g)'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/75 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-[#f5c469]" aria-hidden="true" />
            <span>Local Age</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-white">
            {planetAgeYears === null
              ? '0.00000011'
              : planetAgeYears >= 10
                ? planetAgeYears.toFixed(1)
                : planetAgeYears.toFixed(2)}{' '}
            <span className="text-xs font-normal text-slate-400">
              {planetAgeYears === null ? 'galactic yr' : `${body.name} yr`}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {planetAgeYears === null
              ? 'Sun orbits the Milky Way every ~230M yrs'
              : planetAgeYears < 1
                ? 'Not even 1 local year old yet!'
                : `Completed ${Math.floor(planetAgeYears)} full orbits`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/75 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <ArrowUp className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
            <span>Vertical Jump Height</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#34d399]">
            {formatJumpHeight(jumpHeightM)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {jumpRatio >= 1
              ? `${jumpRatio.toFixed(1)}× higher than Earth's 45 cm leap`
              : `${(jumpRatio * 100).toFixed(1)}% of an Earth jump`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#060a1b]/75 p-3.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Sunlight Travel Time</span>
          </div>
          <p className="mt-1.5 font-mono text-lg font-bold text-amber-200">
            {formatSunlightTime(body.lightTravelMinutes)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {body.orbitalAU === 0
              ? 'Photons launch at 299,792 km/s'
              : `${distanceMillionKm.toFixed(0)}M km (${body.orbitalAU} AU) away`}
          </p>
        </div>
      </div>

      {/* Relative Gravity Visual Gauge */}
      <div className="mt-4 rounded-xl border border-slate-800/70 bg-[#050918]/70 p-3.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Gravity Comparison (vs Earth = 1.00×)</span>
          <span className="font-mono text-slate-300">{body.gravityMs2.toFixed(2)} m/s²</span>
        </div>
        <div className="mt-2.5 space-y-2">
          {[
            { label: 'Earth', g: 9.81, color: '#38bdf8' },
            { label: body.name, g: body.gravityMs2, color: body.visual.primaryColor },
          ].map((row, idx) => {
            const pct = Math.min(100, Math.max(4, (Math.log10(1 + row.g) / Math.log10(1 + 274)) * 100));
            return (
              <div key={`${row.label}-${idx}`} className="flex items-center gap-2.5 text-xs">
                <span className="w-16 shrink-0 truncate text-slate-300">{row.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: row.color,
                    }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right font-mono text-[11px] text-slate-300">
                  {(row.g / EARTH_GRAVITY).toFixed(2)}×
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
