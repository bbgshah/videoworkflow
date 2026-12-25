// 07-motion scene for 2026-12-25-test-demo-5sec (Short, 1080x1920, 30 fps, 5 s loop)
// Deterministic renderFrame(t): t in seconds [0, 5). Assets are loaded images:
// { background, cube, morph, sphere, logo } from ../art/ and the short skill.
// Timeline is fitted to real narration word timestamps (words.json); the voice
// is never time-stretched. Captions follow the critic's exact-word correction.

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 5.0;

// Keyframes: x/y = object centre, size = sprite width, rot in degrees,
// a = alpha per sprite (cube/morph/sphere crossfade for the morph).
// First and last keyframes are the same pose/velocity so frame 149 -> 0 loops.
const KEYS = [
  { t: 0.00, x: 540, y: 620,  size: 620, rot: -6, cube: 1, morph: 0, sphere: 0 },
  { t: 0.92, x: 540, y: 860,  size: 640, rot: 0,  cube: 1, morph: 0, sphere: 0 },
  { t: 1.30, x: 540, y: 900,  size: 650, rot: 2,  cube: 0, morph: 1, sphere: 0 },
  { t: 1.88, x: 540, y: 920,  size: 650, rot: 0,  cube: 0, morph: 0, sphere: 1 },
  { t: 2.50, x: 540, y: 1010, size: 660, rot: 0,  cube: 0, morph: 0, sphere: 1 },
  { t: 3.20, x: 540, y: 900,  size: 650, rot: -2, cube: 0, morph: 0, sphere: 1 },
  { t: 4.20, x: 540, y: -420, size: 620, rot: -10, cube: 1, morph: 0, sphere: 0 },
  { t: 5.00, x: 540, y: 620,  size: 620, rot: -6, cube: 1, morph: 0, sphere: 0 },
];

const CAPTIONS = [
  { text: "CAN YOU SPOT THE LOOP", start: 0.00, end: 0.92 },
  { text: "BEFORE 5 SECONDS?", start: 0.92, end: 1.88 },
];

const easeInOut = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function stateAt(t) {
  const tt = Math.min(Math.max(t, 0), DURATION);
  let i = 0;
  while (i < KEYS.length - 2 && tt > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const u = easeInOut((tt - a.t) / (b.t - a.t));
  const s = {};
  for (const k of ["x", "y", "size", "rot", "cube", "morph", "sphere"]) s[k] = lerp(a[k], b[k], u);
  return s;
}

export function renderFrame(ctx, t, assets) {
  const s = stateAt(t);
  ctx.drawImage(assets.background, 0, 0, WIDTH, HEIGHT);

  for (const name of ["cube", "morph", "sphere"]) {
    if (s[name] <= 0.001) continue;
    const img = assets[name];
    const w = s.size, h = (img.height / img.width) * w;
    ctx.save();
    ctx.globalAlpha = s[name];
    ctx.translate(s.x, s.y);
    ctx.rotate((s.rot * Math.PI) / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // Single lower caption line, no box (short skill caption style).
  const cap = CAPTIONS.find((c) => t >= c.start && t < c.end);
  if (cap) {
    const fade = Math.min(1, (t - cap.start) / 0.16, (cap.end - t) / 0.16);
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.font = "700 56px Chalk, ComicNeueBold, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#2B2622";
    ctx.shadowColor = "rgba(10,14,24,0.45)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.strokeText(cap.text, WIDTH / 2, 1762);
    ctx.fillStyle = "#FFF8E7";
    ctx.fillText(cap.text, WIDTH / 2, 1762);
    ctx.restore();
  }

  // Small transparent Pidailey logo, top-right, no disc/background.
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.shadowColor = "rgba(10,14,24,0.45)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.drawImage(assets.logo, WIDTH - 86, 26, 56, 63);
  ctx.restore();
}
