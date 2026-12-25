import { createCanvas, loadImage, GlobalFonts } from "../../../skills/short/node_modules/@napi-rs/canvas/index.js";
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { renderFrame, WIDTH, HEIGHT, FPS, DURATION } from "../motion/scene.mjs";

const runDir = new URL("..", import.meta.url).pathname;
const repoDir = new URL("../../..", import.meta.url).pathname;
GlobalFonts.registerFromPath(`${repoDir}/skills/short/assets/fonts/ComicNeue-Bold.ttf`, "Chalk");

const assets = {
  background: await loadImage(`${runDir}/art/background-plate.png`),
  dot: await loadImage(`${runDir}/art/dot.png`),
  logo: await loadImage(`${repoDir}/skills/short/assets/Pidailey-logo.png`),
};

// Thumbnail: packaged base + "POP" in the empty lower third + logo top-right.
const thumbBase = await loadImage(`${runDir}/art/thumbnail-base.png`);
const tc = createCanvas(WIDTH, HEIGHT);
const tctx = tc.getContext("2d");
tctx.drawImage(thumbBase, 0, 0, WIDTH, HEIGHT);
tctx.save();
tctx.font = "700 190px Chalk, ComicNeueBold, sans-serif";
tctx.textAlign = "center";
tctx.lineWidth = 22;
tctx.strokeStyle = "#2B2622";
tctx.shadowColor = "rgba(10,14,24,0.45)";
tctx.shadowBlur = 8;
tctx.shadowOffsetY = 3;
tctx.strokeText("POP", WIDTH / 2, 1530);
tctx.fillStyle = "#FFF8E7";
tctx.fillText("POP", WIDTH / 2, 1530);
tctx.restore();
tctx.save();
tctx.globalAlpha = 0.95;
tctx.shadowColor = "rgba(10,14,24,0.45)";
tctx.shadowBlur = 6;
tctx.shadowOffsetY = 2;
tctx.drawImage(assets.logo, WIDTH - 86, 26, 56, 63);
tctx.restore();
writeFileSync(`${runDir}/render/thumbnail.png`, tc.toBuffer("image/png"));

// Captions match the burned caption exactly: POP for the whole second.
writeFileSync(`${runDir}/render/captions.srt`,
  "1\n00:00:00,000 --> 00:00:01,000\nPOP\n");

// Audio: narration at offset 0.40 s; one soft bubble pop at frame 15 (0.50 s),
// volume 0.25 (clearly below the voice), tail faded out by 0.85 s, before
// frame 29, so the loop restart does not click. No BGM in this demo.
const out = `${runDir}/render/final.mp4`;
const ff = spawn("ffmpeg", [
  "-y", "-v", "error",
  "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
  "-i", `${runDir}/voice/narration_2026_12_25_demo_1sec.wav`,
  "-i", `${repoDir}/skills/short/assets/b-audio-library/audio/rubberduck-water-40/bubble_02.ogg`,
  "-filter_complex",
  "[1:a]aresample=48000,adelay=400,apad=whole_dur=1[voice];" +
  "[2:a]atrim=0:0.35,aresample=48000,volume=0.25,afade=t=out:st=0.25:d=0.1,adelay=500,apad=whole_dur=1[sfx];" +
  "[voice][sfx]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.0:LRA=11,aresample=48000,pan=stereo|c0=c0|c1=c0[aout]",
  "-map", "0:v", "-map", "[aout]",
  "-c:v", "libx264", "-crf", "21", "-pix_fmt", "yuv420p", "-r", String(FPS),
  "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart",
  "-t", String(DURATION), out,
], { stdio: ["pipe", "inherit", "inherit"] });

const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext("2d");
const frames = Math.round(FPS * DURATION);
for (let f = 0; f < frames; f++) {
  renderFrame(ctx, f / FPS, assets);
  const png = canvas.toBuffer("image/png");
  if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once("drain", r));
}
ff.stdin.end();
const code = await new Promise((r) => ff.on("close", r));
if (code !== 0) { console.error(`ffmpeg exited ${code}`); process.exit(code); }
console.log(`rendered ${frames} frames -> ${out}`);
