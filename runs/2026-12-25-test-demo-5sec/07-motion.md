# 07-motion — 2026-12-25-test-demo-5sec
Agent: Muse/Subhajit. Format: 9:16 Short, 1080×1920, 30 fps, 5.0 s loop (150 frames).

## Narration verified
Downloaded Gemini's narration from the Drive link in 08-voice; SHA-256 matches the registered artifact (`42674ae8…ce4`), duration 2.23 s. Registered artifact `narration` verified by Muse before claiming this step.

## Word timestamps (faster-whisper, `motion/words.json`)
| Word | Start | End |
|---|---|---|
| Can | 0.00 | 0.12 |
| you | 0.12 | 0.26 |
| spot | 0.26 | 0.52 |
| the | 0.52 | 0.68 |
| loop | 0.68 | 0.92 |
| before | 0.92 | 1.30 |
| five | 1.30 | 1.60 |
| seconds? | 1.60 | 1.88 |

Speech ends at 1.88 s; the remaining narration tail is silence. Registered as artifact `timestamps`, verified.

## Timeline (fitted to the real voice, no time-stretching)
| Time | Spoken | Visual | Caption |
|---|---|---|---|
| 0.00–0.92 | "Can you spot the loop" | Cube already falling on frame 1, centred, fully visible | CAN YOU SPOT THE LOOP |
| 0.92–1.30 | "before" | Cube reaches centre, morph begins | BEFORE 5 SECONDS? |
| 1.30–1.88 | "five seconds?" | Morph completes into sphere | BEFORE 5 SECONDS? |
| 1.88–3.20 | — | Sphere bounces gently in place | — |
| 3.20–4.20 | — | Sphere bounces up, exits top, morphing back to cube while leaving frame | — |
| 4.20–5.00 | — | Cube re-enters from top into the exact opening pose and velocity | — |

## Scene files (in `motion/`)
- `words.json` — word timestamps above.
- `timeline.json` — machine-readable beats, captions, loop-seam pose, asset paths.
- `scene.mjs` — deterministic `renderFrame(ctx, t, assets)` (Node canvas, per short skill): background plate, cube/morph/sphere sprite crossfades, single lower no-box captions, small transparent top-right logo. Syntax-checked with `node --check`.

## Loop seam
Opening pose: centre (540, 620), size 620, rotation −6°, falling. The last keyframe returns to the same pose with the same downward motion, captions off, background and logo static — frame 149 must flow into frame 0. Verify frame-by-frame in render/QA.

## Handoff
- Render/QA (10, Muse): render `scene.mjs` at 30 fps over the art assets, mix narration (offset 0.0 s) with any SFX/BGM ducked under voice, loudnorm ≈ −14 LUFS, then QA the loop seam, captions and ffprobe specs.
- Packaging (09, ChatGPT) is still pending; render needs narration, timestamps and thumbnail verified — all three now are — plus the package for the upload kit.
- Sprite size note from 06-art stands: object stays ≤ ~660 px on screen to avoid softness.
- Final approval is the owner's; nothing uploads before that.
