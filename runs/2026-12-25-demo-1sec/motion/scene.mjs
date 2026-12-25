// 07-motion scene for 2026-12-25-demo-1sec (Short, 1080x1920, 30 fps, 1 s loop)
// Deterministic renderFrame(t): t in seconds [0, 1). Assets are loaded images:
// { background, dot, logo } from ../art/ and the short skill.
// Timeline is fitted to the real narration word timestamp (words.json):
// narration offset 0.40 s, word "POP!" 0.40-0.60 s, dot peak at frame 15
// (0.50 s, mid-word). The voice is never time-stretched.

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;
export const DURATION = 1.0;
export const NARRATION_OFFSET = 0.4;

// One smooth pulse: visible growth from frame 0, peak 680 px at t = 0.5,
// back to 545 px at the loop point. Periodic, no duplicated end frame.
export function dotSizeAt(t) {
  const tt = Math.min(Math.max(t, 0), DURATION);
  return 545 + 135 * Math.pow(Math.sin(Math.PI * tt), 1.5);
}

export function renderFrame(ctx, t, assets) {
  ctx.drawImage(assets.background, 0, 0, WIDTH, HEIGHT);

  const size = dotSizeAt(t);
  const h = (assets.dot.height / assets.dot.width) * size;
  ctx.drawImage(assets.dot, WIDTH / 2 - size / 2, HEIGHT / 2 - h / 2, size, h);

  // Single lower caption line, no box, shown the whole second.
  ctx.save();
  ctx.font = "700 56px Chalk, ComicNeueBold, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#2B2622";
  ctx.shadowColor = "rgba(10,14,24,0.45)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.strokeText("POP", WIDTH / 2, 1762);
  ctx.fillStyle = "#FFF8E7";
  ctx.fillText("POP", WIDTH / 2, 1762);
  ctx.restore();

  // Small transparent Pidailey logo, top-right, no disc/background.
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.shadowColor = "rgba(10,14,24,0.45)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.drawImage(assets.logo, WIDTH - 86, 26, 56, 63);
  ctx.restore();
}
