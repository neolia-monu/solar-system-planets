import type { WorldTab } from '../../types/cosmos';

export type ReelId =
  | 'photon-journey'
  | 'shadows-tides'
  | 'star-stardust'
  | 'sky-palette'
  | 'cosmic-zoom';

export interface ReelChapter {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  summary: string;
}

export interface ReelCaption {
  startSec: number;
  endSec: number;
  text: string;
}

export interface CinemaReel {
  id: ReelId;
  number: string;
  title: string;
  subtitle: string;
  durationSec: number;
  accentColor: string;
  tag: string;
  summary: string;
  relatedWorld: WorldTab;
  relatedWorldLabel: string;
  relatedFocusId?: string;
  chapters: ReelChapter[];
  captions: ReelCaption[];
}

export const CINEMA_REELS: CinemaReel[] = [
  {
    id: 'photon-journey',
    number: '01',
    title: "A Photon's 8-Minute Journey",
    subtitle: 'From hydrogen fusion in the solar core to sunlit oceans on Earth',
    durationSec: 36,
    accentColor: '#f5c469',
    tag: 'Light & Relativity',
    summary:
      'Follow a single packet of sunlight born inside the Sun’s 15-million-kelvin core as it races across 150 million kilometers of vacuum past Mercury, Venus, Earth, and out toward the giant worlds.',
    relatedWorld: 'solar-system',
    relatedWorldLabel: 'Solar System Orrery',
    relatedFocusId: 'earth',
    chapters: [
      {
        id: 'core-fusion',
        label: 'Solar Core Fusion',
        startSec: 0,
        endSec: 9,
        summary: 'Protons fuse into helium, releasing gamma-ray photons that scatter for millennia before escaping the surface.',
      },
      {
        id: 'inner-sprint',
        label: 'Mercury & Venus',
        startSec: 9,
        endSec: 18,
        summary: 'At 299,792 km/s, sunlight passes Mercury in 3.2 minutes and cloud-wrapped Venus in 6.0 minutes.',
      },
      {
        id: 'earth-arrival',
        label: 'Earth at 8.3 Minutes',
        startSec: 18,
        endSec: 27,
        summary: 'After 8 minutes and 20 seconds, the photon enters Earth’s atmosphere—powering weather, plants, and sight.',
      },
      {
        id: 'outer-giants',
        label: 'Mars & Outer Giants',
        startSec: 27,
        endSec: 36,
        summary: 'Continuing outward, sunlight reaches Mars in 12.7 minutes, Jupiter in 43 minutes, and Neptune in over 4 hours.',
      },
    ],
    captions: [
      {
        startSec: 0.4,
        endSec: 4.5,
        text: 'Deep in the Sun’s core, crushing gravity fuses hydrogen into helium—releasing a newborn photon of light.',
      },
      {
        startSec: 4.7,
        endSec: 8.8,
        text: 'After bouncing through dense plasma for over 100,000 years, the photon finally breaks free into open space.',
      },
      {
        startSec: 9.1,
        endSec: 13.4,
        text: 'At 300,000 kilometers every second, it flashes past baked, cratered Mercury just 3.2 minutes after leaving the surface.',
      },
      {
        startSec: 13.6,
        endSec: 17.8,
        text: 'At minute 6.0, it gleams off Venus’s sulfuric clouds—still racing straight toward our blue world.',
      },
      {
        startSec: 18.1,
        endSec: 22.5,
        text: 'Eight minutes and twenty seconds after launch, that ancient solar spark arrives at Earth’s sunlit horizon.',
      },
      {
        startSec: 22.7,
        endSec: 26.8,
        text: 'Every beam warming your face is a live dispatch from 8.3 minutes in the Sun’s past.',
      },
      {
        startSec: 27.1,
        endSec: 31.4,
        text: 'Other photons keep flying: 12.7 minutes to rusty Mars, 43 minutes to Jupiter’s storm bands.',
      },
      {
        startSec: 31.6,
        endSec: 35.6,
        text: 'By minute 249, faint sunlight kisses icy Neptune—before drifting onward into the dark between stars.',
      },
    ],
  },
  {
    id: 'shadows-tides',
    number: '02',
    title: 'The Dance of Shadows & Tides',
    subtitle: 'How Earth, Moon, and Sun choreograph phases, oceans, and eclipses',
    durationSec: 34,
    accentColor: '#38bdf8',
    tag: 'Orbital Geometry',
    summary:
      'See why the Moon’s shape changes without changing size, how lunar gravity lifts two ocean bulges around Earth, and what happens when cosmic shadows align.',
    relatedWorld: 'moons',
    relatedWorldLabel: 'Moons & Eclipses',
    relatedFocusId: 'solar-eclipse',
    chapters: [
      {
        id: 'lunar-phases',
        label: 'Waxing & Waning',
        startSec: 0,
        endSec: 9,
        summary: 'Sunlight always lights half the Moon; our changing viewing angle creates the 29.5-day cycle of phases.',
      },
      {
        id: 'ocean-tides',
        label: 'Tidal Bulges',
        startSec: 9,
        endSec: 17,
        summary: 'Lunar gravity pulls Earth’s oceans into twin bulges on opposite sides as our planet spins beneath them.',
      },
      {
        id: 'solar-eclipse',
        label: 'Solar Corona',
        startSec: 17,
        endSec: 25.5,
        summary: 'By a cosmic coincidence of 400× size and distance, the New Moon can blot out the Sun to reveal its corona.',
      },
      {
        id: 'lunar-eclipse',
        label: 'Copper Blood Moon',
        startSec: 25.5,
        endSec: 34,
        summary: 'During a total lunar eclipse, Earth’s atmosphere bends red sunset light onto the Moon inside our umbra.',
      },
    ],
    captions: [
      {
        startSec: 0.4,
        endSec: 4.5,
        text: 'Half the Moon is always bathed in sunlight—yet from Earth, we watch that bright half turn as it orbits.',
      },
      {
        startSec: 4.7,
        endSec: 8.8,
        text: 'From sliver crescent to radiant full Moon and back again, geometry—not Earth’s shadow—drives every lunar phase.',
      },
      {
        startSec: 9.1,
        endSec: 13.0,
        text: 'Gravity links us too: the Moon tugs Earth’s oceans into a near-side bulge—and leaves an opposite bulge behind.',
      },
      {
        startSec: 13.2,
        endSec: 16.8,
        text: 'As Earth rotates daily through both water bulges, coastlines rise and fall with two high tides every day.',
      },
      {
        startSec: 17.1,
        endSec: 21.2,
        text: 'When the Moon crosses squarely between Earth and Sun, its pinpoint umbra sweeps across our planet.',
      },
      {
        startSec: 21.4,
        endSec: 25.3,
        text: 'Day turns to twilight for a few breathless minutes, unveiling the Sun’s pearly magnetic corona.',
      },
      {
        startSec: 25.6,
        endSec: 29.8,
        text: 'Two weeks later, a Full Moon can slip behind Earth into our wide shadow cone.',
      },
      {
        startSec: 30.0,
        endSec: 33.6,
        text: 'Refracted through every sunrise and sunset on Earth’s rim, the Moon glows a haunting copper-red.',
      },
    ],
  },
  {
    id: 'star-stardust',
    number: '03',
    title: 'How a Star Lives, Dies & Makes Us',
    subtitle: 'Stellar alchemy from collapsing nebulae to carbon, iron, and living worlds',
    durationSec: 38,
    accentColor: '#fb7185',
    tag: 'Stellar Evolution',
    summary:
      'Trace the epic life of a massive star: gravitational collapse in a cold nebula, millions of years of nuclear balance, a crimson Red Giant swelling, and a supernova seeding the galaxy.',
    relatedWorld: 'stars',
    relatedWorldLabel: 'Stars & Constellations',
    relatedFocusId: 'lifecycle',
    chapters: [
      {
        id: 'nebula-collapse',
        label: 'Nebula Collapse',
        startSec: 0,
        endSec: 10,
        summary: 'Cold interstellar gas swirls inward under gravity until core pressure ignites hydrogen fusion.',
      },
      {
        id: 'giant-balance',
        label: 'Burn & Red Giant',
        startSec: 10,
        endSec: 19,
        summary: 'Outward fusion balances inward gravity until core fuel shifts, swelling the outer envelope into a Red Giant.',
      },
      {
        id: 'supernova-blast',
        label: 'Supernova Forge',
        startSec: 19,
        endSec: 28.5,
        summary: 'Once an iron core forms, collapse triggers a titanic shockwave that forges and scatters heavy elements.',
      },
      {
        id: 'stardust-worlds',
        label: 'New Worlds & Us',
        startSec: 28.5,
        endSec: 38,
        summary: 'Carbon, oxygen, and iron drift into fresh nurseries—condensing into rocky planets, oceans, and life.',
      },
    ],
    captions: [
      {
        startSec: 0.4,
        endSec: 5.0,
        text: 'Every star begins inside a drifting cloud of cold hydrogen and cosmic dust called a stellar nebula.',
      },
      {
        startSec: 5.2,
        endSec: 9.8,
        text: 'Gravity pulls knots of gas tighter and hotter until atomic nuclei fuse—and a newborn star blazes to life.',
      },
      {
        startSec: 10.1,
        endSec: 14.5,
        text: 'For millions or billions of years, outward radiation pushes back against gravity in steady equilibrium.',
      },
      {
        startSec: 14.7,
        endSec: 18.8,
        text: 'As core hydrogen runs low, outer layers balloon outward into a cool, luminous Red Giant or Supergiant.',
      },
      {
        startSec: 19.1,
        endSec: 23.6,
        text: 'In massive stars, fusion climbs all the way to iron—the ash that steals energy instead of giving it.',
      },
      {
        startSec: 23.8,
        endSec: 28.3,
        text: 'In a fraction of a second, the core collapses and rebounds in a supernova bright enough to outshine a galaxy.',
      },
      {
        startSec: 28.6,
        endSec: 33.2,
        text: 'That blast scatters freshly forged carbon, oxygen, calcium, and iron across interstellar space.',
      },
      {
        startSec: 33.4,
        endSec: 37.6,
        text: 'Billions of years later, those stardust atoms gather into a blue planet—forming oceans, breath, and you.',
      },
    ],
  },
  {
    id: 'sky-palette',
    number: '04',
    title: 'Why the Sky Paints Itself Blue & Crimson',
    subtitle: 'Rayleigh scattering on Earth—and why Martian sunsets glow cool blue',
    durationSec: 34,
    accentColor: '#34d399',
    tag: 'Atmospheric Optics',
    summary:
      'Watch sunlight wave packets collide with nitrogen molecules and Martian dust, explaining bright blue afternoons, coral sunsets, and Mars’s inverted twilight.',
    relatedWorld: 'sky-theory',
    relatedWorldLabel: 'Sky Theory & Seasons',
    relatedFocusId: 'rayleigh',
    chapters: [
      {
        id: 'noon-scattering',
        label: 'Noon Blue Sky',
        startSec: 0,
        endSec: 11,
        summary: 'Tiny air molecules scatter short blue wavelengths in every direction while longer red waves pass straight through.',
      },
      {
        id: 'sunset-path',
        label: 'Crimson Sunset Path',
        startSec: 11,
        endSec: 22.5,
        summary: 'At low sun angles, light travels through 10× more air—scattering blue away and leaving gold and crimson.',
      },
      {
        id: 'mars-inverse',
        label: 'Blue Mars Dusk',
        startSec: 22.5,
        endSec: 34,
        summary: 'Fine iron-oxide dust on Mars creates butterscotch days, yet forward-scatters an eerie blue glow at sunset.',
      },
    ],
    captions: [
      {
        startSec: 0.4,
        endSec: 5.5,
        text: 'White sunlight is a rainbow bundle of wavelengths—from tight, jittery blue waves to long, steady red ones.',
      },
      {
        startSec: 5.7,
        endSec: 10.8,
        text: 'High overhead at noon, tiny nitrogen and oxygen molecules bat short blue waves across the entire sky dome.',
      },
      {
        startSec: 11.1,
        endSec: 16.5,
        text: 'Near sunset, sunlight slices sideways through a far thicker slab of atmosphere before reaching your eyes.',
      },
      {
        startSec: 16.7,
        endSec: 22.2,
        text: 'Most blue light scatters away miles earlier—allowing fiery amber, coral, and crimson waves to arrive intact.',
      },
      {
        startSec: 22.5,
        endSec: 28.0,
        text: 'On Mars, thin air barely scatters blue at all; instead, rust-colored dust paints the midday sky warm butterscotch.',
      },
      {
        startSec: 28.2,
        endSec: 33.6,
        text: 'Yet at Martian dusk, dust grains forward-scatter cool blue light right around the setting Sun—the exact inverse of Earth!',
      },
    ],
  },
  {
    id: 'cosmic-zoom',
    number: '05',
    title: 'Cosmic Zoom: Backyard to Cosmic Web',
    subtitle: 'A continuous powers-of-ten voyage from Earth across 13 billion light-years',
    durationSec: 36,
    accentColor: '#a78bfa',
    tag: 'Scale of the Universe',
    summary:
      'Pull steadily outward across orders of magnitude: Earth’s blue horizon, the Solar System, the Milky Way’s Orion Spur, the Local Group, and the luminous Cosmic Web.',
    relatedWorld: 'stars',
    relatedWorldLabel: 'Stars & Deep Sky',
    relatedFocusId: 'hr-diagram',
    chapters: [
      {
        id: 'blue-marble',
        label: '10⁷ m · Pale Blue Dot',
        startSec: 0,
        endSec: 9,
        summary: 'Starting above Earth’s fragile blue atmospheric limb—home to every ocean, forest, and stargazer.',
      },
      {
        id: 'solar-ring',
        label: '10¹³ m · Solar System',
        startSec: 9,
        endSec: 18,
        summary: 'Earth shrinks inside nested planetary orbits spanning billions of kilometers around our Sun.',
      },
      {
        id: 'milky-way',
        label: '10²¹ m · Milky Way',
        startSec: 18,
        endSec: 27,
        summary: 'Zooming out 100,000 light-years reveals our spiral galaxy of 200+ billion stars.',
      },
      {
        id: 'cosmic-web',
        label: '10²⁶ m · Cosmic Web',
        startSec: 27,
        endSec: 36,
        summary: 'Galaxies gather along shimmering filaments of the Cosmic Web separated by vast cosmic voids.',
      },
    ],
    captions: [
      {
        startSec: 0.4,
        endSec: 4.5,
        text: 'Begin 10 million meters wide: a fragile blue oasis suspended in silence, wrapped in a paper-thin ribbon of air.',
      },
      {
        startSec: 4.7,
        endSec: 8.8,
        text: 'Pull back tenfold, then a thousandfold—the Moon’s orbit vanishes into a tiny ring around Earth.',
      },
      {
        startSec: 9.1,
        endSec: 13.5,
        text: 'At 10 trillion meters, the entire Solar System unfolds: eight worlds tracing quiet ellipses around one yellow star.',
      },
      {
        startSec: 13.7,
        endSec: 17.8,
        text: 'Zoom further still, and even Neptune’s giant orbit collapses into a single pinpoint of light.',
      },
      {
        startSec: 18.1,
        endSec: 22.5,
        text: 'At 100,000 light-years across, our Sun is one modest spark tucked along the Milky Way’s Orion Spur.',
      },
      {
        startSec: 22.7,
        endSec: 26.8,
        text: 'More than two hundred billion stars pinwheel slowly around a hidden supermassive core.',
      },
      {
        startSec: 27.1,
        endSec: 31.4,
        text: 'Zoom past Andromeda and the Local Group—now entire galaxies look like luminous dust motes.',
      },
      {
        startSec: 31.6,
        endSec: 35.6,
        text: 'Across billions of light-years, galaxies weave a vast Cosmic Web—an unbroken tapestry of light and gravity.',
      },
    ],
  },
];

export function getActiveChapter(reel: CinemaReel, timeSec: number): ReelChapter {
  const clamped = Math.max(0, Math.min(reel.durationSec, timeSec));
  return (
    reel.chapters.find((c) => clamped >= c.startSec && clamped < c.endSec) ??
    reel.chapters[reel.chapters.length - 1]
  );
}

export function getActiveCaption(reel: CinemaReel, timeSec: number): ReelCaption | null {
  return (
    reel.captions.find((c) => timeSec >= c.startSec && timeSec <= c.endSec) ?? null
  );
}
