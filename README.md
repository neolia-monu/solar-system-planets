# Cosmos Atlas

**Cosmos Atlas** is an interactive dark-sky observatory for exploring the Solar System, moons and eclipses, stellar lifecycles, atmospheric sky physics, animated cosmic cinema reels, and practical naked-eye stargazing.

## The 6 Interactive Worlds

1. **Solar System (`solar-system`)**
   - **60fps DPR-aware Orrery Canvas**: Animated solar corona, Keplerian-style orbits for the Sun, 8 planets, and Pluto, Asteroid & Kuiper Belts, Goldilocks Habitable Zone (`0.95–1.4 AU`), Halley's Comet with anti-solar ion and dust tails, plus **Artistic vs. Logarithmic Scale** toggle.
   - **Planet Dossier**: Rotating mini planet canvas with axial tilt, atmospheric bands/rings, plain-English story, sky-spotting tips, and wonder facts.
   - **Weight & Age Calculator**: Interactive Earth weight and age sliders showing local gravity weight, planet-year age, relative jump height, and sunlight travel time.

2. **Moons & Eclipses (`moons`)**
   - **Dual-Canvas Lunar & Eclipse Lab**: Top-down orbital view with dynamic Spring/Neap ocean tidal bulges and Umbra/Penumbra shadow cones paired with a real-time Earth-view lunar phase renderer (`29.53`-day cycle), **Total Solar Eclipse** corona, and **Copper Blood Moon** presets.
   - **Alien Moons Gallery**: Animated canvas portraits and science stories for **Europa**, **Titan**, **Io**, **Enceladus**, **Ganymede**, **Triton**, and **Phobos & Deimos**.

3. **Stars & Constellations (`stars`)**
   - **Star Lifecycle Simulator**: Interactive birth-mass presets (`0.3 M☉` Red Dwarf to `25 M☉` Hypergiant) animating Molecular Nebula → Protostar → Main Sequence → Red Giant/Supergiant → Planetary Nebula + White Dwarf, Supernova + Pulsar, or relativistic Black Hole.
   - **Hertzsprung–Russell Diagram**: Interactive SVG chart plotting 12 real stars by surface temperature (`30,000 K` to `3,000 K`) and luminosity (`10⁻⁴` to `10⁶ L☉`).
   - **Night Sky Dome**: Celestial dome featuring 6 constellations (**Orion**, **Ursa Major**, **Cassiopeia**, **Scorpius**, **Cygnus**, **Pleiades**) with an interactive **Bortle Light Pollution Slider (`1–9`)**.

4. **Sky Theory & Seasons (`sky-theory`)**
   - **Rayleigh Scattering & World Sky Lab**: Adjust Sun elevation (`-25°` to `90°`) and switch between **Earth**, **Mars**, **Venus**, and the **Airless Moon** to see why Earth sunsets glow coral and Mars sunsets turn blue.
   - **Atmosphere Elevator (`0–600 km`)**: Ascend from Troposphere clouds through Stratosphere ozone, Mesosphere meteors, Thermosphere Aurora Borealis + ISS (`408 km`), up to the Exosphere.
   - **Axial Tilt & Scintillation Mini-Labs**: Interactive `0°–45°` axial tilt proof of seasons and star-twinkling vs. steady-planet turbulence comparison.

5. **Cosmic Cinema (`cinema`)**
   - **5 Handcrafted Animated Canvas Video Reels**:
     1. *A Photon's 8-Minute Journey* (`36s`)
     2. *The Dance of Shadows & Tides* (`34s`)
     3. *How a Star Lives, Dies & Makes Us* (`38s`)
     4. *Why the Sky Paints Itself Blue & Crimson* (`34s`)
     5. *Cosmic Zoom: Backyard to Cosmic Web* (`36s`)
   - Includes chapter markers, synchronized captions, `0.75x / 1x / 1.5x` speed, optional Web Speech narration, fullscreen, and **Record & Download `.webm`** export via `MediaRecorder`.

6. **Stargazer Notebook (`notebook`)**
   - Practical zero-telescope observing tips, Pocket Solar System scale analogies, Light-Travel Time Machine (Moon `1.3s` to Andromeda `2.5M yr`), and curated observatory links.

## Cosmic Passport & Accessibility

- **18 Discovery Stamps** persisted in `localStorage`, complete with a **Cosmic Passport** modal and **Surprise Me** teleportation.
- **Calm Motion** toggle (also honors `prefers-reduced-motion`) and optional **Web Audio API** ambient pad & discovery chimes.

## Tech Stack

- **React 19** + **TypeScript 5.8** (strict mode)
- **Vite 6** + **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React** icons + DPR-aware HTML5 `<canvas>` and SVG visualizations

## Local Development

> **Windows PowerShell 5.1 note:** If script execution policy blocks `.ps1` shims, use `npm.cmd` and `npx.cmd`.

```bash
npm.cmd install
npm.cmd run dev
```

Verify types and build for production:

```bash
npx.cmd tsc --noEmit
npm.cmd run build
```

## Release History (SemVer)

- **v1.0.0** (*Cosmic Horizon*) — Production release with polished responsive navigation, documentation, and verified end-to-end QA.
- **v0.4.0** (*Cosmic Cinema*) — 5 animated explainer canvas video reels, `.webm` export, and Stargazer Notebook.
- **v0.3.0** (*Starlight & Sky*) — Star Lifecycle Simulator, H-R Diagram, Night Sky Dome, Rayleigh Scattering, and Atmosphere Elevator.
- **v0.2.0** (*Orrery & Tides*) — Solar System Orrery, Planet Dossier, Weight/Age Calculator, Moon Phase & Eclipse Lab, and Alien Moons Gallery.
- **v0.1.0** (*First Light*) — Observatory dark-sky shell, Tailwind v4 design system, Cosmic Passport, and verified astronomy datasets.
