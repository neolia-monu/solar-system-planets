export interface ReleaseEntry {
  version: string;
  codename: string;
  date: string;
  highlights: string[];
}

export const APP_VERSION = '0.2.0';
export const BUILD_CODENAME = 'Orrery & Tides';

export const RELEASE_HISTORY: ReleaseEntry[] = [
  {
    version: '0.2.0',
    codename: 'Orrery & Tides',
    date: '2026-12-10',
    highlights: [
      'Added interactive 60fps Solar System Orrery with Keplerian orbits, Habitable Zone ring, Halley’s Comet tails, and Artistic vs Logarithmic scale toggle.',
      'Added Planet Dossier with rotating planet preview canvas and Weight & Age Calculator across every world.',
      'Built Dual-Canvas Moon Phase & Eclipse Lab with Spring/Neap ocean tidal bulges, Total Solar Eclipse corona, and Copper Blood Moon.',
      'Added Alien Moons Gallery showcasing Europa, Titan, Io, Enceladus, Ganymede, Triton, and Phobos & Deimos.',
    ],
  },
  {
    version: '0.1.0',
    codename: 'First Light',
    date: '2026-12-10',
    highlights: [
      'Initialized the Cosmos Atlas dark-sky observatory shell with frosted glass cards and calm-motion accessibility.',
      'Added multi-world navigation across Solar System, Moons, Stars, Sky Theory, Cinema Reel, and Stargazer Notebook.',
      'Built the 18-stamp Cosmic Passport tracker with localStorage persistence and Surprise Me discovery teleportation.',
      'Authored verified datasets for the Sun, 8 planets, Pluto, 7 alien moons, 12 H-R diagram stars, 6 constellations, and 5 atmospheric layers.',
    ],
  },
];
