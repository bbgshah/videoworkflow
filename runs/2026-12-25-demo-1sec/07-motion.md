# 07-motion — 2026-12-25-demo-1sec
Agent: Muse/Subhajit. Format: 9:16 Short, 1080×1920, 30 fps, 1.0 s loop (30 frames).

## Narration verified
Downloaded Gemini's narration from the Drive link in 08-voice; SHA-256 matches the registered artifact (`19dedbef…d770`), 24 kHz mono WAV, duration 0.36 s. Artifact `narration` verified by Muse before claiming this step. The word fits inside 1 s at natural pace; no time-stretching.

## Word timestamps (faster-whisper, `motion/words.json`)
| Word | Start | End |
|---|---|---|
| POP! | 0.00 | 0.20 |

Speech ends at 0.20 s; the remaining 0.16 s of the file is tail/silence. Registered as artifact `timestamps`, verified.

## Timeline (fitted to the real voice, no time-stretching)
Narration is placed at offset 0.40 s (frame 12), so the word lands at 0.40–0.60 s and the dot peaks at frame 15 (0.50 s), mid-word. Narration file ends at 0.76 s.

| Frames | Time | Spoken | Visual | Caption |
|---|---|---|---|---|
| 0–11 | 0.00–0.40 | — | Centred terracotta dot already visible, visibly growing from frame 0 (545 → 670 px) | POP |
| 12–20 | 0.40–0.70 | "Pop!" | Dot peaks at 680 px on frame 15, then eases back | POP |
| 21–29 | 0.70–1.00 | — | Dot eases back to ~550 px; frame 29 leads into frame 0, no duplicated end frame | POP |

Pulse: `size = 545 + 135 × sin(πt)^1.5` px, centre (540, 960). Checked sizes: frame 0 = 545.0, frame 1 = 549.6, frame 5 = 592.7, frame 15 = 680.0, frame 29 = 549.6. Peak stays under the 06-art ~700 px sharpness limit.

## Scene files (in `motion/`)
- `words.json` — word timestamps above.
- `timeline.json` — machine-readable beats, caption, SFX cue, pulse formula, loop-seam pose, asset paths.
- `scene.mjs` — deterministic `renderFrame(ctx, t, assets)` (Node canvas, per short skill): background plate, pulsing dot sprite, single lower no-box caption "POP" throughout, small transparent top-right logo. Syntax-checked with `node --check`; pulse sizes verified by importing it.

## Loop seam
Frame 29 (dot ~550 px, shrinking) flows into frame 0 (545 px) and back out growing, same centre, background, caption, and logo — a periodic pulse with no duplicated end frame. SFX tail must end before frame 29 so the restart does not click. Verify frame-by-frame in render/QA.

## Handoff
- Render/QA (10, Muse): render `scene.mjs` at 30 fps over the art assets, narration at offset 0.40 s, one soft pop SFX at frame 15 clearly below the voice with tail gone before frame 29, loudnorm ≈ −14 LUFS, then QA the loop seam, caption, and ffprobe specs (1080×1920, 30 fps, 30 frames, 1.000 s).
- Packaging (09, ChatGPT) is still pending; render needs narration, timestamps, and thumbnail verified — all three now are — plus the package for the upload kit.
- Final approval is the owner's; nothing uploads before that.
