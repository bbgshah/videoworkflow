// 9:16 motion for 08-motion. Run from repo root:
// node runs/<run>/motion/motion.mjs [out.mp4] [narration.wav]
// Narration 6.530s; phrase cues from silence segmentation of the verified wav:
// "Sharks before trees?" 0s, "How old are they?" 2.37s, "About 400 million years." 3.78s.
import { createCanvas, loadImage, GlobalFonts } from '../../../skills/short/node_modules/@napi-rs/canvas/index.js';
import { spawn } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const W = 1080, H = 1920, FPS = 30, DUR = 6.53;
const run = fileURLToPath(new URL('..', import.meta.url)), root = fileURLToPath(new URL('../../..', import.meta.url));
const [out = 'motion.mp4', wav] = process.argv.slice(2);
const font = root + 'skills/short/assets/fonts/ComicNeue-Bold.ttf';
if (existsSync(font)) GlobalFonts.registerFromPath(font, 'Cap');
const img = async f => loadImage(Buffer.from(readFileSync(run + 'art/' + f, 'utf8')));
const [bg, shark, timeline, tree] = await Promise.all(['background.svg','shark.svg','timeline.svg','tree.svg'].map(img));
const logoPath = root + 'assets/Pidailey-logo.png';
const logo = existsSync(logoPath) ? await loadImage(logoPath) : null;
const CUES = [[0,'Sharks before trees?'],[2.37,'How old are they?'],[3.78,'About 400 million years.']];
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => 1 - (1 - clamp(x)) ** 3;
const fade = (t, a, b) => ease((t - a) / (b - a));
const c = createCanvas(W, H), g = c.getContext('2d');
function layer(im, dx = 0, dy = 0, alpha = 1) {
  if (alpha <= 0) return;
  g.globalAlpha = alpha; g.drawImage(im, dx, dy, W, H); g.globalAlpha = 1;
}
function label(text, x, y, alpha) {
  if (alpha <= 0) return;
  g.globalAlpha = alpha; g.font = '40px Cap, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = 9; g.strokeStyle = '#2B2622'; g.fillStyle = '#FFF8E7';
  g.strokeText(text, x, y); g.fillText(text, x, y); g.globalAlpha = 1;
}
function frame(t) {
  g.clearRect(0, 0, W, H);
  layer(bg, 6 * Math.sin(t * 0.6), 0);
  // tree dim until payoff, then lit
  layer(tree, 0, 0, 0.45 + 0.55 * fade(t, 4.6, 5.4));
  layer(timeline, 0, 0);
  // gold marker pulse on payoff
  const pulse = fade(t, 3.78, 4.2) * (1 - fade(t, 5.8, 6.53));
  if (pulse > 0) {
    g.globalAlpha = pulse * 0.5; g.fillStyle = '#F4C95D';
    g.beginPath(); g.arc(250, 1257, 30 + 26 * Math.sin(t * 6), 0, 7); g.fill(); g.globalAlpha = 1;
  }
  // shark glides left-to-right, wraps for loop; bobbing
  const p = (t / DUR) % 1;
  const x = -260 + 520 * p;
  layer(shark, x, 26 * Math.sin(t * 2.4) - 120);
  label('SHARK LINEAGE ~400M YRS', 300, 1110, fade(t, 3.9, 4.4));
  label('EARLY TREES ~390M YRS', 800, 1180, fade(t, 4.8, 5.3));
  if (logo) { g.globalAlpha = 0.95; g.drawImage(logo, W - 86, 26, 56, 56 * logo.height / logo.width); g.globalAlpha = 1; }
  const cue = CUES.findLast(q => t >= q[0])[1];
  g.font = '64px Cap, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 11;
  g.strokeStyle = '#2B2622'; g.fillStyle = '#FFF8E7';
  g.strokeText(cue, W / 2, 1762); g.fillText(cue, W / 2, 1762);
}
const audio = wav ? ['-i', wav, '-c:a', 'aac', '-shortest'] : [];
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', `${FPS}`, '-i', '-', ...audio,
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let i = 0; i < Math.round(DUR * FPS); i++) {
  frame(i / FPS);
  if (!ff.stdin.write(Buffer.from(g.getImageData(0, 0, W, H).data.buffer))) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
ff.on('close', code => process.exit(code));
