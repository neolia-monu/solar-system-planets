import type {
  AlienMoonData,
  EclipseFact,
  MoonPhaseInfo,
} from '../types/cosmos';

export const EARTH_MOON_SUMMARY = {
  name: 'The Moon (Luna)',
  radiusKm: 1737.4,
  distanceKm: 384400,
  orbitalPeriodDays: 27.32,
  synodicMonthDays: 29.53,
  gravityMs2: 1.62,
  story:
    'Born ~4.5 billion years ago when a Mars-sized body collided with young Earth, our Moon stabilizes our tilt, drives ocean tides, and preserves an ancient crater record of the early Solar System.',
};

export const EARTH_MOON_PHASES: MoonPhaseInfo[] = [
  {
    id: 'new-moon',
    name: 'New Moon',
    illuminationPercent: 0,
    dayInCycle: 0,
    summary:
      'The Moon sits between Earth and the Sun, so its sunlit side faces away from us.',
    skyTiming: 'Rises and sets with the Sun; invisible except during a solar eclipse.',
  },
  {
    id: 'waxing-crescent',
    name: 'Waxing Crescent',
    illuminationPercent: 22,
    dayInCycle: 3.7,
    summary:
      'A delicate silver arc grows brighter each evening as sunlight creeps across the near side.',
    skyTiming: 'Best spotted low in the western sky right after sunset.',
  },
  {
    id: 'first-quarter',
    name: 'First Quarter',
    illuminationPercent: 50,
    dayInCycle: 7.4,
    summary:
      'One quarter of the lunar orbit complete; the right half (in northern skies) is cleanly lit.',
    skyTiming: 'High overhead at sunset; sets around midnight.',
  },
  {
    id: 'waxing-gibbous',
    name: 'Waxing Gibbous',
    illuminationPercent: 78,
    dayInCycle: 11.1,
    summary:
      'More than half illuminated and swelling toward full, throwing crisp shadows along craters.',
    skyTiming: 'Already up in the eastern afternoon sky; shines most of the night.',
  },
  {
    id: 'full-moon',
    name: 'Full Moon',
    illuminationPercent: 100,
    dayInCycle: 14.8,
    summary:
      'Earth sits between the Sun and Moon, lighting the entire Earth-facing hemisphere.',
    skyTiming: 'Rises at sunset, peaks at midnight, sets at sunrise.',
  },
  {
    id: 'waning-gibbous',
    name: 'Waning Gibbous',
    illuminationPercent: 78,
    dayInCycle: 18.5,
    summary:
      'Light begins receding from the Moon’s eastern limb, revealing sharp crater relief again.',
    skyTiming: 'Rises in the late evening and lingers into morning daylight.',
  },
  {
    id: 'third-quarter',
    name: 'Third Quarter',
    illuminationPercent: 50,
    dayInCycle: 22.1,
    summary:
      'Three quarters through the cycle; the opposite half is lit compared to First Quarter.',
    skyTiming: 'Rises near midnight and stands high in the southern morning sky.',
  },
  {
    id: 'waning-crescent',
    name: 'Waning Crescent',
    illuminationPercent: 22,
    dayInCycle: 25.8,
    summary:
      'A slender dawn fingernail before returning to New Moon; Earthshine often lights the dark disk.',
    skyTiming: 'Visible in the eastern pre-dawn sky before sunrise.',
  },
];

export const ECLIPSE_FACTS: EclipseFact[] = [
  {
    id: 'solar-eclipse',
    title: 'Solar Eclipse',
    alignment: 'Sun → Moon → Earth (New Moon)',
    durationSummary: 'Totality lasts up to ~7.5 minutes along a narrow shadow path.',
    safetyNote:
      'Always wear certified solar viewing glasses during partial phases; only naked-eye safe during brief totality.',
    explanation:
      'By an astonishing cosmic coincidence, the Sun is ~400 times wider than the Moon and ~400 times farther away. Both appear the exact same half-degree size in our sky, letting the Moon completely cover the bright solar disk and unveil the ghostly pearly corona.',
    wonderFact:
      'Because the Moon drifts away from Earth by ~3.8 cm per year, total solar eclipses are a temporary gift—in roughly 600 million years, only annular "ring of fire" eclipses will remain.',
  },
  {
    id: 'lunar-eclipse',
    title: 'Lunar Eclipse',
    alignment: 'Sun → Earth → Moon (Full Moon)',
    durationSummary: 'Totality can last over 1 hour and is visible from the entire night side of Earth.',
    safetyNote:
      '100% safe to watch with naked eyes, binoculars, or any telescope—no filters needed.',
    explanation:
      'When the Moon glides into Earth’s dark central umbra, Earth’s atmosphere bends long red-orange wavelengths around our planet’s rim while scattering blue light away—projecting the light of every sunrise and sunset on Earth onto the Moon at once.',
    wonderFact:
      'If you stood on the Moon during a total lunar eclipse, you would see a pitch-black Earth ringed by a glowing copper-red halo of atmosphere.',
  },
];

export const ALIEN_MOONS: AlienMoonData[] = [
  {
    id: 'europa',
    name: 'Europa',
    hostPlanet: 'Jupiter',
    category: 'Subsurface Ocean World',
    radiusKm: 1560.8,
    orbitalPeriodDays: 3.55,
    surfaceTempC: -171,
    gravityMs2: 1.315,
    distanceFromHostKm: 670900,
    visual: {
      primaryColor: '#e2e8f0',
      secondaryColor: '#94a3b8',
      accentColor: '#38bdf8',
      surfaceFeature: 'Crisscrossed reddish-brown ice fractures over a global liquid ocean',
    },
    tagline: 'Cracked ice shell hiding twice as much liquid water as all of Earth’s oceans',
    whyScientistsLoveIt:
      'Tidal flexing from Jupiter keeps a salty global ocean liquid beneath 15–25 km of ice, resting directly on a rocky seafloor where hydrothermal vents could nourish microbial life.',
    funFact:
      'Europa’s surface is one of the smoothest in the Solar System—very few impact craters survive because rising warm ice continually resurfaces the crust.',
  },
  {
    id: 'titan',
    name: 'Titan',
    hostPlanet: 'Saturn',
    category: 'Hydrocarbon Haze World',
    radiusKm: 2574.7,
    orbitalPeriodDays: 15.95,
    surfaceTempC: -179,
    gravityMs2: 1.352,
    distanceFromHostKm: 1221870,
    visual: {
      primaryColor: '#f5c469',
      secondaryColor: '#b45309',
      accentColor: '#f59e0b',
      surfaceFeature: 'Golden organic smog shrouding liquid methane rivers and seas',
    },
    tagline: 'The only moon with a thick atmosphere—and the only other world with surface seas',
    whyScientistsLoveIt:
      'Titan runs a full weather cycle just like Earth’s water cycle, except with methane rain, ice mountains, and sprawling hydrocarbon lakes—an organic chemistry lab frozen in time.',
    funFact:
      'Because Titan’s air is 1.45× denser than Earth’s and its gravity is lower than our Moon’s, a human wearing small wings could literally flap and fly.',
  },
  {
    id: 'io',
    name: 'Io',
    hostPlanet: 'Jupiter',
    category: 'Volcanic World',
    radiusKm: 1821.6,
    orbitalPeriodDays: 1.77,
    surfaceTempC: -130,
    gravityMs2: 1.796,
    distanceFromHostKm: 421700,
    visual: {
      primaryColor: '#fde047',
      secondaryColor: '#ea580c',
      accentColor: '#fb7185',
      surfaceFeature: 'Sulfur-yellow plains speckled with glowing silicate lava calderas',
    },
    tagline: 'The most volcanically active body in the entire Solar System',
    whyScientistsLoveIt:
      'Locked in an orbital tug-of-war between Jupiter, Europa, and Ganymede, Io’s rocky interior flexes by up to 100 meters in tides, powering over 400 active volcanoes.',
    funFact:
      'Volcanic plumes on Io shoot sulfur frost 300 kilometers high into space—higher than the International Space Station orbits Earth.',
  },
  {
    id: 'enceladus',
    name: 'Enceladus',
    hostPlanet: 'Saturn',
    category: 'Cryovolcanic Ocean Moon',
    radiusKm: 252.1,
    orbitalPeriodDays: 1.37,
    surfaceTempC: -198,
    gravityMs2: 0.113,
    distanceFromHostKm: 237948,
    visual: {
      primaryColor: '#f8fafc',
      secondaryColor: '#cbd5e1',
      accentColor: '#38bdf8',
      surfaceFeature: 'Brilliant snow-white shell venting water geysers from south-polar "tiger stripes"',
    },
    tagline: 'Tiny icy moon spraying samples of its warm ocean straight into space',
    whyScientistsLoveIt:
      'NASA’s Cassini spacecraft flew directly through Enceladus’s south-polar plumes and detected liquid water, salts, silica nanoparticles, and complex organic molecules—all ingredients for hydrothermal life.',
    funFact:
      'Enceladus reflects nearly 100% of the sunlight that hits it and continually replenishes Saturn’s wispy outer E ring with fresh ice crystals.',
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    hostPlanet: 'Jupiter',
    category: 'Magnetized Giant Moon',
    radiusKm: 2634.1,
    orbitalPeriodDays: 7.15,
    surfaceTempC: -163,
    gravityMs2: 1.428,
    distanceFromHostKm: 1070400,
    visual: {
      primaryColor: '#cbd5e1',
      secondaryColor: '#64748b',
      accentColor: '#34d399',
      surfaceFeature: 'Grooved bright icy plains interleaved with dark ancient cratered regions',
    },
    tagline: 'Larger than Mercury—and the only moon known to generate its own magnetosphere',
    whyScientistsLoveIt:
      'Ganymede’s swirling iron core produces an intrinsic magnetic field strong enough to spark glowing auroral ovals around its poles, while likely sandwiching a vast salty ocean beneath its crust.',
    funFact:
      'If Ganymede orbited the Sun directly instead of Jupiter, it would easily qualify as a full-fledged planet.',
  },
  {
    id: 'triton',
    name: 'Triton',
    hostPlanet: 'Neptune',
    category: 'Captured Kuiper Object',
    radiusKm: 1353.4,
    orbitalPeriodDays: -5.88,
    surfaceTempC: -235,
    gravityMs2: 0.779,
    distanceFromHostKm: 354759,
    visual: {
      primaryColor: '#fbcfe8',
      secondaryColor: '#94a3b8',
      accentColor: '#38bdf8',
      surfaceFeature: 'Dimpled "cantaloupe terrain" and dark wind streaks from nitrogen geysers',
    },
    tagline: 'Backward-orbiting dwarf planet captured from the Kuiper Belt',
    whyScientistsLoveIt:
      'Triton is our closest-up look at a large Kuiper Belt world—even at -235 °C, faint sunlight warms subsurface nitrogen ice enough to erupt dark plumes 8 km high.',
    funFact:
      'Triton orbits Neptune backward (retrograde) and is slowly spiraling inward; in a few billion years it will cross Neptune’s Roche limit and form a dazzling ring system.',
  },
  {
    id: 'phobos-deimos',
    name: 'Phobos & Deimos',
    hostPlanet: 'Mars',
    category: 'Captured Asteroid Pair',
    radiusKm: 11.3,
    orbitalPeriodDays: 0.32,
    surfaceTempC: -40,
    gravityMs2: 0.0057,
    distanceFromHostKm: 9376,
    visual: {
      primaryColor: '#a8a29e',
      secondaryColor: '#57534e',
      accentColor: '#fb7185',
      surfaceFeature: 'Irregular potato-shaped dark rock scarred by Stickney Crater',
    },
    tagline: 'Tiny twin asteroid-like moons skimming close above Mars’s dusty horizon',
    whyScientistsLoveIt:
      'Phobos orbits closer to its host planet than any other moon in the Solar System—circling Mars three times every Martian day and acting as a natural staging post for future Mars missions.',
    funFact:
      'If you stood on Phobos and jumped with all your might, its gravity is so weak (0.06% of Earth’s) you would drift upward for minutes before slowly drifting back—or escape into orbit.',
  },
];
