# B2 · Colorful Hand-Drawn / 彩色手绘风

Pass `assets/b2/approved-style-board.jpg` as the image reference for every generated asset. Matte warm paper `#EFE9DC`/`#F4EFE4`, fine irregular ink `#2B2622`, flat muted sage/terracotta/slate. Generate person-free plates; animate the stickman (`drawB2Stickman`), camera, headings, arrows and captions in code with `scripts/b-code-motion-kit.mjs`. Never bake the character into a plate.

References: `assets/b2/public-showcases/` and `assets/b2/portrait-approved-2026-11-13.mp4`. Match their quality, not their plot or compositions.

## Resolved defaults

- Warm paper, irregular fine ink contours, muted but varied colored props and recognizable hand-drawn environments. Keep spatial depth simple and graphic, with useful negative space. Avoid a sterile dashboard, glossy 3D or a black-and-white grid.
- Ordinary round-headed stickmen, sparse dot eyes and a short line mouth. Let pose, gaze, expression and story context provide identity; do not impose one costume, mascot or exaggerated anatomical recipe. Other simplified illustrated figures and person-free prop/diagram shots are welcome where the meaning needs them. Maintain the approved cast within a film, not across every unrelated story.
- Handwritten scene headings, kept out of the caption area.
- Captions, watermark and voice: follow `SKILL.md` (single caption, no label or box). No karaoke, flashing all-caps or keyword coloring unless requested.
- Restrained action SFX and background music below the narration by default; explicit user omissions and motivated silence are fine. No personal handles.

## Scene and motion decisions

Plan from the complete voice recording and actual pauses. Favor specific everyday action, amusing visual contradictions, explanatory object diagrams and a concrete payoff.  This style suits habits, attention, everyday psychology and relatable explainers; these are examples, not required subject matter. Avoid unsupported psychology labels or medical claims.

Keep the drawing language consistent, not the set. For each new story choose setting, layout, staging and viewpoints from the script; don't default to the approved room/door/clock with a front-facing figure. Before drawing, record a scene map in the shot ledger (purpose, location, viewpoint, staging or person-free subject, and the recent composition it differs from), and compare opening and dominant compositions with recent films, on paper and in sample QA. New props, heading, color, mirroring or crop is not a new environment. Indoors is fine if the space is its own; reuse within one story is fine with spatial and prop continuity. No location quota, arbitrary location changes or extra motion to disguise a repeat.

Characters need not walk, wave or articulate constantly. Use stable readable poses with intentional gaze and small reactions; excessive limb movement is not polish. Voice leads at continuous `1×` speed (verified word timings): bind every diagram node, slip, arrow, checkmark, or note reveal directly to `relWordAt(words, shotStart, ...)` so elements land on the exact spoken word rather than front-loaded `0.2s/0.5s` machine-gun bursts, while favoring progressive in-scene updates (like writing onto a standing notepad phrase-by-phrase) with **at most `1` primary subject + `1` clean prop/card (`>= 55%` `#F4EFE4` breathing room, ZERO unspoken wall callout boxes, ZERO duplicate mugs/progress bars over tabletop plates)**. Keep the main picture progressing at least every 2.5 seconds without introducing irrelevant fidgeting or merely changing subtitles.

Maintain physical contact and object ownership through every cut. A hand holding a phone/key must actually touch it; do not animate an item through fingers or a tabletop. Avoid isolated thin-line arms as a shortcut for closeups. Choose a person-free object shot or a contextual composition when anatomy adds no information. A changed viewpoint is valid; an object mysteriously teleporting is not.

Author new story-specific layered PNGs from editable drawing code or an available image tool when appropriate. Do not paste the same presenter/phone composition under unrelated speech. Retain source artwork, semantic-event ledger and layer coordinates so local fixes do not force whole-film regeneration. A flat bitmap is not an automatically articulated character.

## Portrait (9:16)

- Design plane 1280 wide, height `1280 × outputHeight / outputWidth`; compose natively, don't shrink a landscape scene.
- Safe area: left .06, right .12, top .08, bottom .18. Keep faces, props and contact inside it, above the caption band.
- Watch the encoded video at 1× on a phone-size viewport; check captions, actions and platform overlap.

---

# Detailed legacy B2 recipe

Read this only when the run has a previously approved B2 storyboard. Paths in the recipe are relative to `skills/short/` as in the original instructions. New Ink work uses the shared Codevideo style; its format overrides B2-specific measurements.

## B2 watercolor recipe

Produce a finished vertical Short on any topic in the B2 colorful hand-drawn
watercolor world, at 1080×1920, 30 fps. This skill is topic-universal: the styling,
pacing, sync, caption, watermark, and QA rules below apply whether the story
is a paradox, a mystery, a science explainer, a tech story, or history.

## Dependencies

**Binaries are not in Git.** Run `bash scripts/fetch-assets.sh` from the repo root first; if anything is still missing, report it.

Everything below ships inside this skill folder; all paths are relative
to the skill root (the folder containing this SKILL.md). No other skill
or bundle is required.

- `assets/b2/approved-style-board.jpg` — B2 style board. Pass it as an
  image reference input for every generated asset.
- `assets/b2/public-showcases/` + `assets/b2/portrait-approved-2026-11-13.mp4`
  — approved reference clips; study them before authoring.
- `references/b2-colorful-handdrawn.md` — read before authoring.
- `scripts/b-code-motion-kit.mjs` — `drawB2Stickman`, `drawB2Heading`,
  `registerBundledFonts`, easing helpers (imports
  `scripts/b-audio-mixer.mjs` and `scripts/b-word-cues.mjs`, both bundled).
  Call `registerBundledFonts(<skill-root>)`; it reads `assets/fonts/`.
- `assets/fonts/` — bundled OFL fonts (ComicNeue-Bold is registered as
  Chalk/ComicNeueBold for captions; Poppins, Caveat, AmaticSC, Anton,
  ArchivoBlack, Nunito, NotoSans also included with license texts).
- `assets/b-audio-library/audio/music/` — local authorized BGM set across moods (horror, suspense,
  wonder, warm, sad, playful); use original or user-provided tracks only,
  original files unchanged. No automatic music fetch. Credits and
  licenses in `assets/b-audio-library/CREDITS.md` + `assets/b-audio-library/licenses/`:
  copy the credit for any track used into the upload description.
- `assets/Pidailey-logo.png` — watermark logo.
- `scripts/align_words.py` — faster-whisper word-timestamp helper.
- Runtime: Node >= 22.19 + `@napi-rs/canvas` and `sharp` (see
  `package.json`; run `npm install` in the skill folder), FFmpeg/ffprobe
  on PATH, Python 3 + `faster-whisper` for alignment. Every frame is
  rendered individually and piped to FFmpeg `image2pipe`, libx264,
  yuv420p, faststart, AAC 160k.
- Image generation: the host agent's built-in image tool, with the style
  board as reference for the look; all art is code-drawn SVG.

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

### Voice
Step 07 only; format and checks are in `roles/07-voice.md`.
Trim to the last word's end + ~40 ms, then fade out over 90 ms; verify the
waveform (peak, sample jumps) in the final mix.

### Visuals — one consistent hand-drawn world
- B2 look: watercolor washes, paper texture, fine irregular ink contours
  (`#2B2622`), warm matte paper (`#EFE9DC`/`#F4EFE4`), muted
  sage/terracotta/slate palette. Study the approved style board and
  reference clips before drawing.
- **All art is code-drawn SVG** (art step, `runs/<run>/art/`), in one
  consistent style. Backgrounds are person-free 9:16 scenes; props,
  particles and breakable pieces are separate SVG layers. Code also draws
  the stickman, headings, captions and effects with the motion kit.
- **No white/cream bars, ever.** Draw scenes cover-fit with a minimum zoom
  that guarantees full-bleed 1080×1920 at any camera pan/zoom extreme.
  Verify numerically: 0% cream pixels on frame edges.
- **Measure subject positions in scene coordinates** (e.g. a subject disc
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
- Measured values: camera zoom 1.03→1.10, cubic ease-in-out; stickman scale ~1.6,
  breathing `sin(t·2.1)·3.2`; ~130 stars and ~26 `#FFD97A` fireflies where the scene
  allows; cover-fit `zoom ≥ (1+2·max(|panX|/W,|panY|/H))×1.004`.
- Environment life: parallax layers, twinkling stars / drifting
  fireflies / swaying grass as the scene allows, eased camera
  push-ins/pull-backs with gentle pan on every scene.
- **Transitions: ~0.9 s crossfade-zoom morphs** between scenes. No hard
  cuts from picture to picture.
- Breaking/tearing objects (when the story needs them): crack in place
  first (fracture lines with glowing cores, shake, grow), then detach
  with ease-out burst, tangential drift, gravity sag, decelerating
  rotation, depth scaling, motion trails, debris dust. SVG sprites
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
- Optional authorized BGM from `assets/b-audio-library/audio/music/`, ducked under voice
  (sidechain or manual gain), restrained; voice intelligible first.
- Loudnorm ≈ **−14 LUFS**, true peak ≤ −0.5 dBTP, AAC 160k stereo.
- Ending verification: speech decays naturally into clean near-silence;
  no clipping, no sample jumps, no static tail (see Voice artifacts).

## Production workflow

1. **Script + hook** per Hard rules; scene-map 4–6 scenes against script beats.
2. **Voice** (step 07), then trim the tail and take word timestamps.
3. **Assets** in one style pass per Visuals; key sprites, measure subjects, note paper borders.
4. **Animation code:** Node + `@napi-rs/canvas`, motion kit, deterministic `renderFrame(t)`, seeded RNG for particles.
5. **Render** every frame at 30 fps to FFmpeg `image2pipe` (libx264 crf ~21); mix with `b-audio-mixer.mjs`; mux AAC.
6. **QA gates (all must pass, report honestly):**
   - Contact sheet + beat frames + mid-transition frames visually
     inspected (right visual on screen for each line).
   - Opening frames at 0/0.5/1/2/4 s: action present, no bars
     (edge-pixel check), highlights inside subject discs, smooth pulse.
   - Frame-diff motion check: no static holds.
   - Audio: ending waveform clean (RMS ≈0.005, jumps ≤0.003), loudness/peak measured.
   - Motion diff every 0.5 s: mean ≈6, minimum >0.8.
   - ffprobe: 1080×1920, 30/1 fps, frame count = duration × 30.
   - Sync table verified against frames.
7. **Deliverables.** MP4, 1080×1920 thumbnail (bold ≤3–4 word text,
   full-bleed, disc-free logo), timed `.srt`, upload kit `.md`
   (title + alternate, description, lowercase hashtags at the end).
   Keep working files (render code, plates, sprites, words.json) so
   fixes don't require regeneration.

## Constraints

- **Never publish, post, schedule, or upload** without the user's
  explicit approval (in this repo, only step 12 uploads). **Never use paid credits** (image/TTS providers,
  billed Gemini) without explicit approval; the host agent's built-in
  image generation and the Gemini free tier are the default routes.
- Report remaining quality gaps honestly (e.g. pose-interpolated acting
  vs fluid hand-drawn animation, plate richness vs reference sparseness).
  Never claim sample-equivalence that QA didn't establish.
- Fixes are surgical: re-render from saved assets/code; don't regenerate
  voice or plates for a caption/logo/timing fix.
