---
name: character_shorts
description: Original-character flat pastel 2D animation Shorts (1080x1920) — pose-sprite cutout rig, unique move per beat, stage-line sets, color-wash emotion, icon pops, beat-synced music/narration. Use for cute character story/gag Shorts, reference recreations with original characters, and cast-based series. Self-contained: cast, sprites, plates, icons, fonts, music, renderer included.
---

# Character Shorts — complete model

Built from frame-level analysis of 13 reference videos (12.7+ min, 209 cataloged
poses/moves; patterns only — **original characters, never copy licensed designs,
costumes, logos, artwork, or footage**). This package is standalone: an agent with
no prior conversation can build a finished Short from this file + `references/` +
`assets/` + `scripts/` alone. Read the reference file for each stage before doing it.

## When to use
- Cute character gag/story Shorts (sleepy, annoyed, delight, rivalry, thinking…)
- Recreating a reference's structure/emotion arc with our original cast
- Series with recurring cast (see `references/cast-bible.md`: Lulu, Miso, Piko,
  Rocco, Nana, Professor Bramble)
Not for: tech footage clipping, watercolor stickman narration (other skills),
photoreal/CGI, dialogue-heavy drama (this system is mute-readable by design).

## Hard rules (quality gates — breaking any = redo)
1. **Unique move per beat.** Storyboard a different pose/expression/icon per beat
   from `references/move-catalog.md`. Never loop one sway/dance as the performance,
   never repeat a cycle back-to-back. Escalation = repetition-with-change (3× bigger,
   faster cuts), then quiet acceptance.
2. **No region-move.** Background, blanket, furniture, props stay completely still
   while characters articulate. Characters are transparent pose sprites over a clean
   plate; secondary motion (rotation/bob/squash/ear-tail lag) applies to the sprite only.
3. **Stage line anchors every set** — counter/table/floor/bed edge horizontal line;
   upper-body acting behind/above it; walk cycles designed out.
4. **Eyes carry emotion, mouths stay tiny.** Rig unit = pose × eye-state × mouth-state
   × icon (`references/expressions.md`). One feature swap on a held pose = new expression.
5. **Negative space is the style.** Character 10–60% frame height, top 25–70% empty
   for icon pops + platform UI. ECU face-fill only as punctuation. Don't fill the frame.
6. **Color = emotion dial.** Same stage, wash swaps (pink→red anger, blue-grey→sunset
   weather, night→pink wake→warm delight). Relight instead of new animation.
7. **Mute-readable.** Joke/story must read with sound off: icons, silhouette, scale,
   stillness, repetition. Narration optional, never load-bearing for the gag.
8. **Hook first:** action/curiosity in first 2s (wake hop, prop insert, scale gag),
   never a slow establishing hold. Duration follows content; 10–45s typical, 35–40s
   sweet spot for story Shorts. Never pause-compress voice to force length.
9. **Original IP only.** Patterns/grammar from references; cast designs are ours.
10. **Nothing published/posted/scheduled, no paid credits** without user's explicit approval.

## Workflow end-to-end
1. **Story first.** One-sentence gag/arc + emotion ladder (e.g. sleepy→annoyed→delight→
   acceptance). Antagonist is a thing (alarm, blank page, rain cloud), resolution is
   reframe/acceptance, not victory. If user gave a reference: analyze beats/emotion/
   timing (rea-video if available), recreate structure with original script/visuals.
2. **Cast + pair.** One expressive lead + one flat reactor (cast-bible pairing rules).
3. **Storyboard beats** with `references/storyboard-template.md`: per beat — time,
   unique move, eye/mouth/icon, plate+wash, scale/zoom, audio cue. Check no repeats.
4. **Assets.** Reuse `assets/sprites/<name>/`, `assets/plates/`, `assets/icons/`.
   New pose/plate needed → generate in cast-bible style (green-screen sheet, no green
   in character), key with `scripts/key_sheet.py`, QA halos. One consistent style pass.
5. **Timeline JSON** (schema in storyboard-template; example `examples/demo-10s.json`).
6. **Audio.** Music-only default: `scripts/music.py --bpm <120-167> --dur <s> --enter <hook>`
   or packaged bed. Narration only if story needs it — see `references/audio-voice.md`
   (Charon direction format, artifacts, quota, loudness, gentle end tail).
7. **Render:** `python3 scripts/render.py examples/demo-10s.json --out out.mp4`
   (Pillow+numpy+ffmpeg). 1080×1920, 24fps (reference-native) or 30fps; state which.
8. **QA** with `references/qa-checklist.md`: contact sheet every 0.5s, ffprobe specs,
   sync, spelling, background-still check, honest gaps in delivery message.
9. **Deliver:** MP4 + thumbnail (bold ≤4-word text, logo top-right) + upload kit
   (title options — titles drive reach — description, hashtags) + SRT if narrated.

## Camera / zoom (summary; full: references/camera-zoom.md)
- Home base medium; tiny-wide (10–15%) for gag geography; ECU face-fill = punctuation.
- Punch-in zoom on startle/joke beat only (amount ~0.55, settle by 55% of beat);
  slow push-in for wonder; zoom-out reveal for scale gag. No constant zoom drift.
- Reaction-single editing: wide → prop insert → reaction A → reaction B.
- Portrait: vertical stack, heads 60–100% width, edge-peek entrances, pans up/down.
  Landscape→portrait: keep stage line + scale ratio, lineups→stacked tiers, ECU ports 1:1.

## Timing (summary; full: references/timing-rhythm.md)
- Avg shot 1.68–2.4s; sub-0.5s inserts vs 2–7s cozy/delight holds; deadpan hold 1–2s.
- Beat grid from music BPM (150 BPM = 0.4s/beat; move per beat-pair 0.8s in demo).
- Escalation cuts accelerate ~3s→1s; punctuation peak; quiet beat; warm resolution;
  ~2s end card (pastel gradient + handwritten title) if series format.

## Audio / voice / captions (summary; full: references/audio-voice.md)
- Music enters on hook action, not before; synthesized pluck bed or licensed-free only.
- Narration voice (when used): Gemini TTS **Charon**, deep suspenseful storytelling,
  natural pace, direction format `# AUDIO PROFILE / ## THE SCENE / ### DIRECTOR'S NOTES /
  #### TRANSCRIPT`. Extract clean transcript if direction read aloud; trim static-burst
  tail + ~90ms fade; clean sentence-end artifacts; quota 10 req/day/model — budget 1–2.
- Mix: voice sharp on top, BGM low + ducked, no aggressive denoise/lowpass (dulls voice),
  loudness ≈ −14 LUFS, stereo AAC 192k, gentle ~0.8–1.2s end tail, audio never cuts abruptly.
- Captions: single, lower third, no background/pill/box, phrase-synced, heading never
  duplicates caption. Logo: small transparent Pidailey top-right, no disc, no top-left text.

## Effects (summary; full: references/effects.md)
Icon pops (?, lightbulb, hearts, sparkles, sweat, scribble cloud, Zzz, notes) in upper
negative space, float+fade; sparkle/pattern/dark reaction backgrounds; shake lines;
SPLAT card; wash transitions on emotion change; hard cuts default, morph only for
wake/transform beats (≤0.4s) — never morph as substitute for acting.

## Package map
- `references/cast-bible.md` cast, personalities, pose maps, generation prompts
- `references/move-catalog.md` all 209 distilled moves by emotion/action
- `references/expressions.md` eye/mouth/icon state system
- `references/scenes-backgrounds.md` sets, stage line, washes, interaction rules
- `references/camera-zoom.md` scales, zoom, editing, porting
- `references/timing-rhythm.md` shot lengths, beat grids, escalation
- `references/effects.md` icons, reaction bgs, transitions
- `references/audio-voice.md` music, Charon, mix, captions, logo
- `references/storyboard-template.md` beat table + timeline JSON schema + examples
- `references/qa-checklist.md` delivery gates
- `assets/sprites/<cast>/` transparent poses · `assets/plates/` sets + washes ·
  `assets/icons/` · `assets/fonts/` · `assets/logo.png` · music bed · contact sheets
- `scripts/render.py` timeline→MP4 · `scripts/music.py` bed synth ·
  `scripts/key_sheet.py` green-key slicing · `scripts/contact.py` QA contact sheet
- `examples/demo-10s.json` proven 10s demo timeline (render it to verify install)

## Known honest gaps (state in deliveries)
Pose-flip limited animation: held poses + secondary rotation/bob/squash, no hand-drawn
in-betweens or separate limb articulation. Synthesized music ≠ composed track.
Generated sprites may vary slightly per sheet — QA consistency, regenerate outliers.
