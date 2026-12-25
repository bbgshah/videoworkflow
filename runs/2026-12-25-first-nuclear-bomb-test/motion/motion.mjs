// 9:16 motion for 08-motion. Run from repo root: node runs/<run>/motion/motion.mjs [out.mp4] [narration.wav]
// CUES aligned to narration word timestamps (faster-whisper, 09-render-qa): Trinity 3.46, Physicist 5.00, power. 9.74.
import { createCanvas, loadImage, GlobalFonts } from '../../../skills/short/node_modules/@napi-rs/canvas/index.js';
import { spawn } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const W = 1080, H = 1920, FPS = 30, DUR = 10.41;
const run = fileURLToPath(new URL('..', import.meta.url)), root = fileURLToPath(new URL('../../..', import.meta.url));
const [out = 'motion.mp4', wav] = process.argv.slice(2);
GlobalFonts.registerFromPath(root + 'skills/short/assets/fonts/ComicNeue-Bold.ttf', 'Cap');
const svg = f => readFileSync(run + 'art/' + f, 'utf8');
const img = s => loadImage(Buffer.from(s));
const hs = svg('hand-scraps.svg');
const bg = await img(svg('background.svg')), sci = await img(svg('scientist.svg'));
const hand = await img(hs.replace(/<g id="scraps"[\s\S]*?<\/g>/, ''));
const open = hs.match(/<svg[^>]*>/)[0];
const style = 'fill="#F4EFE4" stroke="#2B2622" stroke-width="6" stroke-linejoin="round"';
const scraps = await Promise.all([...hs.match(/<g id="scraps"[^>]*>([\s\S]*?)<\/g>/)[1].matchAll(/<path d="([^"]+)"/g)]
  .map(m => img(`${open}<path ${style} d="${m[1]}"/></svg>`)));
const logoPath = root + 'assets/Pidailey-logo.png';
const logo = existsSync(logoPath) ? await loadImage(logoPath) : null;
const CUES = [[0, 'How did paper scraps'], [1.54, 'reveal the power'], [2.96, 'of Trinity?'], [5.0, 'Physicist Enrico Fermi'],
  [6.52, 'used them to make'], [7.48, 'an early estimate'], [8.4, 'of the explosion\u2019s'], [9.74, 'power.']];
const ease = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const c = createCanvas(W, H), g = c.getContext('2d');
function cover(im, zoom) { const s = Math.max(W / im.width, H / im.height) * zoom; g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); }
function frame(t) {
  const fermi = t >= 5.0 && t < 9.74;
  // blast wave pushes the scraps at the Trinity beat; they settle back into the opening pose for the loop
  const push = ease((t - 3.46) / 0.8) * (1 - ease((t - 9.74) / 0.66));
  g.clearRect(0, 0, W, H);
  cover(bg, 1.03 + 0.05 * Math.sin(Math.PI * t / DUR));
  if (t >= 3.46 && t < 5.0) { g.fillStyle = `rgba(255,214,140,${0.55 * (1 - (t - 3.46) / 1.54)})`; g.fillRect(0, 0, W, H); }
  if (fermi) { const p = ease((t - 5.0) / 0.5); g.drawImage(sci, 140 - 500 * (1 - p), H - 800 * sci.height / sci.width + 12 + 6 * Math.sin(t * 2), 800, 800 * sci.height / sci.width); }
  const s = fermi ? 0.72 : 1.2, x = fermi ? 380 : 40, y = H - 900 * s + 40;
  g.drawImage(hand, x, y, 800 * s, 900 * s);
  scraps.forEach((im, i) => {
    const d = push * (60 + i * 38), bob = 8 * Math.sin(2 * Math.PI * t * 1.5 + i);
    g.drawImage(im, x + d * s, y + (bob - push * (i % 3) * 45) * s, 800 * s, 900 * s);
  });
  if (logo) { g.globalAlpha = 0.85; g.drawImage(logo, W - 86, 26, 56, 56 * logo.height / logo.width); g.globalAlpha = 1; }
  const cue = CUES.findLast(q => t >= q[0])[1];
  g.font = '60px Cap'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#2B2622'; g.fillStyle = '#fff';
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
