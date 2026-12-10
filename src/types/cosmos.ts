export type WorldTab =
  | 'solar-system'
  | 'moons'
  | 'stars'
  | 'sky-theory'
  | 'cinema'
  | 'notebook';

export interface FeatureViewProps {
  onDiscover: (id: string) => void;
  calmMotion: boolean;
  soundEnabled: boolean;
  onNavigate: (tab: WorldTab, focusId?: string) => void;
  focusId?: string | null;
}

export type BodyCategory =
  | 'star'
  | 'terrestrial'
  | 'gas-giant'
  | 'ice-giant'
  | 'dwarf';

export interface PlanetVisualConfig {
  radiusPx: number;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  hasRings?: boolean;
  ringColor?: string;
  hasBands?: boolean;
  bandColors?: string[];
  axialTiltDeg: number;
}

export interface PlanetData {
  id: string;
  name: string;
  category: BodyCategory;
  tagline: string;
  orbitalAU: number;
  orbitalPeriodDays: number;
  rotationHours: number;
  radiusKm: number;
  gravityMs2: number;
  moonsCount: number;
  meanTempC: number;
  lightTravelMinutes: number;
  visual: PlanetVisualConfig;
  story: string;
  atmosphereSummary: string;
  nakedEyeTip: string;
  funWonderFact: string;
}

export interface MoonPhaseInfo {
  id: string;
  name: string;
  illuminationPercent: number;
  dayInCycle: number;
  summary: string;
  skyTiming: string;
}

export interface EclipseFact {
  id: 'solar-eclipse' | 'lunar-eclipse';
  title: string;
  alignment: string;
  durationSummary: string;
  safetyNote: string;
  explanation: string;
  wonderFact: string;
}

export interface AlienMoonData {
  id: string;
  name: string;
  hostPlanet: string;
  category: string;
  radiusKm: number;
  orbitalPeriodDays: number;
  surfaceTempC: number;
  gravityMs2: number;
  distanceFromHostKm: number;
  visual: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    surfaceFeature: string;
  };
  tagline: string;
  whyScientistsLoveIt: string;
  funFact: string;
}

export type SpectralType = 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M';

export interface StarData {
  id: string;
  name: string;
  spectralClass: string;
  spectralType: SpectralType;
  stage:
    | 'Main Sequence'
    | 'Red Supergiant'
    | 'Blue Supergiant'
    | 'Red Giant'
    | 'White Dwarf'
    | 'Hypergiant';
  tempK: number;
  luminositySolar: number;
  colorHex: string;
  distanceLy: number;
  radiusSolar: number;
  constellation: string;
  funFact: string;
}

export interface ConstellationStar {
  id: string;
  name: string;
  /** Normalized horizontal coordinate [0..1] */
  x: number;
  /** Normalized vertical coordinate [0..1] */
  y: number;
  /** Visual magnitude (smaller = brighter) */
  magnitude: number;
  colorHex?: string;
}

export interface ConstellationData {
  id: string;
  name: string;
  latinMeaning: string;
  season: string;
  hemisphere: string;
  brightestStar: string;
  story: string;
  nakedEyeTip: string;
  stars: ConstellationStar[];
  /** Index pairs into `stars` array */
  lines: [number, number][];
}

export interface AtmosphereLayerData {
  id: string;
  name: string;
  altitudeRangeKm: string;
  minKm: number;
  maxKm: number;
  tempRangeC: string;
  pressure: string;
  accentColor: string;
  phenomena: string[];
  summary: string;
  funFact: string;
}

export interface DiscoveryStamp {
  id: string;
  title: string;
  world: WorldTab;
  focusId?: string;
  description: string;
  accentColor: string;
}
