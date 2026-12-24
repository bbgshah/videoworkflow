---
name: stickman-shorts
description: "Vertical story Shorts on ANY topic (mystery, science, history, tech, philosophy, explainer) in the B2 colorful hand-drawn watercolor style: generated painted plates + painted sprites in one consistent style pass, continuously animated stickman, Gemini Charon narration at natural pace with duration following the voice, word-synced visual beats, single lower no-background captions, small transparent Pidailey watermark top-right. Distilled from the approved Two Moons B2 Short production."
---

# Stickman Shorts

Produce a finished vertical Short on any topic in the B2 colorful hand-drawn
watercolor world, at the quality bar of the approved Two Moons Short
(45.0s, 1080×1920, 30 fps). This skill is topic-universal: the styling,
pacing, sync, caption, watermark, and QA rules below apply whether the story
is a paradox, a mystery, a science explainer, a tech story, or history.

## Dependencies

**Not all are in Git.** Fonts, music, style boards, reference clips and example plates/sprites/voice must come from the owner's local skill folders (`references/assets-manifest.md`). Check they exist before building; if missing, report it.

Everything below ships inside this skill folder; all paths are relative
to the skill root (the folder containing this SKILL.md). No other skill
or bundle is required.

- `assets/b2/approved-style-board.jpg` — B2 style board. Pass it as an
  image reference input for every generated asset.
- `assets/b2/public-showcases/` + `assets/b2/portrait-approved-2026-11-13.mp4`
  — approved reference clips; study them before authoring.
- `references/b2-colorful-handdrawn.md` and
  `references/b1-b2-b3-native-portrait.md` — read before authoring.
  `references/production-parameters.md` — measured numbers from the
  approved render; reuse them.
- `scripts/b-code-motion-kit.mjs` — `drawB2Stickman`, `drawB2Heading`,
  `registerBundledFonts`, easing helpers (imports
  `scripts/b-audio-mixer.mjs` and `scripts/b-word-cues.mjs`, both bundled).
  Call `registerBundledFonts(<skill-root>)`; it reads `assets/fonts/`.
- `assets/fonts/` — bundled OFL fonts (ComicNeue-Bold is registered as
  Chalk/ComicNeueBold for captions; Poppins, Caveat, AmaticSC, Anton,
  ArchivoBlack, Nunito, NotoSans also included with license texts).
- `assets/audio/music/` — curated BGM set across moods (horror, suspense,
  wonder, warm, sad, playful), original files unchanged. Credits and
  licenses in `assets/audio/CREDITS.md` + `assets/audio/licenses/`:
  copy the credit for any track used into the upload description.
- `assets/Pidailey-logo.png` — watermark logo.
- `examples/two-moons/` — complete worked example: `render.mjs` (the
  approved render code, paths relative), painted plates, chunk sprites,
  `words.json`, `tts.txt`. Use it as the starting template for new topics.
- `scripts/gemini_tts.py` — Gemini Charon TTS helper (needs a
  `GEMINI_API_KEY` environment variable set locally; never commit it).
- `scripts/align_words.py` — faster-whisper word-timestamp helper.
- Runtime: Node >= 20 + `@napi-rs/canvas` and `sharp` (see
  `package.json`; run `npm install` in the skill folder), FFmpeg/ffprobe
  on PATH, Python 3 + `faster-whisper` for alignment. Every frame is
  rendered individually and piped to FFmpeg `image2pipe`, libx264,
  yuv420p, faststart, AAC 160k.
- Image generation: the host agent's built-in image tool, with the style
  board as reference for every plate/sprite.

## Hard rules (user-approved, do not regress)

### Format and duration
- Vertical Shorts: **1080×1920, true native 30 fps** (every frame rendered,
  never duplicated lower-fps frames).
- **Duration follows the natural narration. Never force exact seconds.**
  Never pause-compress or `atempo` the voice to hit a target length —
  that is what made an earlier cut sound robotic and bodiless. ~90–100
  words at natural pace lands around 40–50s; that is fine.

### Hook (first 3 seconds decide the scroll)
- Frame 1 is already moving: character acting, environment alive, the
  story's central object/subject on screen. No calm setup, no
  fade-from-black, no "tonight, look up…" throat-clearing.
- The first line is a claim or question that creates curiosity
  ("Two moons hang over the hill tonight. But one of them… is fake."),
  not the start of the explanation.
- Fast-paced *action*, not fast playback: at least two visual beats in
  the first 4 seconds.

### Script
- ~90–100 words, emotional arc (wonder → unease/tension → quiet payoff),
  short declarative lines with room for real pauses.
- Honest facts: verify claims, phrase science accurately with its caveat
  in-line (e.g. most cells replaced, some brain/eye cells remain).
- End on a comment-bait question that reframes the story onto the viewer
  ("…are you still you?").
- Rebuilding a reference concept: original script and visuals only.
  Never copy another creator's footage, wording, or frame compositions.
  An inspiration credit line in the upload kit is fine.

### Voice — Gemini Charon
- Voice: **Charon** (deep American suspenseful storytelling) via the
  bundled helper (paths relative to skill root):
  `python3 scripts/gemini_tts.py speak --text-file <f> --voice Charon --model gemini-3.8-flash-tts --output <f.wav>`
  with `GEMINI_API_KEY` set in the environment (never hardcode a key).
- Direction file format that works (plain style sentences read far too
  slowly; no direction reads too fast):

  ```
  # AUDIO PROFILE
  Charon, a deep American male storyteller. Warm, grave, human.
  <emotional arc for this story, ending quiet/intimate.>

  ## THE SCENE
  <where the narrator is, what he is walking the listener through.>

  ### DIRECTOR'S NOTES
  Read ONLY the transcript. Never read these notes. Natural storytelling
  pace, about 125 words per minute. Real breaths and pauses between
  sentences. <which words land with weight; where to slow down; a longer
  thoughtful pause before the final question, asked softly.> American English.

  #### TRANSCRIPT
  <script>
  ```

- **Known artifacts — always check the take:**
  1. Charon may read the direction notes aloud despite the format.
     Transcribe the take, extract only the clean transcript portion.
  2. A full-scale **static burst** often sits right after the final word.
     Trim to just after the last word + ~90 ms cosine fade. Verify the
     waveform (peak, sample jumps) in the final mix, not just the take.
- Quota: main TTS model free tier is **10 requests/day**. Budget 1–2
  requests per Short. On 429, stop and report; do not retry in a loop.
  Flash-Lite TTS is an emergency fallback only, and must be disclosed.

### Visuals — one consistent painted world
- B2 look: watercolor washes, paper texture, fine irregular ink contours
  (`#2B2622`), warm matte paper (`#EFE9DC`/`#F4EFE4`), muted
  sage/terracotta/slate palette. Study the approved style board and
  reference clips before generating; pass the style board as an image
  reference input for every generated asset.
- **Generated painted plates + painted sprites, in ONE consistent style
  pass.** Backgrounds are person-free native 9:16 plates; the character,
  props, and particles (chunks, stones, embers, whatever the story
  needs) are painted sprites from the same pass, keyed to transparency.
- **Never hand-drawn code shapes.** No Canvas polygon chunks, no
  code-drawn moons/props pasted over painted plates — style mismatch is
  immediately visible and was rejected. Code animates and composites;
  it does not paint. (The B2 stickman himself is the skill's code
  character by design — round white head, dot eyes — driven by pose
  keyframes; see Animation.)
- **No white/cream bars, ever.** Generated plates often have a ~20 px
  cream paper border baked in. Crop it at source (~26 px) and draw
  plates cover-fit with a minimum zoom that guarantees full-bleed
  1080×1920 at any camera pan/zoom extreme. Verify numerically:
  0% cream pixels on frame edges.
- **Measure subject positions in plate coordinates** (e.g. a moon disc
  center/radius in image pixels), transform them through the exact
  camera/crop mapping per frame, and **clip glows/highlights inside the
  subject's disc** so a highlight can never extend beyond the object.
  Labels sit just under their subject, from the same measured geometry.
- Emphasis effects are **smooth pulses** (sine-squared envelope ~1.4 s,
  radial gradient, max ~20% alpha, clipped to the subject) — never
  square-wave blinking/glitch toggling.

### Animation — continuous, not a slideshow
- Something meaningful moves every second; no static holds except a
  deliberate beat. Verify with a frame-diff motion check (sample every
  0.5 s; no near-zero diffs).
- Character: pose-keyframed with eased in-between interpolation
  (idle/point/shock/climb/pull/shrug/hold or story equivalents), walk
  leg cycle when moving, body lean on effort, breathing bob, blinking
  (~every 3.7 s), gaze shifts toward the subject of the line.
- Environment life: parallax layers, twinkling stars / drifting
  fireflies / swaying grass as the scene allows, eased camera
  push-ins/pull-backs with gentle pan on every scene.
- **Transitions: ~0.9 s crossfade-zoom morphs** between scenes. No hard
  cuts from picture to picture.
- Breaking/tearing objects (when the story needs them): crack in place
  first (fracture lines with glowing cores, shake, grow), then detach
  with ease-out burst, tangential drift, gravity sag, decelerating
  rotation, depth scaling, motion trails, debris dust. Painted sprites
  only. Do not put destruction animation in the opening scene unless
  the hook line calls for it — opening subjects stay whole.

### Sync — visuals land on spoken words
- Transcribe the final narration with `scripts/align_words.py` (faster-whisper) **word-level
  timestamps**; build the whole visual timeline in real seconds against
  those word times (voice offset accounted for).
- Every visual event triggers on its exact spoken word: emphasis pulse
  on the claim word, tear on "take", slot-in on "place", bursts on
  each "another", counters holding each number on the spoken number,
  labels/highlights appearing on their phrases, ending gesture on the
  final question.
- Produce a **sync table** (time — spoken words — visual) and check it
  against extracted beat frames before delivery.

### Captions
- **Single caption only. No background, no pill, no box.** Plain ivory
  text (`#FFF8E7`, 700 56px Chalk/ComicNeueBold) with ink outline
  (lineWidth ~9, `#2B2622`) and soft shadow, centered in the **lower
  part of the frame** (baseline ≈ y 1762 of 1920), fading/sliding in
  over ~0.16 s, starting on the phrase's first spoken word.
- Short semantic phrases, not mechanical slicing. Headings/labels must
  **never duplicate caption text** — if a heading repeats the spoken
  words, delete the heading. Counters and subject labels that don't
  duplicate speech may stay.
- Timed `.srt` matching the burned captions exactly.

### Watermark
- Small **transparent** Pidailey logo top-right: drawn at
  `(W-86, 26)` sized **56×63**, alpha ~0.95, subtle shadow only
  (`rgba(10,14,24,0.45)`, blur 6, offsetY 2).
- **No circle, disc, or background shape behind it.** No top-left
  stamp/date/location text anywhere.

### Audio mix
- BGM from `assets/audio/music/`, ducked under voice
  (sidechain or manual gain), restrained; voice intelligible first.
- Loudnorm ≈ **−14 LUFS**, true peak ≤ −0.5 dBTP, AAC 160k stereo.
- Ending verification: speech decays naturally into clean near-silence;
  no clipping, no sample jumps, no static tail (see Voice artifacts).

## Production workflow

1. **Script + hook.** Write ~90–100 words, hook claim/question first,
   emotional arc, honest facts, closing viewer question. Scene-map the
   story (4–6 scenes) against script beats.
2. **Voice.** One Charon request with the direction format. Transcribe,
   extract clean transcript, trim static tail, word timestamps.
   Duration is now whatever the voice says it is.
3. **Assets, one style pass.** Generate person-free 9:16 plates per
   scene + painted sprite sheet(s) for props/particles, style board as
   reference for all. Key sprites to transparency. Measure subject
   geometry in plate coordinates; note baked-in paper borders.
4. **Animation code.** Node + `@napi-rs/canvas`, motion kit character,
   pose keyframes timed to word timestamps, atmosphere, eased cameras,
   0.9 s crossfade-zoom transitions, captions, watermark. Deterministic
   `renderFrame(t)`; seeded RNG for particles.
5. **Render.** Every frame at 30 fps to FFmpeg `image2pipe`, libx264
   crf ~21, yuv420p, faststart; mix BGM ducked + loudnorm; mux AAC.
6. **QA gates (all must pass, report honestly):**
   - Contact sheet + beat frames + mid-transition frames visually
     inspected (right visual on screen for each line).
   - Opening frames at 0/0.5/1/2/4 s: action present, no bars
     (edge-pixel check), highlights inside subject discs, smooth pulse.
   - Frame-diff motion check: no static holds.
   - Audio: ending waveform clean, loudness/peak measured.
   - ffprobe: 1080×1920, 30/1 fps, frame count = duration × 30.
   - Sync table verified against frames.
7. **Deliverables.** MP4, 1080×1920 thumbnail (bold ≤3–4 word text,
   full-bleed, disc-free logo), timed `.srt`, upload kit `.md`
   (title + alternate, description, lowercase hashtags at the end).
   Keep working files (render code, plates, sprites, words.json) so
   fixes don't require regeneration.

## Constraints

- **Never publish, post, schedule, or upload** without the user's
  explicit approval. **Never use paid credits** (image/TTS providers,
  billed Gemini) without explicit approval; the host agent's built-in
  image generation and the Gemini free tier are the default routes.
- Report remaining quality gaps honestly (e.g. pose-interpolated acting
  vs fluid hand-drawn animation, plate richness vs reference sparseness).
  Never claim sample-equivalence that QA didn't establish.
- Fixes are surgical: re-render from saved assets/code; don't regenerate
  voice or plates for a caption/logo/timing fix.

## Worked example (reference only — not a template to copy)

Two Moons (Ship of Theseus), approved final: 45.000 s, 95-word Charon
script opening "Two moons hang over the hill tonight. But one of
them… is fake. Which one?", 3 painted plates (two-moons hill, giant
Moon + ladder, village) + painted gold/pale chunk sprites, 5 scenes
with 0.9 s morphs, counter 90/50/10/0 on spoken numbers, labels
NEVER LEFT / ORIGINAL STONES on their phrases, atoms on "cells",
shrug on "are you still you?". Rejected iterations that taught the
rules above: pause-compressed robotic voice, slideshow plates with
hard cuts, code-polygon chunks, duplicate pill captions, ivory disc
behind the logo, cream plate borders showing as white bars, highlight
circle offset ~100 px from the Moon, square-wave blink, static burst
after the final word. Working example bundled at `examples/two-moons/` (render code, plates, sprites, word timings).
