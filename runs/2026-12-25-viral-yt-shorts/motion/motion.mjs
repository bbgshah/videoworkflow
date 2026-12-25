// 9:16 motion for 08-motion (taken over by Muse, owner request 2026-12-25; Claude out of limit).
// Run from repo root: node runs/<run>/motion/motion.mjs [out.mp4] [narration.wav]
// CUES/beats aligned to faster-whisper word timestamps of the 39.010s narration:
// fix? 3.34, data, 9.70, survived. 11.94, 1981, 16.08, day 22.72, restored 27.62,
// settings. 29.74, back. 34.02, 1981. 37.64.
import { createCanvas, loadImage, GlobalFonts } from '../../../skills/short/node_modules/@napi-rs/canvas/index.js';
import { spawn } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const W = 1080, H = 1920, FPS = 30, DUR = 39.01;
const run = fileURLToPath(new URL('..', import.meta.url)), root = fileURLToPath(new URL('../../..', import.meta.url));
const [out = 'motion.mp4', wav] = process.argv.slice(2);
GlobalFonts.registerFromPath(root + 'skills/short/assets/fonts/ComicNeue-Bold.ttf', 'Cap');
const img = async f => loadImage(Buffer.from(readFileSync(run + 'art/' + f, 'utf8')));
const [bg, craft, folder, page, earth, dish, wave, packet, toggle] = await Promise.all(
  ['background.svg','spacecraft.svg','folder.svg','page.svg','earth.svg','dish.svg','wave.svg','packet.svg','toggle.svg'].map(img));
const logoPath = root + 'assets/Pidailey-logo.png';
const logo = existsSync(logoPath) ? await loadImage(logoPath) : null;
const CUES = [[0,'Why did Voyager 1'],[1.58,'need a 45-year-old fix?'],[4.98,'In November 2026,'],[7.48,'the spacecraft stopped'],[8.74,'sending useful data,'],[10.66,'but its radio signal survived.'],[13.84,'NASA found a clue'],[14.98,'in records from 1981,'],[17.94,'when a similar problem'],[19.04,'had occurred.'],[20.94,'Every command took'],[22.14,'about a day'],[23.02,'to reach Voyager.'],[25.06,'Using those old records,'],[27.26,'engineers restored its'],[28.74,'flight data system settings.'],[31.32,'By December 19,'],[33.04,'science data was back.'],[35.48,'All thanks to a clue'],[36.84,'from 1981.']];
const clamp = x => Math.min(1, Math.max(0, x));
const ease = x => 1 - (1 - clamp(x)) ** 3;
const fade = (t, a, b) => ease((t - a) / (b - a));
const c = createCanvas(W, H), g = c.getContext('2d');
function layer(im, dx = 0, dy = 0, alpha = 1, scale = 1) {
  if (alpha <= 0) return;
  g.globalAlpha = alpha;
  const w = W * scale, h = H * scale;
  g.drawImage(im, dx + (W - w) / 2, dy + (H - h) / 2, w, h);
  g.globalAlpha = 1;
}
function label(text, alpha) {
  if (alpha <= 0) return;
  g.globalAlpha = alpha; g.font = '54px Cap'; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = 10; g.strokeStyle = '#2B2622'; g.fillStyle = '#FFF8E7';
  g.strokeText(text, W / 2, 300); g.fillText(text, W / 2, 300); g.globalAlpha = 1;
}
function packets(t, alpha) {
  // data packets stream left from the dish; alpha is the data on/off state
  for (let i = 0; i < 5; i++) {
    const p = ((t * 0.45 + i / 5) % 1);
    layer(packet, -650 * p + 150, -430 + 50 * Math.sin(p * 6 + i), alpha * (1 - p) * 0.95, 1);
  }
}
function frame(t) {
  const drift = 14 * Math.sin(t * 0.7), bob = 10 * Math.sin(t * 0.9 + 1);
  g.clearRect(0, 0, W, H);
  layer(bg, 6 * Math.sin(t * 0.25), 0, 1, 1.04);
  const clue = fade(t, 13.84, 14.6) * (1 - fade(t, 20.2, 20.94));
  const stakes = fade(t, 20.94, 21.7) * (1 - fade(t, 24.3, 25.06));
  const fix = fade(t, 25.06, 25.8) * (1 - fade(t, 34.8, 35.48));
  const opening = 1 - Math.max(clue, stakes, fix);
  // spacecraft: hero in opening/problem/loop, small in stakes
  layer(craft, drift - 170 * stakes, bob - 300 * stakes, 1, 1 - 0.3 * stakes);
  // folder: opening + clue + loop
  layer(folder, -drift, 60 * clue + bob * 0.5, Math.max(opening, clue), 1 + 0.25 * clue);
  layer(page, 0, -40 + 30 * Math.sin(t * 1.3), clue, 1.05);
  // carrier wave: always on from the problem beat to the fix, pulsing
  const carrier = fade(t, 4.98, 5.8) * (1 - fade(t, 34.8, 35.48));
  layer(wave, -120 + 30 * Math.sin(t * 2.2), -430, carrier * (0.65 + 0.35 * Math.sin(t * 5)), 1.6);
  // data packets: on, vanish by "data," (9.70), resume on "science data" (33.04)
  const data = (1 - fade(t, 8.74, 9.9)) * fade(t, 4.98, 5.8) + fade(t, 33.04, 34.0) * (1 - fade(t, 34.8, 35.48));
  packets(t, clamp(data));
  // stakes: earth + travelling pulse
  layer(earth, 0, -100, stakes, 1.2);
  if (stakes > 0) {
    const p = clamp((t - 21.7) / 2.6);
    g.globalAlpha = stakes; g.fillStyle = '#F4C95D';
    g.beginPath(); g.arc(240 + 560 * p, 1500 - 980 * p, 16, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  // fix: toggle grey until "restored" (27.62), then green; dish receives resumed data
  if (fix > 0) {
    layer(toggle, 0, 240, fix, 1.3);
    if (t < 27.62) { g.globalAlpha = fix * 0.55; g.fillStyle = '#6b7280'; g.fillRect(455, 1235, 170, 70); g.globalAlpha = 1; }
    layer(dish, 0, 0, fix, 1);
  }
  label('A 45-Year-Old Fix', opening * fade(t, 0, 0.3) * (1 - fade(t, 4.2, 4.98)));
  label('Nov 2026', fade(t, 4.98, 5.6) * (1 - fade(t, 12.8, 13.84)));
  label('1981', clue);
  label('~1 day each way', stakes);
  label('Dec 19 — data back', fade(t, 31.32, 32) * (1 - fade(t, 34.8, 35.48)));
  if (logo) { g.globalAlpha = 0.95; g.drawImage(logo, W - 86, 26, 56, 56 * logo.height / logo.width); g.globalAlpha = 1; }
  const cue = CUES.findLast(q => t >= q[0])[1];
  g.font = '60px Cap'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 11;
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
