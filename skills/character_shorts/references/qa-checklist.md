# QA Checklist — Gates Before Delivery

Standalone reference for the `character_shorts` skill. Original characters only.
Every gate is pass/fail with evidence. A failed gate blocks delivery until fixed or
explicitly reported as an honest gap with user approval to ship anyway. Never claim a
spec, loudness, or sync value without measuring it.

## Gate 0 — Rights and scope

- [ ] Characters, costumes, sets, signage, logos are original; no reference design,
      artwork, footage, name, or track copied. Patterns only.
- [ ] Music/SFX licensed, royalty-free, or generated-with-rights; source logged.
      Synthesized placeholder music labelled as placeholder, not presented as composed.
- [ ] No posting, scheduling, publishing, or paid credits used without explicit user
      approval. User uploads finished reels themselves.
- [ ] Format matches request: portrait Short vs landscape vs normal video; duration
      follows narration/story, not forced exact length.

## Gate 1 — Unique move per beat (storyboard audit)

- [ ] Beat table complete (`storyboard-template.md`): every row has move, eyes, mouth,
      icon, wash/background, scale/camera, partner, audio, caption.
- [ ] No two consecutive beats share full pose×eyes×mouth×icon×wash tuple.
- [ ] No sway/dance/work cycle repeats back-to-back without a swap (eyes, icon, wash,
      scale, partner reaction). Repetition only as deliberate escalation: bigger,
      faster cuts, hotter/cooler wash, bigger reaction.
- [ ] Hook in first 0–3s: action + curiosity, fast-paced (not playback-speed increase).
- [ ] Goal object insert before judging reaction; antagonist (a thing) visible;
      one peak; quiet breath; reframe/acceptance resolution; bookend framing/wash.
- [ ] Deadpan contrast present or deliberate absence noted; partner does not swap on
      same frame as lead except chorus.

## Gate 2 — No region-move; background/blanket/props still

- [ ] Background plate locked within each shot; parallax drift (if any) slow, uniform,
      independent of character.
- [ ] No image region moves with the character. Character is cutout rig / pose sprites
      over still plate, with secondary ear/tail/arm lag only.
- [ ] Bed/blanket/rug/desk/counter/props stay still while character articulates.
      Blanket interaction uses separate held-pose layer, not dragged pixels.
- [ ] Frame-difference check: compare first/mid/last frames of each shot outside
      character bounding area; background pixels unchanged except deliberate wash/
      relight/parallax/icon. Investigate any moving edge, halo, or smeared region.
- [ ] Sprite swaps registered: swapping eyes/mouth/icon does not shift silhouette
      (except deliberate dip/droop). No green-key fringe, no transparent holes.

## Gate 3 — Expression, icon, wash readability

- [ ] Eyes carry emotion, mouths tiny; no beat relies on mouth acting/dialogue.
- [ ] One feature swap per held-pose beat; two only at peaks. Swaps on beat/cut,
      held long enough to read (`expressions.md` §8).
- [ ] Silhouette reads at tiny-wide and in back view: droop/dip/tilt present.
- [ ] Icons pop in upper negative space, one family per beat, clear of UI/logo.
- [ ] Wash dial moves one step per beat; returns warm for resolution; character palette
      constant except blue-face/grey-shiver states.
- [ ] Mute test passed: one sentence per beat written from muted phone-size viewing;
      hook/peak/final frames read as thumbnails (`timing-rhythm.md` §6).

## Gate 4 — Camera and UI safety

- [ ] Scale grammar: medium home base; tiny-wide/ECU as punctuation with held landing;
      centre-frame only for presentation/insert/card/iris.
- [ ] Zooms motivated, one direction per shot; punch-ins pair with reaction background
      decision; pans reveal new information; stage line height locked across cuts/pans.
- [ ] UI overlay mock checked at 1080×1920: top ~25% headroom, bottom ~15% no faces/
      goal object, right rail clear, captions/logo/icons safe (`camera-zoom.md` §8).
- [ ] Character scale reads on phone; dollhouse scale-up ~15% applied if expression/
      icon did not read in mock.

## Gate 5 — Audio, voice, sync

- [ ] Music-only vs narration decision recorded; narration (if any) does not carry
      picture-missing information.
- [ ] Charon narration (if any): direction in style field only, script spoken words
      only; first seconds checked — no direction read aloud.
- [ ] Static-burst tail trimmed/faded; every sentence end listened to for clicks/
      chirps/clipping; artifact cleaning logged with timestamps.
- [ ] Never pause-compressed: natural-duration narration, pauses intact; duration
      mismatch fixed by script/picture edits, not voice squeezing.
- [ ] Quota logged: Gemini TTS requests used (free tier 10/day), accepted take cached
      with script/style; no paid credits without approval.
- [ ] Voice sharp, BGM low/ducked, ambience never over words; SFX placement per
      `audio-voice.md` §3, silence preserved in holds/pauses.
- [ ] Sync: visuals synced to spoken words (word-level where narrated); expression/
      icon swaps on beats; music entry/exit as storyboarded; gentle end tail, no chopped
      decay/final word (or deliberate loop tail stated).
- [ ] Loudness measured: integrated **−14 LUFS** target, true peak with headroom;
      phone-speaker low-volume check passed. Report measured numbers, not targets.

## Gate 6 — Spelling and packaging

- [ ] Caption text proofread against locked script; single lower line, no background,
      word-synced; caption contrast checked on every wash.
- [ ] Graphic card / SPLAT / end-card / poster text proofread character by character.
- [ ] Title options proofread; no burned-in title except end-card/poster design.
- [ ] Logo small transparent top-right, no disc/circle, no top-left corner text;
      clear of icons/flight lane/UI.
- [ ] File name, folder, and delivery link correct; deliverable in its final home from
      first write, no duplicate copies drifting.

## Gate 7 — Specs with ffprobe (evidence, not claims)

Run and record output for the exact delivered file:

```bash
ffprobe -v error -select_streams v:0 \
  -show_entries stream=codec_name,width,height,r_frame_rate,avg_frame_rate,nb_frames \
  -show_entries format=duration,size,bit_rate \
  -of default=noprint_wrappers=1 <file.mp4>

ffprobe -v error -select_streams a:0 \
  -show_entries stream=codec_name,sample_rate,channels \
  -show_entries format=duration \
  -of default=noprint_wrappers=1 <file.mp4>
```

- [ ] Dimensions match spec (default 1080×1920), fps as storyboarded (e.g. 24/30),
      duration matches beat-table sum / natural narration within tolerance stated.
- [ ] Audio stream present (or deliberate silent file stated), sample rate/channels sane.
- [ ] File plays start-to-end without freeze/corruption; first and last frames correct
      (hook frame, end card/loop tail frame).

## Gate 8 — Contact sheet visual review

Generate and actually look at a timestamped contact sheet (adjust fps to duration;
1 fps for ≤45s, 0.5s for ≤20s hook/peak density):

```bash
ffmpeg -i <file.mp4> -vf "fps=1,scale=270:480,tile=6x8:margin=4:padding=4" \
  -frames:v 1 contact-sheet.jpg
```

- [ ] Every beat visible in sheet; no black/blank/duplicate frames except deliberate
      stillness holds (verify stillness rows differ by eye/icon/wash).
- [ ] No region-move smear, keying fringe, cropped face accidents, caption/logo
      collisions, wash/caption contrast failures.
- [ ] Hook, peak, resolution, final frames identified in sheet and read at thumbnail size.
- [ ] Compare sheet against storyboard rows 1:1; note any beat that drifted in move,
      scale, wash, or timing and fix or report.

## Gate 9 — Honest gaps and delivery report

State plainly, every time, what the build is and is not. Known gap classes:

- [ ] Animation method: pose-flip held poses + secondary bob/squash/rotation vs
      hand-drawn in-betweens / separate limb articulation. Name which.
- [ ] Music: composed/licensed track vs synthesized placeholder; BPM/key/source.
- [ ] Voice: Charon take count/quota, artifact cleaning done, any remaining artifact.
- [ ] Scale/UI: negative-space style vs UI-safety scale-up applied or still needed.
- [ ] Reference fidelity: what matches pattern grammar, what deliberately differs
      (original character/set), what could not be matched and why.
- [ ] Specs evidence: duration, dimensions, fps from ffprobe; loudness/peak measured;
      contact sheet reviewed.
- [ ] Nothing posted/scheduled/paid without approval; next step is user's upload or
      revision list.

Delivery message template:

```text
Delivered: <file link/path>
Specs (ffprobe): <duration>s, <W>x<H>, <fps>fps, audio <codec/rate>
Loudness (measured): <x> LUFS integrated, peak <y>
Beats: <n> unique moves, hook <...>, peak <...>, resolution <...>
Audio: music-only / Charon narration (requests used: n), music source <...>
QA: mute test pass, contact sheet reviewed, spelling checked, region-move check pass
Honest gaps: <pose-flip limits / placeholder music / scale note / other>
Not posted. Awaiting your upload / revision list.
```
