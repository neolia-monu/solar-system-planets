export interface ReleaseEntry {
  version: string;
  codename: string;
  date: string;
  highlights: string[];
}

export const APP_VERSION = '0.1.0';
export const BUILD_CODENAME = 'First Light';

export const RELEASE_HISTORY: ReleaseEntry[] = [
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
