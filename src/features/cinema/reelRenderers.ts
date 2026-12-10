import type { CinemaReel } from './reels';
import { getActiveCaption, getActiveChapter } from './reels';

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface StarPoint {
  x: number;
  y: number;
  r: number;
  alpha: number;
  twinkleSpeed: number;
  color: string;
}

const BACKDROP_STARS: StarPoint[] = Array.from({ length: 140 }, (_, i) => {
  const tintPick = seededRandom(i * 7 + 3);
  const color =
    tintPick > 0.85
      ? '#fde68a'
      : tintPick > 0.65
        ? '#bae6fd'
        : tintPick > 0.55
          ? '#fbcfe8'
          : '#e2e8f0';
  return {
    x: seededRandom(i * 3 + 1) * LOGICAL_WIDTH,
    y: seededRandom(i * 5 + 2) * LOGICAL_HEIGHT,
    r: 0.7 + seededRandom(i * 11 + 4) * 1.7,
    alpha: 0.25 + seededRandom(i * 13 + 5) * 0.65,
    twinkleSpeed: 0.8 + seededRandom(i * 17 + 6) * 2.2,
    color,
  };
});

function drawSpaceBackdrop(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  bgTop = '#030613',
  bgBottom = '#091029',
  starAlphaMultiplier = 1,
) {
  const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  bg.addColorStop(0, bgTop);
  bg.addColorStop(1, bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  if (starAlphaMultiplier <= 0.01) return;

  for (const s of BACKDROP_STARS) {
    const twinkle = 0.75 + 0.25 * Math.sin(timeSec * s.twinkleSpeed + s.x);
    ctx.globalAlpha = s.alpha * twinkle * starAlphaMultiplier;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGlowCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  innerColor: string,
  outerColor: string,
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawKineticTitleCard(
  ctx: CanvasRenderingContext2D,
  reel: CinemaReel,
  timeSec: number,
) {
  if (timeSec > 3.5) return;
  const fadeIn = smoothstep(0.0, 0.55, timeSec);
  const fadeOut = 1 - smoothstep(2.3, 3.45, timeSec);
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  const slideY = (1 - fadeIn) * 16;

  // Soft dark veil for legibility
  ctx.fillStyle = 'rgba(3, 6, 19, 0.42)';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = reel.accentColor;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(
    `COSMIC CINEMA · REEL ${reel.number} · ${reel.tag.toUpperCase()}`,
    LOGICAL_WIDTH / 2,
    296 + slideY,
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 46px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(reel.title, LOGICAL_WIDTH / 2, 354 + slideY);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(reel.subtitle, LOGICAL_WIDTH / 2, 396 + slideY);

  // Expanding accent hairline
  const lineW = lerp(40, 220, fadeIn);
  ctx.strokeStyle = reel.accentColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(LOGICAL_WIDTH / 2 - lineW / 2, 424 + slideY);
  ctx.lineTo(LOGICAL_WIDTH / 2 + lineW / 2, 424 + slideY);
  ctx.stroke();

  ctx.restore();
}

function drawHudAndCaptions(
  ctx: CanvasRenderingContext2D,
  reel: CinemaReel,
  timeSec: number,
  captionsEnabled: boolean,
) {
  const chapter = getActiveChapter(reel, timeSec);

  // Subtle top-left chapter pill
  ctx.save();
  ctx.fillStyle = 'rgba(6, 11, 28, 0.72)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, 28, 24, 340, 42, 21);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = reel.accentColor;
  ctx.beginPath();
  ctx.arc(48, 45, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `CH ${reel.chapters.indexOf(chapter) + 1}/${reel.chapters.length} · ${chapter.label}`,
    64,
    50,
  );

  // Top-right timecode
  ctx.fillStyle = 'rgba(6, 11, 28, 0.72)';
  roundRect(ctx, LOGICAL_WIDTH - 144, 24, 116, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${formatTime(timeSec)} / ${formatTime(reel.durationSec)}`,
    LOGICAL_WIDTH - 86,
    47,
  );
  ctx.restore();

  // Captions overlay
  if (!captionsEnabled) return;
  const caption = getActiveCaption(reel, timeSec);
  if (!caption) return;

  ctx.save();
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const maxTextW = 920;
  const words = caption.text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const test = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(test).width > maxTextW && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = test;
    }
  }
  if (currentLine) lines.push(currentLine);

  const lineH = 28;
  const boxW = Math.min(
    980,
    Math.max(...lines.map((l) => ctx.measureText(l).width)) + 52,
  );
  const boxH = lines.length * lineH + 22;
  const boxX = (LOGICAL_WIDTH - boxW) / 2;
  const boxY = LOGICAL_HEIGHT - boxH - 26;

  ctx.fillStyle = 'rgba(4, 7, 20, 0.84)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, boxX, boxY, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  lines.forEach((line, idx) => {
    ctx.fillText(line, LOGICAL_WIDTH / 2, boxY + 28 + idx * lineH);
  });
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

/* -------------------------------------------------------------------------- */
/* REEL 1: A Photon's 8-Minute Journey                                        */
/* -------------------------------------------------------------------------- */
function renderPhotonJourney(ctx: CanvasRenderingContext2D, t: number) {
  drawSpaceBackdrop(ctx, t);

  if (t < 9) {
    // Scene 1: Solar Core Fusion & Random Walk
    const cx = LOGICAL_WIDTH * 0.45;
    const cy = LOGICAL_HEIGHT * 0.52;
    const sunR = lerp(240, 210, t / 9);

    drawGlowCircle(ctx, cx, cy, sunR * 1.6, 'rgba(251, 146, 60, 0.35)', 'rgba(251, 146, 60, 0)');
    const sunGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, sunR);
    sunGrad.addColorStop(0, '#fffbeb');
    sunGrad.addColorStop(0.28, '#fde047');
    sunGrad.addColorStop(0.7, '#f97316');
    sunGrad.addColorStop(1, '#9a3412');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Inner radiative zone dashed ring
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.28)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * 0.46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Protons colliding into fusion flash
    const fusePhase = (t % 2.4) / 2.4;
    const sep = (1 - smoothstep(0, 0.55, fusePhase)) * 68;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx - sep, cy - 10, 8, 0, Math.PI * 2);
    ctx.arc(cx + sep, cy + 10, 8, 0, Math.PI * 2);
    ctx.fill();

    if (fusePhase > 0.45 && fusePhase < 0.78) {
      const flash = Math.sin(((fusePhase - 0.45) / 0.33) * Math.PI);
      drawGlowCircle(ctx, cx, cy, 64 * flash, 'rgba(255,255,255,0.9)', 'rgba(253,224,71,0)');
    }

    // Photon random walk escaping outward after t > 3
    const walkProgress = smoothstep(2.2, 8.9, t);
    const steps = 14;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.7)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    let px = cx;
    let py = cy;
    ctx.moveTo(px, py);
    const activeSteps = Math.floor(walkProgress * steps);
    for (let i = 1; i <= activeSteps; i++) {
      const ang = (seededRandom(i * 19) - 0.5) * 1.8 + (i > 9 ? -0.15 : 0.2);
      const dist = (sunR * 1.35) / steps;
      px += Math.cos(ang) * dist * (i > 10 ? 2.2 : 1.0);
      py += Math.sin(ang) * dist * 0.8;
      ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Photon head
    drawGlowCircle(ctx, px, py, 22, 'rgba(255, 255, 255, 0.95)', 'rgba(250, 204, 21, 0)');

    // Callout panel
    ctx.fillStyle = 'rgba(11, 17, 38, 0.78)';
    ctx.strokeStyle = 'rgba(245, 196, 105, 0.35)';
    roundRect(ctx, 820, 220, 380, 170, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5c469';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('SOLAR CORE · 15,000,000 K', 848, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText('4 H⁺  →  He  +  γ Photon', 848, 294);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Random-walk escape: ~100,000 yrs', 848, 330);
    ctx.fillText('Vacuum flight to Earth: 8m 20s', 848, 356);
    return;
  }

  // Scene 2-4: Continuous solar system flight [9 -> 36s]
  const journeyT = (t - 9) / 27; // 0..1
  // Zoom scale: first half focuses Sun->Earth (0..0.65), second half zooms out to Neptune
  const zoomOut = smoothstep(0.62, 0.95, journeyT);

  const sunX = lerp(120, 95, zoomOut);
  const sunY = LOGICAL_HEIGHT * 0.5;
  const sunRadius = lerp(66, 36, zoomOut);

  // Sun glow
  drawGlowCircle(ctx, sunX, sunY, sunRadius * 2.5, 'rgba(253, 224, 71, 0.45)', 'rgba(253, 224, 71, 0)');
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunRadius);
  sg.addColorStop(0, '#fffbeb');
  sg.addColorStop(0.5, '#facc15');
  sg.addColorStop(1, '#ea580c');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.fill();

  const planets = [
    { name: 'Mercury', minLabel: '3.2 min', au: 0.39, r: 9, color: '#94a3b8', basePos: 0.25 },
    { name: 'Venus', minLabel: '6.0 min', au: 0.72, r: 15, color: '#fcd34d', basePos: 0.42 },
    { name: 'Earth', minLabel: '8.3 min', au: 1.0, r: 17, color: '#38bdf8', basePos: 0.62 },
    { name: 'Mars', minLabel: '12.7 min', au: 1.52, r: 12, color: '#fb7185', basePos: 0.73 },
    { name: 'Jupiter', minLabel: '43 min', au: 5.2, r: 28, color: '#fdba74', basePos: 0.84 },
    { name: 'Saturn', minLabel: '79 min', au: 9.5, r: 23, color: '#fde68a', basePos: 0.91 },
    { name: 'Neptune', minLabel: '249 min', au: 30.1, r: 17, color: '#60a5fa', basePos: 0.97 },
  ];

  // Photon x-progress in [0..1] along the visible corridor
  const photonFrac = clamp((t - 9) / 26.5, 0, 1);
  const photonX = lerp(sunX + sunRadius, LOGICAL_WIDTH - 75, photonFrac);

  // Light trajectory beam behind photon
  const beamGrad = ctx.createLinearGradient(sunX + sunRadius, sunY, photonX, sunY);
  beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0.12)');
  beamGrad.addColorStop(0.85, 'rgba(254, 240, 138, 0.7)');
  beamGrad.addColorStop(1, '#ffffff');
  ctx.strokeStyle = beamGrad;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sunX + sunRadius, sunY);
  ctx.lineTo(photonX, sunY);
  ctx.stroke();

  // Draw planets positioned dynamically based on zoomOut
  for (const p of planets) {
    // Before zoomOut, Mercury/Venus/Earth are nicely spaced; after zoomOut, outer planets slide into view
    const innerX = sunX + 120 + (p.au / 1.0) * 530;
    const outerX = sunX + 90 + p.basePos * 1020;
    const px = lerp(innerX, outerX, zoomOut);
    if (px > LOGICAL_WIDTH + 80) continue;

    const scaleR = lerp(p.r, p.r * 0.72, zoomOut);
    const passed = photonX >= px;

    // Subtle orbit arc
    ctx.strokeStyle = passed ? 'rgba(56, 189, 248, 0.22)' : 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.max(20, px - sunX), -0.42, 0.42);
    ctx.stroke();

    // Illuminated pulse when photon hits planet
    if (passed) {
      drawGlowCircle(ctx, px, sunY, scaleR * 2.1, 'rgba(254, 249, 195, 0.25)', 'rgba(254, 249, 195, 0)');
    }

    // Saturn ring
    if (p.name === 'Saturn') {
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(px, sunY, scaleR * 1.9, scaleR * 0.48, -0.3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Planet body (daylit left half, night right half)
    const pg = ctx.createLinearGradient(px - scaleR, sunY, px + scaleR, sunY);
    pg.addColorStop(0, p.color);
    pg.addColorStop(0.55, p.color);
    pg.addColorStop(1, '#090d1e');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, sunY, scaleR, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = passed ? '#ffffff' : '#94a3b8';
    ctx.font = '600 14px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, px, sunY - scaleR - 22);
    ctx.fillStyle = passed ? '#f5c469' : '#64748b';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText(p.minLabel, px, sunY - scaleR - 6);
  }

  // Photon packet wave + glowing orb
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let dx = -42; dx <= 0; dx += 2) {
    const wy = sunY + Math.sin((dx + t * 240) * 0.25) * 8 * (1 + dx / 48);
    if (dx === -42) ctx.moveTo(photonX + dx, wy);
    else ctx.lineTo(photonX + dx, wy);
  }
  ctx.stroke();
  drawGlowCircle(ctx, photonX, sunY, 24, '#ffffff', 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(photonX, sunY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Light clock readout bottom-left
  const lightMinutes = photonFrac < 0.65 ? lerp(0, 12.7, photonFrac / 0.65) : lerp(12.7, 249, (photonFrac - 0.65) / 0.35);
  ctx.fillStyle = 'rgba(11, 17, 38, 0.8)';
  ctx.strokeStyle = 'rgba(245, 196, 105, 0.35)';
  roundRect(ctx, 32, 92, 260, 68, 14);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('LIGHT TRAVEL ELAPSED (c)', 48, 116);
  ctx.fillStyle = '#f5c469';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`${lightMinutes.toFixed(1)} minutes`, 48, 144);
}

/* -------------------------------------------------------------------------- */
/* REEL 2: The Dance of Shadows & Tides                                       */
/* -------------------------------------------------------------------------- */
function renderShadowsTides(ctx: CanvasRenderingContext2D, t: number) {
  drawSpaceBackdrop(ctx, t);

  if (t < 9) {
    // Chapter 1: Lunar Phases orbital view + Earth-view inset
    const cx = 460;
    const cy = 370;
    const orbitR = 205;
    const angle = lerp(0, Math.PI * 2, t / 9); // 0 = New Moon (toward Sun on left), PI = Full Moon

    // Sunlight arrows from left
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 150; y <= 590; y += 85) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(130, y);
      ctx.lineTo(118, y - 6);
      ctx.moveTo(130, y);
      ctx.lineTo(118, y + 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#fde047';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SUNLIGHT →', 28, 125);

    // Moon orbit path
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Earth in center (left half lit, right half night)
    drawGlowCircle(ctx, cx, cy, 78, 'rgba(56, 189, 248, 0.25)', 'rgba(56, 189, 248, 0)');
    const eg = ctx.createLinearGradient(cx - 46, cy, cx + 46, cy);
    eg.addColorStop(0, '#38bdf8');
    eg.addColorStop(0.5, '#1d4ed8');
    eg.addColorStop(0.54, '#091126');
    eg.addColorStop(1, '#040714');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();

    // Moon orbiting (angle 0 is left = between Earth & Sun = New Moon)
    const mx = cx - Math.cos(angle) * orbitR;
    const my = cy - Math.sin(angle) * orbitR;
    const mg = ctx.createLinearGradient(mx - 20, my, mx + 20, my);
    mg.addColorStop(0, '#f8fafc');
    mg.addColorStop(0.49, '#cbd5e1');
    mg.addColorStop(0.51, '#1e293b');
    mg.addColorStop(1, '#0f172a');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 20, 0, Math.PI * 2);
    ctx.fill();

    // Earth-view phase inset on right
    const ix = 990;
    const iy = 355;
    ctx.fillStyle = 'rgba(11, 17, 38, 0.86)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 1.4;
    roundRect(ctx, ix - 165, iy - 175, 330, 340, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VIEW FROM EARTH', ix, iy - 138);

    // Draw Moon disk + phase terminator
    const moonR = 76;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ix, iy - 10, moonR, 0, Math.PI * 2);
    ctx.fill();

    const illum = (1 - Math.cos(angle)) / 2; // 0..1
    const phaseNames = [
      'New Moon',
      'Waxing Crescent',
      'First Quarter',
      'Waxing Gibbous',
      'Full Moon',
      'Waning Gibbous',
      'Third Quarter',
      'Waning Crescent',
    ];
    const phaseName = phaseNames[Math.floor(((angle / (Math.PI * 2)) * 8 + 0.5) % 8)];

    // Render lit half & terminator ellipse
    ctx.save();
    ctx.beginPath();
    ctx.arc(ix, iy - 10, moonR, 0, Math.PI * 2);
    ctx.clip();
    const waxing = Math.sin(angle) >= 0;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(ix, iy - 10, moonR, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? Math.PI / 2 : (3 * Math.PI) / 2);
    ctx.fill();

    const termW = Math.cos(angle) * moonR;
    ctx.fillStyle = termW > 0 ? '#0f172a' : '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(ix, iy - 10, Math.abs(termW), moonR, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px "Space Grotesk", sans-serif';
    ctx.fillText(phaseName, ix, iy + 110);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillText(`${Math.round(illum * 100)}% Illuminated`, ix, iy + 138);
    return;
  }

  if (t < 17) {
    // Chapter 2: Ocean Tidal Bulges
    const localT = t - 9;
    const cx = 560;
    const cy = 365;
    const moonAngle = localT * 0.28;
    const mx = cx + Math.cos(moonAngle) * 350;
    const my = cy + Math.sin(moonAngle) * 180;

    // Gravitational tug lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(mx, my);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tidal bulge ocean envelope oriented toward Moon
    const bulgeAngle = Math.atan2(my - cy, mx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bulgeAngle);
    const tidalGrad = ctx.createRadialGradient(0, 0, 80, 0, 0, 185);
    tidalGrad.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
    tidalGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.38)');
    tidalGrad.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
    ctx.fillStyle = tidalGrad;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 178, 118, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // High tide markers
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HIGH TIDE', 135, -126);
    ctx.fillText('OPPOSITE BULGE', -135, -126);
    ctx.restore();

    // Rotating Earth inside tidal bulge
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(localT * 1.1);
    const earthG = ctx.createRadialGradient(-20, -20, 10, 0, 0, 96);
    earthG.addColorStop(0, '#38bdf8');
    earthG.addColorStop(0.65, '#1d4ed8');
    earthG.addColorStop(1, '#0f172a');
    ctx.fillStyle = earthG;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.fill();
    // Continents rotating
    ctx.fillStyle = 'rgba(52, 211, 153, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-28, -20, 28, 18, 0.4, 0, Math.PI * 2);
    ctx.ellipse(32, 22, 24, 30, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Moon
    drawGlowCircle(ctx, mx, my, 46, 'rgba(226, 232, 240, 0.25)', 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 14px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Moon Gravity', mx, my + 46);
    return;
  }

  if (t < 25.5) {
    // Chapter 3: Total Solar Eclipse & Corona
    const p = smoothstep(17, 24.5, t);
    const sunX = 140;
    const cy = 365;
    const earthX = 960;
    const moonX = 560;
    const moonY = lerp(cy - 85, cy, smoothstep(0, 0.45, p));

    // Sun
    drawGlowCircle(ctx, sunX, cy, 120, 'rgba(253, 224, 71, 0.5)', 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(sunX, cy, 62, 0, Math.PI * 2);
    ctx.fill();

    // Umbra cone toward Earth
    const alignFactor = 1 - Math.abs(moonY - cy) / 85;
    if (alignFactor > 0.2) {
      ctx.fillStyle = `rgba(2, 6, 23, ${0.75 * alignFactor})`;
      ctx.beginPath();
      ctx.moveTo(moonX, moonY - 22);
      ctx.lineTo(earthX, cy - 8);
      ctx.lineTo(earthX, cy + 8);
      ctx.lineTo(moonX, moonY + 22);
      ctx.closePath();
      ctx.fill();
    }

    // Moon
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Earth
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(earthX, cy, 56, 0, Math.PI * 2);
    ctx.fill();
    if (alignFactor > 0.7) {
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(earthX - 50, cy, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Zoomed Totality Corona inset top-right
    const kx = 1040;
    const ky = 175;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.strokeStyle = 'rgba(245, 196, 105, 0.4)';
    roundRect(ctx, kx - 140, ky - 105, 280, 210, 18);
    ctx.fill();
    ctx.stroke();

    // Pearly corona streamers
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + t * 0.15;
      const len = 62 + Math.sin(i * 3.1 + t * 2) * 14;
      ctx.strokeStyle = `rgba(248, 250, 252, ${0.18 + alignFactor * 0.35})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(kx + Math.cos(a) * 32, ky + Math.sin(a) * 32);
      ctx.lineTo(kx + Math.cos(a) * len, ky + Math.sin(a) * len);
      ctx.stroke();
    }
    drawGlowCircle(ctx, kx, ky, 58, 'rgba(255, 255, 255, 0.45)', 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(kx, ky, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5c469';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TOTALITY CORONA VIEW', kx, ky + 86);
    return;
  }

  // Chapter 4: Copper Blood Moon (Lunar Eclipse) [25.5 -> 34s]
  const p = smoothstep(25.5, 33, t);
  const sunX = 130;
  const cy = 365;
  const earthX = 520;
  const moonX = 870;
  const moonY = lerp(cy - 115, cy, smoothstep(0, 0.65, p));

  drawGlowCircle(ctx, sunX, cy, 105, 'rgba(253, 224, 71, 0.45)', 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(sunX, cy, 52, 0, Math.PI * 2);
  ctx.fill();

  // Earth's shadow cone
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.beginPath();
  ctx.moveTo(earthX, cy - 58);
  ctx.lineTo(1160, cy - 28);
  ctx.lineTo(1160, cy + 28);
  ctx.lineTo(earthX, cy + 58);
  ctx.closePath();
  ctx.fill();

  // Refracted red sunset rays bending through Earth's rim
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(sunX + 45, cy - 22);
  ctx.lineTo(earthX, cy - 60);
  ctx.lineTo(moonX, moonY);
  ctx.moveTo(sunX + 45, cy + 22);
  ctx.lineTo(earthX, cy + 60);
  ctx.lineTo(moonX, moonY);
  ctx.stroke();

  // Earth with glowing red atmospheric rim
  drawGlowCircle(ctx, earthX, cy, 74, 'rgba(251, 113, 133, 0.35)', 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(earthX, cy, 56, 0, Math.PI * 2);
  ctx.fill();

  // Moon transitioning from silver to copper-red
  const inUmbra = clamp(1 - Math.abs(moonY - cy) / 55, 0, 1);
  const mr = Math.round(lerp(226, 217, inUmbra));
  const mgc = Math.round(lerp(232, 74, inUmbra));
  const mb = Math.round(lerp(240, 56, inUmbra));
  drawGlowCircle(ctx, moonX, moonY, 64, `rgba(${mr},${mgc},${mb},0.35)`, 'rgba(0,0,0,0)');
  ctx.fillStyle = `rgb(${mr},${mgc},${mb})`;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fda4af';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(inUmbra > 0.5 ? 'COPPER BLOOD MOON (UMBRA)' : 'ENTERING UMBRA', moonX, moonY + 58);
}

/* -------------------------------------------------------------------------- */
/* REEL 3: How a Star Lives, Dies & Makes Us                                  */
/* -------------------------------------------------------------------------- */
function renderStarStardust(ctx: CanvasRenderingContext2D, t: number) {
  drawSpaceBackdrop(ctx, t);
  const cx = LOGICAL_WIDTH / 2;
  const cy = LOGICAL_HEIGHT * 0.48;

  if (t < 10) {
    // Chapter 1: Swirling Nebula Collapsing into Protostar
    const collapse = smoothstep(0.5, 9.5, t);
    const cloudR = lerp(310, 68, collapse);
    drawGlowCircle(ctx, cx, cy, cloudR * 1.4, 'rgba(167, 139, 250, 0.25)', 'rgba(56, 189, 248, 0)');

    for (let i = 0; i < 90; i++) {
      const baseAngle = seededRandom(i * 5) * Math.PI * 2;
      const distRatio = 0.2 + seededRandom(i * 9) * 0.8;
      const spin = baseAngle + t * (0.9 + (1 - distRatio) * 1.6);
      const r = distRatio * cloudR;
      const x = cx + Math.cos(spin) * r;
      const y = cy + Math.sin(spin) * r * 0.68;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(56, 189, 248, 0.7)' : i % 3 === 1 ? 'rgba(244, 114, 182, 0.65)' : 'rgba(253, 224, 71, 0.65)';
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + seededRandom(i) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ignition protostar core
    const coreR = lerp(8, 52, collapse);
    drawGlowCircle(ctx, cx, cy, coreR * 2.6, 'rgba(255, 251, 235, 0.9)', 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (t < 19) {
    // Chapter 2: Main Sequence Balance -> Swelling into Red Giant
    const swell = smoothstep(13.5, 18.8, t);
    const starR = lerp(74, 215, swell);
    const coreColor = swell < 0.4 ? '#fef9c3' : '#fca5a5';
    const edgeColor = swell < 0.4 ? '#f59e0b' : '#dc2626';

    drawGlowCircle(ctx, cx, cy, starR * 1.65, swell < 0.4 ? 'rgba(251, 191, 36, 0.35)' : 'rgba(239, 68, 68, 0.38)', 'rgba(0,0,0,0)');
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, starR);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, coreColor);
    g.addColorStop(1, edgeColor);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, starR, 0, Math.PI * 2);
    ctx.fill();

    // Equilibrium force arrows (gravity inward vs fusion outward)
    const arrowAlpha = 1 - smoothstep(14.5, 17, t);
    if (arrowAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = arrowAlpha;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const ox = cx + Math.cos(a) * (starR + 48);
        const oy = cy + Math.sin(a) * (starR + 48);
        const ix = cx + Math.cos(a) * (starR + 12);
        const iy = cy + Math.sin(a) * (starR + 12);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ix, iy);
        ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GRAVITY INWARD  ⇄  FUSION OUTWARD', cx, cy + starR + 72);
      ctx.restore();
    } else {
      ctx.fillStyle = '#fda4af';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RED SUPERGIANT ENVELOPE EXPANDING', cx, cy + starR + 36);
    }
    return;
  }

  if (t < 28.5) {
    // Chapter 3: Supernova Explosion & Element Forge
    const blastT = clamp((t - 19) / 9.5, 0, 1);
    const shockR = lerp(18, 490, Math.pow(blastT, 0.72));

    // Central white-hot neutron remnant flash
    drawGlowCircle(ctx, cx, cy, lerp(280, 75, blastT), 'rgba(255,255,255,0.95)', 'rgba(56,189,248,0)');
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, lerp(34, 9, blastT), 0, Math.PI * 2);
    ctx.fill();

    // Multi-ring shockwaves
    ctx.strokeStyle = `rgba(251, 113, 133, ${1 - blastT * 0.7})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, shockR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(56, 189, 248, ${0.85 - blastT * 0.6})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, shockR * 0.76, 0, Math.PI * 2);
    ctx.stroke();

    // Flying forged element badges: C, O, Fe, Ca, Si, Au
    const elements = [
      { sym: 'C', name: 'Carbon', color: '#34d399', angle: 0.3 },
      { sym: 'O', name: 'Oxygen', color: '#38bdf8', angle: 1.35 },
      { sym: 'Fe', name: 'Iron', color: '#fb7185', angle: 2.35 },
      { sym: 'Ca', name: 'Calcium', color: '#f5c469', angle: 3.4 },
      { sym: 'Si', name: 'Silicon', color: '#a78bfa', angle: 4.45 },
      { sym: 'Au', name: 'Gold', color: '#fde047', angle: 5.5 },
    ];
    for (const el of elements) {
      const dist = shockR * 0.65;
      const ex = cx + Math.cos(el.angle + blastT * 0.2) * dist;
      const ey = cy + Math.sin(el.angle + blastT * 0.2) * dist * 0.76;
      drawGlowCircle(ctx, ex, ey, 34, `${el.color}55`, 'rgba(0,0,0,0)');
      ctx.fillStyle = '#0b1126';
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ex, ey, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = el.color;
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(el.sym, ex, ey + 5);
    }
    return;
  }

  // Chapter 4: Stardust coalesces into Earth & Life [28.5 -> 38s]
  const gather = smoothstep(28.5, 34.5, t);
  const planetX = cx;
  const planetY = cy;

  // Swirling stardust streams converging into Earth
  for (let i = 0; i < 64; i++) {
    const a = seededRandom(i * 7) * Math.PI * 2 + t * 0.45;
    const dist = lerp(340 * (0.4 + seededRandom(i * 3) * 0.6), 46, gather);
    const sx = planetX + Math.cos(a) * dist;
    const sy = planetY + Math.sin(a) * dist * 0.72;
    ctx.fillStyle = i % 2 === 0 ? '#f5c469' : '#38bdf8';
    ctx.globalAlpha = 1 - gather * 0.6;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Earth emerging
  const earthR = lerp(22, 92, gather);
  drawGlowCircle(ctx, planetX, planetY, earthR * 1.8, 'rgba(56, 189, 248, 0.35)', 'rgba(56, 189, 248, 0)');
  const eg = ctx.createRadialGradient(planetX - 24, planetY - 24, 12, planetX, planetY, earthR);
  eg.addColorStop(0, '#38bdf8');
  eg.addColorStop(0.65, '#1d4ed8');
  eg.addColorStop(1, '#0f172a');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(planetX, planetY, earthR, 0, Math.PI * 2);
  ctx.fill();

  if (gather > 0.5) {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
    ctx.beginPath();
    ctx.ellipse(planetX - 24, planetY - 12, 26 * gather, 18 * gather, 0.4, 0, Math.PI * 2);
    ctx.ellipse(planetX + 26, planetY + 18, 20 * gather, 24 * gather, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Iron in your blood · Carbon in your DNA · Oxygen in your breath', cx, cy + 165);
}

/* -------------------------------------------------------------------------- */
/* REEL 4: Why the Sky Paints Itself Blue & Crimson                           */
/* -------------------------------------------------------------------------- */
function renderSkyPalette(ctx: CanvasRenderingContext2D, t: number) {
  const isMars = t >= 22.5;
  const isSunset = t >= 11 && t < 22.5;

  // Sky background gradient per phase
  const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT * 0.76);
  if (!isMars && !isSunset) {
    // Earth High Noon
    skyGrad.addColorStop(0, '#0c4a6e');
    skyGrad.addColorStop(0.55, '#0284c7');
    skyGrad.addColorStop(1, '#bae6fd');
  } else if (!isMars && isSunset) {
    const p = smoothstep(11, 14, t);
    skyGrad.addColorStop(0, p > 0.5 ? '#1e1b4b' : '#0c4a6e');
    skyGrad.addColorStop(0.5, '#be185d');
    skyGrad.addColorStop(0.85, '#f97316');
    skyGrad.addColorStop(1, '#fde047');
  } else {
    // Mars Dusk: butterscotch sky + cool blue twilight glow near Sun
    skyGrad.addColorStop(0, '#451a03');
    skyGrad.addColorStop(0.55, '#9a3412');
    skyGrad.addColorStop(0.85, '#c27848');
    skyGrad.addColorStop(1, '#38bdf8');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Sun disk position
  const sunX = 240;
  const sunY = !isMars && !isSunset ? 130 : isSunset ? lerp(250, 485, smoothstep(11, 18, t)) : 475;

  if (isMars) {
    // Mars signature cool blue forward-scattering halo around setting Sun!
    drawGlowCircle(ctx, sunX, sunY, 175, 'rgba(125, 211, 252, 0.72)', 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = '#e0f2fe';
  } else {
    drawGlowCircle(ctx, sunX, sunY, 130, isSunset ? 'rgba(251, 113, 133, 0.55)' : 'rgba(254, 249, 195, 0.65)', 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = isSunset ? '#fb7185' : '#fef9c3';
  }
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Ground silhouette
  const groundY = 535;
  ctx.fillStyle = isMars ? '#431407' : '#040714';
  ctx.beginPath();
  ctx.moveTo(0, LOGICAL_HEIGHT);
  ctx.lineTo(0, groundY);
  ctx.quadraticCurveTo(320, groundY - 34, 660, groundY + 8);
  ctx.quadraticCurveTo(980, groundY - 24, LOGICAL_WIDTH, groundY + 12);
  ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Right-side Physics Diagram Box: Wave Packets hitting molecules/dust
  const bx = 560;
  const by = 96;
  const bw = 660;
  const bh = 370;
  ctx.fillStyle = 'rgba(4, 7, 20, 0.78)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, bx, by, bw, bh, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#34d399';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(
    isMars
      ? 'MARS: IRON-OXIDE DUST (FORWARD SCATTERING)'
      : isSunset
        ? 'EARTH SUNSET: 10× LONGER AIR PATH'
        : 'EARTH NOON: RAYLEIGH SCATTERING (1 / λ⁴)',
    bx + 26,
    by + 34,
  );

  // Molecule/dust scatterers inside diagram
  const scatterers = [
    { x: bx + 260, y: by + 135 },
    { x: bx + 360, y: by + 225 },
    { x: bx + 455, y: by + 150 },
    { x: bx + 530, y: by + 245 },
  ];

  // Animated incoming red (long wavelength) & blue (short wavelength) waves
  // Red wave
  ctx.strokeStyle = isMars ? '#fb923c' : '#fb7185';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 30; x <= 610; x += 4) {
    const wy = by + 145 + Math.sin(x * 0.045 - t * 6) * 14;
    if (x === 30) ctx.moveTo(bx + x, wy);
    else ctx.lineTo(bx + x, wy);
  }
  ctx.stroke();

  // Blue wave (scatters out on Earth, passes forward into sunset cone on Mars)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.6;
  const blueReach = isSunset ? 340 : isMars ? 590 : 380;
  ctx.beginPath();
  for (let x = 30; x <= blueReach; x += 3) {
    const wy = by + 235 + Math.sin(x * 0.14 - t * 9) * 11;
    if (x === 30) ctx.moveTo(bx + x, wy);
    else ctx.lineTo(bx + x, wy);
  }
  ctx.stroke();

  for (const s of scatterers) {
    ctx.fillStyle = isMars ? '#f97316' : '#bae6fd';
    ctx.beginPath();
    ctx.arc(s.x, s.y, isMars ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Scattered ripples
    const ripple = ((t * 1.4 + s.x * 0.01) % 1);
    ctx.strokeStyle = isMars
      ? `rgba(251, 146, 60, ${1 - ripple})`
      : `rgba(56, 189, 248, ${1 - ripple})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 8 + ripple * 36, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    isMars
      ? 'Dust grains scatter red/butterscotch wide & beam blue forward at sunset.'
      : isSunset
        ? 'Blue waves scatter away early; red & coral waves survive to your eye.'
        : 'Short blue waves bounce off N₂ / O₂ molecules across the entire sky.',
    bx + 26,
    by + bh - 26,
  );
}

/* -------------------------------------------------------------------------- */
/* REEL 5: Cosmic Zoom: Backyard to Cosmic Web                                */
/* -------------------------------------------------------------------------- */
function renderCosmicZoom(ctx: CanvasRenderingContext2D, t: number) {
  drawSpaceBackdrop(ctx, t, '#02040d', '#060b1d');
  const cx = LOGICAL_WIDTH / 2;
  const cy = LOGICAL_HEIGHT * 0.48;

  // Continuous scale exponent from 10^7 m (t=0) to 10^26 m (t=36)
  const exp = lerp(7, 26, clamp(t / 35, 0, 1));

  // Layer 1: Earth (visible t=0..11)
  if (t < 11.5) {
    const fade = 1 - smoothstep(8.5, 11.5, t);
    const scale = Math.pow(0.72, Math.max(0, t - 2));
    const r = Math.max(2, 130 * scale);
    ctx.save();
    ctx.globalAlpha = fade;
    drawGlowCircle(ctx, cx, cy, r * 1.6, 'rgba(56, 189, 248, 0.35)', 'rgba(56, 189, 248, 0)');
    const eg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    eg.addColorStop(0, '#38bdf8');
    eg.addColorStop(0.65, '#1d4ed8');
    eg.addColorStop(1, '#091126');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Layer 2: Solar System rings (visible t=7..20)
  if (t > 6.5 && t < 20.5) {
    const fadeIn = smoothstep(6.5, 9.5, t);
    const fadeOut = 1 - smoothstep(17, 20.5, t);
    const shrink = Math.pow(0.66, Math.max(0, t - 12));
    ctx.save();
    ctx.globalAlpha = fadeIn * fadeOut;

    const ringRadii = [34, 58, 88, 128, 190, 248, 295, 340];
    ringRadii.forEach((rr, idx) => {
      const r = rr * shrink;
      ctx.strokeStyle = idx === 2 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = idx === 2 ? 2 : 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();

      const ang = t * (0.9 - idx * 0.08) + idx * 1.2;
      ctx.fillStyle = idx === 2 ? '#38bdf8' : '#f5c469';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.62, Math.max(2, 4 * shrink), 0, Math.PI * 2);
      ctx.fill();
    });

    drawGlowCircle(ctx, cx, cy, Math.max(8, 26 * shrink), '#fffbeb', 'rgba(250, 204, 21, 0)');
    ctx.restore();
  }

  // Layer 3: Milky Way Spiral Galaxy (visible t=16..29)
  if (t > 15.5 && t < 29.5) {
    const fadeIn = smoothstep(15.5, 18.5, t);
    const fadeOut = 1 - smoothstep(26.5, 29.5, t);
    const shrink = Math.pow(0.7, Math.max(0, t - 24));
    ctx.save();
    ctx.globalAlpha = fadeIn * fadeOut;

    drawGlowCircle(ctx, cx, cy, 120 * shrink, 'rgba(253, 230, 138, 0.45)', 'rgba(167, 139, 250, 0)');

    // Two main logarithmic spiral arms
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 95; i++) {
        const u = i / 95;
        const theta = arm * Math.PI + u * 4.4 + t * 0.08;
        const rad = (16 + u * 275) * shrink;
        const scatter = (seededRandom(i * 13 + arm) - 0.5) * 28 * shrink;
        const gx = cx + Math.cos(theta) * rad + scatter;
        const gy = cy + Math.sin(theta) * rad * 0.54 + scatter * 0.5;
        ctx.fillStyle = u < 0.25 ? '#fef3c7' : u < 0.65 ? '#93c5fd' : '#c4b5fd';
        ctx.beginPath();
        ctx.arc(gx, gy, Math.max(1.2, (2.6 - u) * shrink), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // "Sun · Orion Spur" marker
    if (shrink > 0.4) {
      const sx = cx + 115 * shrink;
      const sy = cy + 36 * shrink;
      ctx.strokeStyle = '#f5c469';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f5c469';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SUN (ORION SPUR)', sx + 16, sy + 4);
    }
    ctx.restore();
  }

  // Layer 4: Cosmic Web Filaments (visible t=26..36)
  if (t > 26) {
    const fadeIn = smoothstep(26, 29.5, t);
    ctx.save();
    ctx.globalAlpha = fadeIn;

    const nodes = Array.from({ length: 28 }, (_, i) => ({
      x: 110 + seededRandom(i * 11 + 2) * (LOGICAL_WIDTH - 220),
      y: 95 + seededRandom(i * 17 + 9) * (LOGICAL_HEIGHT - 210),
    }));

    // Connect nearby galaxy clusters into web filaments
    ctx.lineWidth = 2;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const d = Math.hypot(dx, dy);
        if (d < 235) {
          const alpha = (1 - d / 235) * 0.55;
          ctx.strokeStyle = `rgba(167, 139, 250, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    // Cluster knots
    for (const n of nodes) {
      drawGlowCircle(ctx, n.x, n.y, 18, 'rgba(196, 181, 253, 0.65)', 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(n.x, n.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Powers-of-Ten Scale Readout Pill
  ctx.save();
  ctx.fillStyle = 'rgba(11, 17, 38, 0.82)';
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
  ctx.lineWidth = 1.3;
  roundRect(ctx, 32, 90, 250, 68, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('POWERS OF TEN SCALE', 48, 114);
  ctx.fillStyle = '#c4b5fd';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`10^${exp.toFixed(1)} meters`, 48, 142);
  ctx.restore();
}

export function renderReelFrame(
  ctx: CanvasRenderingContext2D,
  reel: CinemaReel,
  timeSec: number,
  captionsEnabled: boolean,
  canvasWidth: number,
  canvasHeight: number,
) {
  ctx.save();
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.scale(canvasWidth / LOGICAL_WIDTH, canvasHeight / LOGICAL_HEIGHT);

  switch (reel.id) {
    case 'photon-journey':
      renderPhotonJourney(ctx, timeSec);
      break;
    case 'shadows-tides':
      renderShadowsTides(ctx, timeSec);
      break;
    case 'star-stardust':
      renderStarStardust(ctx, timeSec);
      break;
    case 'sky-palette':
      renderSkyPalette(ctx, timeSec);
      break;
    case 'cosmic-zoom':
      renderCosmicZoom(ctx, timeSec);
      break;
  }

  drawKineticTitleCard(ctx, reel, timeSec);
  drawHudAndCaptions(ctx, reel, timeSec, captionsEnabled);
  ctx.restore();
}
