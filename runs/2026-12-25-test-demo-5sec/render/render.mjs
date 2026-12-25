import { createCanvas, loadImage, GlobalFonts } from "../../../skills/short/node_modules/@napi-rs/canvas/index.js";
import { spawn } from "node:child_process";
import { renderFrame, WIDTH, HEIGHT, FPS, DURATION } from "../motion/scene.mjs";

const runDir = new URL("..", import.meta.url).pathname;
const repoDir = new URL("../../..", import.meta.url).pathname;
GlobalFonts.registerFromPath(`${repoDir}/skills/short/assets/fonts/ComicNeue-Bold.ttf`, "Chalk");

const assets = {
  background: await loadImage(`${runDir}/art/background-plate.png`),
  cube: await loadImage(`${runDir}/art/cube.png`),
  morph: await loadImage(`${runDir}/art/morph.png`),
  sphere: await loadImage(`${runDir}/art/sphere.png`),
  logo: await loadImage(`${repoDir}/skills/short/assets/Pidailey-logo.png`),
};

const out = `${runDir}/render/final.mp4`;
const ff = spawn("ffmpeg", [
  "-y", "-v", "error",
  "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
  "-i", `${runDir}/voice/narration_2026_12_25_test_demo_5sec.wav`,
  "-i", `${repoDir}/skills/short/assets/b-audio-library/audio/music/bgm-fluffing-a-duck.mp3`,
  "-filter_complex",
  "[1:a]aresample=48000,apad=whole_dur=5[voice];" +
  "[2:a]atrim=0:5,aresample=48000,volume=0.10,afade=t=in:st=0:d=0.2,afade=t=out:st=4.6:d=0.4[bgm];" +
  "[voice][bgm]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-0.5:LRA=11[aout]",
  "-map", "0:v", "-map", "[aout]",
  "-c:v", "libx264", "-crf", "21", "-pix_fmt", "yuv420p", "-r", String(FPS),
  "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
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
