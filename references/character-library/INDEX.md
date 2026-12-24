# Character Pose / Expression / Movement + Background Library

Built 2026-12-24 from 12 Sanrio reference videos (Hello Kitty and Friends), analysis only.
**Use rule: patterns only.** Original characters for any future build — do not copy character
designs, costumes, logos, artwork, or footage. Downloaded references deleted after analysis
(verified: 0 video files in this folder). No video generated, no paid calls.

## Coverage

| Batch | Videos | Duration analyzed | Poses/moves cataloged |
|---|---|---|---|
| A | pRJ-Dai3oB0 (16:9, 3:43), qOuFF4vn1RM (17.6s), bypBPa4r_rs (30.0s) | 270.6s | 64 |
| B | ZDiMmRcxYZs (16:9, 3:44), s3BNZTX_vSw (16.7s), ZwXjTCNYZVo (30.3s) | 271.2s | 56 |
| C | gWMOBlvrW5M (45.0s), XzvsHLn-Ijg (21.7s), -xPViZnfowo (46.1s) | 112.8s | 51 |
| D | ayX-SP384Sk (45s), 5oUZffml3X4 (20s), Yq1CREzlxg0 (45s) | 110s | 38 |
| **Total** | **12 videos (2 landscape long, 10 portrait Shorts), full-length, no sampling** | **~764.6s (12.7 min)** | **209 entries** |

Per-video notes (title/channel/duration/views, shot tables, timestamped poses by emotion,
backgrounds, staging, rhythm) + contact sheets/storyboards live in `batch-a/` … `batch-d/`.
Start points: `batch-a/README.md`, `batch-a/00-emotion-index.md`, `batch-b/batch-b-summary.md`,
`batch-d/index.md`.

Method: yt-dlp analysis-only download → rea-video decompose (lean, no VLM/ASR/OCR, no paid
calls) → visual review of timestamped contact sheets. Caveat: rea-video's pixel-only medium
labels mislabel flat 2D animation (code-render/3D/AI); all 12 are flat 2D — corrected visually.

## Pose / expression system (how to build the rig)

**Library unit = pose × eye-state × mouth-state × icon.** Most "new expressions" are a held
pose with one feature swapped (batch B). Generate sprite sheets accordingly, not whole new bodies.

- **Eyes carry emotion, mouths stay tiny** (A): dot → closed arc (delight) → sparkle/heart
  (love) → slanted (annoyed) → "u" (content) → spiral (dizzy) → one-eye peek → half-lid (deadpan).
- **Signature delight pose:** clasp-under-chin + closed arc eyes — most reused across all batches.
- **Silhouette emotion:** ear/head droop, body dip, sweat drop, blue-tinted shock face — must
  read in back view and at small size (A).
- **Icon layer:** ?, lightbulb, thought/scribble clouds, hearts, emphasis/shake lines, sweat
  drops, SPLAT card — silent storytelling, placed in the empty upper frame (D).
- **Deadpan contrast character:** one character freezes (half-lid/weary) while the lead emotes;
  the freeze is the punctuation (B).

### Emotion → move vocabulary (examples; full timestamped catalog in batch notes)
- **Delight/gratitude:** clasp-under-chin, arc eyes, cheek-to-cheek nuzzle (not hug), sparkle bg.
- **Sleepy:** door-answer slump, sway-dance, one-eye peek, droop ears, slow blink holds.
- **Annoyed/rivalry ladder:** slanted eyes → arms-crossed → foot tap → colour-wash reddening →
  pacing → angry scribble cloud (C outfit judging, D colouring anger ladder).
- **Thinking/idea:** desk-think, chin tap, ? pop → lightbulb, pacing-idea, proud hold-up.
- **Effort/fatigue:** repeat work cycle with worsening faces (B long-form), knitting effort,
  drag-prop, wilt/shiver/sip-relief (D weather).
- **Surprise/shock:** blue face, startle hop, huge-vs-tiny scale jump, freeze + sweat drop.
- **Smug/confidence:** mirror pose, strut entrance, sly half-smile, flight/show-off (C).
- **Contentment:** recline, sip, serene close-up, back-view looking at world, slow prop pans.
- **Physical comedy:** escalating repetition (scarf grows, deckchair relocates 3×), SPLAT,
  prop too big/small for character.

## Movement patterns
- **Entrance = personality:** strut, hop, sleepy door-answer; door-bell/prop insert first (A).
- **Prop beats: carry → place → admire**, escalating generic → personal (A); goal object gets a
  centred insert shot before the reaction (D).
- **Pair vocabulary:** side-by-side, face-to-face, back-view walk, cheek nuzzle, chorus lineups,
  edge-crop peek watchers (A/B).
- **Loops on the beat** (~140 BPM jam, A) with one-frame eye swaps; hold the funny/cozy loop
  long, cut fast around it.
- **Escalation by repetition + cut-rate:** same action 3× bigger, cuts accelerate ~3s → ~1s,
  punctuation peak, quiet think/acceptance, warm resolution, ~2s end card (D).
- **Antagonist is a thing** (blank page, one rain cloud, outfit, scarf); resolution is
  reframe/acceptance, not victory (C/D).

## Background layouts & interactions
- **Horizontal stage line anchors every set** — counter / table edge / floor line; upper-body
  acting behind it, legs/walk cycles designed out (B). ~40 background sets cataloged across batches.
- **Flat pattern fields** (stripes, scallop clouds, sprinkle wallpaper) + 2–3 parallax layers +
  foreground wipe/blocker figures: counter, TV back, door frame, shoulder (A/B).
- **Colour = emotion/temperature dial:** same empty stage, wash swaps pink→yellow→orange→red
  (anger/heat) or pink→blue-grey→sunset (weather). Background swap/relight instead of new
  animation: sparkle/pattern/dark reaction bgs, café spotlight vs lights-up, day vs night (A/D).
- **Dollhouse staging:** characters small in a big set (20–60% frame height; 10–15% for gag
  geography), ECU face-fills-frame = punctuation (A/D). Tiny-wide ↔ extreme-close alternation;
  medium is home base.
- **Huge negative space:** desk strip/horizon in lower third, top 60–70% empty for icon pops,
  sky antagonist, and platform UI (D). Top ~25% headroom minimum in portrait (C).
- **End cards:** pastel gradient + handwritten-style title + small mark, ~2s (C/D).

## Landscape → portrait porting rules
- **Landscape (16:9):** wide two/three-shots, left/right entrances, queues, counter two-shots,
  4–8-character dioramas, horizontal pans across rooms (A/B long videos).
- **Portrait (9:16):** vertical stack, heads 60–100% frame width, vertical gags (falling,
  growing scarf, stacked characters), edge-crop comedy, pans up/down instead of across.
- **Porting:** keep the stage line and character scale ratio; convert left/right entrances to
  top/bottom or edge-peek entrances; convert wide lineups to stacked tiers; move icon pops into
  the freed upper frame; keep ECU punctuation shots identical — they port 1:1.

## Timing / rhythm
- Shorts avg shot 1.68–2.4s; extremes: sub-0.5s inserts vs 2–7s holds (B). Deadpan blank-stare
  holds 1–2s (D). Longest holds are delight/cozy loops (7.3s mirror, C; 5.5s groove, A).
- Reaction-single editing: wide → object insert → reaction A → reaction B; jokes are scale,
  stillness, or repetition — all mute-readable (B).
- Trailer exception (D, 5oUZffml3X4): text-card palette flip + 0.3–1.0s proof clips + poster
  hold — good card system, poor pose source.

## Do / Don't for unique non-repeated acting
**Do**
- Storyboard a unique move per beat from the emotion vocabulary above; never repeat a cycle
  back-to-back. Vary pose, eye-state, icon, and background wash independently.
- Use scale jumps (tiny-wide ↔ ECU), stage-line acting, prop inserts, and deadpan freezes as
  punctuation instead of more loops.
- Let background colour/relight carry emotion shifts; keep background/blanket/props still while
  the character articulates (cutout rig + pose sprites, secondary ear/tail/arm-lag motion).
- Escalate by repetition-with-change (3× bigger, faster cuts), then quiet acceptance beat.

**Don't**
- Don't loop one sway/dance cycle as the whole performance.
- Don't move image regions/background with the character (region-move artifact).
- Don't copy Sanrio designs/costumes/logos/artwork — original characters, patterns only.
- Don't fill the frame: negative space + small character is the style; ECU only for punctuation.
- Don't rely on mouth acting or dialogue — eyes, silhouette, icons, colour carry it mute.

## Demo build (2026-12-24) — remaining-20% completion
- Original characters built: lavender bunny-ear hood girl (gold star pin, mint pajamas) + grey cat.
  12 girl poses + 6 cat poses, green-keyed transparent sprites in
  `~/workspace/character-demo-work/sprites/`; sheet: `demo-sprite-library.jpg`.
- Eye/mouth states covered: closed-arc, one-eye peek, slanted annoyed, dot, round surprise,
  half-lid deadpan (cat), tiny o mouth, yawn, smile. Icons: Zzz, music notes, ?, hearts, sparkles.
- Clean bedroom plate with stage line (bed right, desk left, rug foreground), colour-wash
  variants applied in render (night blue → pink wake → red annoyed → warm delight → sunrise).
- Beat grid: 150 BPM, beat = 0.4s, music enters 1.2s; unique move per 0.8s beat-pair:
  asleep → wake hop → eye rub → yawn → curious tilt (?) → grumpy crossed arms → kick →
  paw tap → head tilt (hearts) → clasp delight (sparkles) → startle ECU punch-in → acceptance wave.
  Cat counterpoint: asleep → deadpan freeze → side-eye → paw raise → puff startle → content loaf.
- Demo: `~/workspace/your_files/character-demo-10s.mp4` (10.000s, 1080x1920, 24fps).
- Known gaps: pose-flip limited animation (held poses + secondary rotation/bob/squash, no
  hand-drawn in-betweens or separate limb articulation); synthesized pluck music, not a
  composed track; characters sit in lower frame with large negative space (style-correct
  but could scale up ~15% for Shorts UI safety).
