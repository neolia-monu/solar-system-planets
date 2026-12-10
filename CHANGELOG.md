# Changelog

All notable changes to **Cosmos Atlas** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-10 — Cosmic Horizon

### Added
- Comprehensive `README.md` covering all 6 observatory worlds, 5 animated canvas reels, accessibility controls, and local setup.
- `CHANGELOG.md` documenting milestones from `v0.1.0` through `v1.0.0`.
- Production release metadata (`v1.0.0`, codename `Cosmic Horizon`) in `package.json` and `src/version.ts`.

### Fixed
- Responsive desktop Navbar layout in `src/components/Navbar.tsx`: prevented tab bar clipping of `Notebook` and vertical wrapping of the Cosmic Passport (`✦ X / 18`) badge across `1024px–1440px+` viewports.

## [0.4.0] - 2026-12-10 — Cosmic Cinema

### Added
- **Cosmic Cinema**: 5 handcrafted 60fps DPR `<canvas>` animated explainer reels (`photon-journey`, `shadows-tides`, `star-stardust`, `sky-palette`, `cosmic-zoom`) with chapter markers, synchronized captions, playback speed (`0.75x / 1x / 1.5x`), optional Web Speech narration, fullscreen, and `.webm` recording export.
- **Stargazer Notebook**: Practical zero-telescope stargazing guide, Pocket Solar System scale analogy, Light-Travel Time Machine, curiosity jump links, and external astronomy resources.

## [0.3.0] - 2026-12-10 — Starlight & Sky

### Added
- **Stars & Constellations**: Interactive Star Lifecycle Simulator (`0.3 M☉` to `25 M☉` including Supernovae, Pulsars, and relativistic Black Holes), 12-star Hertzsprung–Russell Diagram, and 6-constellation Night Sky Dome with Bortle (`1–9`) light-pollution slider.
- **Sky Theory & Seasons**: Dual-canvas Rayleigh Scattering & World Sky Lab (`Earth`, `Mars`, `Venus`, `Airless Moon`), `0–600 km` Atmosphere Elevator with Thermosphere Aurora Borealis & ISS, Axial Tilt & Seasons Lab, and Star Scintillation comparison.

## [0.2.0] - 2026-12-10 — Orrery & Tides

### Added
- **Solar System**: 60fps DPR `<canvas>` Orrery with animated Sun corona, 8 planets + Pluto, Asteroid & Kuiper Belts, Habitable Zone ring, Halley's Comet tails, Artistic vs. Logarithmic scale toggle, Planet Dossier with rotating planet preview, and Weight & Age Calculator.
- **Moons & Eclipses**: Dual-canvas Moon Phase & Eclipse Lab with Spring/Neap tidal bulges, Total Solar Eclipse corona, Copper Blood Moon, and 7-world Alien Moons Gallery.

## [0.1.0] - 2026-12-10 — First Light

### Added
- Initial Vite + React 19 + TypeScript + Tailwind CSS v4 observatory shell (`#040714` base, frosted glass surfaces, DPR starfield canvas, Calm Motion & Web Audio controls).
- Verified astronomical datasets (`src/data/solarSystem.ts`, `src/data/moons.ts`, `src/data/starsAndSky.ts`), 18-stamp Cosmic Passport modal with `localStorage` persistence, and Release Log modal.
