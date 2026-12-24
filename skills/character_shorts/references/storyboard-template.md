# Storyboard Template — Fillable Beat Table + Worked 10s and 35s Examples

Standalone reference for the `character_shorts` skill. Original characters only; invent
the character, borrow only pattern grammar (`move-catalog.md`, `expressions.md`,
`scenes-backgrounds.md`, `camera-zoom.md`, `timing-rhythm.md`, `effects.md`,
`audio-voice.md`). No video is generated from this document alone — it is the plan that
must pass QA gates (`qa-checklist.md`) before any render.

## 1. Storyboard header (fill first)

```text
Title (working):
Format: 1080x1920, 9:16, __ fps        Target duration: __s (follows narration if narrated)
Template: groove / sleep / reaction-gag / cozy / try-on / blank-page / weather / craft / trailer / sleep-dance
Antagonist (a thing, not a character):
Goal object (insert shot planned? Y/N):
Original lead character (design in one line, no reference copying):
Companion / deadpan contrast character:
Music: BPM __, key/mode __, entry at __s, exit/tail __, source/licence __
Narration: none / Charon script locked Y/N, quota requests planned __
Captions: none / single lower no-background, word-synced
Logo: small transparent top-right, no disc
End: end card ~2s / loop tail on motion / final emotion hold
Hook (first 0-3s, curiosity + action):
Peak beat (one only):
Resolution (reframe/acceptance, bookend framing/wash):
```

## 2. Fillable beat table

One row per beat. A beat is new only if pose, eyes, mouth, icon, wash, scale, or partner
reaction changes. No cycle repeats back-to-back. Background/blanket/props stay still;
character articulates.

| # | Time (s) | Dur | Beat job | Move (pose) | Eyes | Mouth | Icon | Wash / background | Scale / camera | Partner | Audio (music/SFX/voice) | Caption |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0.0– | | Hook | | | | | | | | | |
| 2 | | | Setup / goal insert | | | | | | | | | |
| 3 | | | Cycle 1 | | | | | | | | | |
| 4 | | | Reaction A | | | | | | | | | |
| 5 | | | Cycle 2 (bigger) | | | | | | | | | |
| 6 | | | Reaction B / deadpan | | | | | | | | | |
| 7 | | | Cycle 3 (biggest, cuts faster) | | | | | | | | | |
| 8 | | | Peak punctuation | | | | | | | | | |
| 9 | | | Quiet breath / think | | | | | | | | | |
| 10 | | | Resolution / acceptance | | | | | | | | | |
| 11 | | | End card / loop tail | | | | | | | | | |

Column rules:

- **Time/Dur:** from beat grid (BPM) or natural narration; holds vs inserts per
  `timing-rhythm.md` §3. Sum of durations = target duration; check arithmetic.
- **Move:** name from `move-catalog.md` pattern language (clasp-under-chin, drag-prop,
  one-eye peek…), adapted to original character anatomy.
- **Eyes/Mouth/Icon:** codes from `expressions.md` (E02, M01, I06…). One feature swap
  per held-pose beat; two only at peaks.
- **Wash/background:** set ID/type + wash step (`scenes-backgrounds.md` §2, §9). Stage
  line height noted if it changes.
- **Scale/camera:** tiny/dollhouse/wide/medium/close/ECU/insert/two-scale + locked/
  punch-in/push/pan/slide. UI-safe check per `camera-zoom.md` §8.
- **Partner:** deadpan freeze, watcher peek, chorus, or absent. Never both swap same frame
  unless chorus.
- **Audio:** music section, SFX placement, narration line number. Silence is a valid entry.
- **Caption:** exact caption text or `—`. Single lower line, no background.

Pre-render checks: hook ≤3s with action/curiosity · goal insert before judging reaction ·
escalation 3 cycles bigger/faster/hotter · one peak · quiet breath · bookend resolution ·
mute-readable sentences per beat · unique tuple per row.

## 3. Worked example — 10s Short (complete)

Original characters: small round-eared original character in mint pajamas + grey
companion cat. Bedroom plate: bed right, desk left, rug foreground, stage line locked,
blanket/bed still. Grid: **150 BPM, beat 0.4s, music enters 1.2s, unique move per 0.8s
beat-pair**. Music-only, no captions, small transparent logo top-right, loop-friendly
end on wave. Wash arc: night blue → pink wake → red annoyed → warm delight → sunrise.

| # | Time | Dur | Beat job | Move | Eyes | Mouth | Icon | Wash / bg | Scale | Partner (cat) | Audio |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0.0–0.8 | 0.8 | Hook stillness | Asleep side-lying in bed | E02 closed | M12 | I09 Zzz | Night blue bedroom | Medium | Asleep loaf | Silence, room tone |
| 2 | 0.8–1.6 | 0.8 | Wake cue | Wake hop sit-up, blanket still | E11 round | M02 | I08 emphasis | Night→pink flip on beat | Medium punch-in | Deadpan freeze E07 | Music enters 1.2s, pop |
| 3 | 1.6–2.4 | 0.8 | Sleepy | Eye rub, sway | E07 half-lid | M01 | — | Pink | Close single | Side-eye E16 | Music groove |
| 4 | 2.4–3.2 | 0.8 | Sleepy peak | Big yawn, arms up | E10 squeezed | M03 open | — | Pink | Close | Freeze | Yawn SFX soft |
| 5 | 3.2–4.0 | 0.8 | Curiosity | Curious head tilt at window sound | E01 dot | M02 | I01 `?` pop | Pink | Medium | Ears up | `?` pop blip |
| 6 | 4.0–4.8 | 0.8 | Annoyed rung | Grumpy crossed arms, prop lowered | E06 slanted | M08 pout | — | Red wash step | Medium | Weary half-lid | Music thins |
| 7 | 4.8–5.6 | 0.8 | Physical beat | Blanket kick (blanket layer held pose, bed still) | E06 | M06 flat | I08 shake | Red | Medium | Paw tap on beat | Thump on beat |
| 8 | 5.6–6.4 | 0.8 | Turn | Head tilt, softening | E02 arc | M01 | I05 hearts | Warm pink return | Close | Head tilt mirror | Sparkle shimmer |
| 9 | 6.4–7.2 | 0.8 | Delight | Clasp-under-chin bounce | E02 arc | M03 | I06 sparkles | Sparkle reaction bg | ECU | Content loaf | Music full |
| 10 | 7.2–8.0 | 0.8 | Startle punctuation | Freeze, lean back | E12 ring | M02 | I07 sweat | Flat yellow card | ECU punch-in | Puff startle | Startle sting |
| 11 | 8.0–9.2 | 1.2 | Acceptance breath | Acceptance wave, shoulders drop | E03 u-arcs | M01 | — | Sunrise wash, bookend bedroom | Medium wide reset | Content loaf E02 | Music gentle |
| 12 | 9.2–10.0 | 0.8 | Loop tail | Wave continues into groove sway | E02 | M01 | I10 notes | Sunrise | Medium | Paw tap | Beat re-entry clean |

Checks: 12 unique moves, no back-to-back repeat; one peak (row 10) after delight;
deadpan contrast rows 2–7; wash arc returns warm; mute sentences: slept → woke → sleepy
→ curious → grumpy → kicked → softened → delighted → startled → accepted/waved. Known
gap to state if built pose-flip: held poses + bob/squash, no hand-drawn in-betweens;
synthesized music placeholder if not composed/licensed; verify scale +15% UI safety.

## 4. Worked outline — 35s story Short

Template: weather/blank-page hybrid — antagonist is a thing, escalation ×3, inversion,
acceptance. Original character + original desk/garden set; music-only; ~125 BPM
(beat 0.48s, beat-pair ~0.96s); end card ~2s. Outline level: expand each row to full
tuple columns before render.

| # | Time | Dur | Beat |
|---|---|---|---|
| 1 | 0.0–1.0 | 1.0 | Hook insert: hands squeeze/open goal prop, no face; pop SFX; pink wash |
| 2 | 1.0–2.5 | 1.5 | Close bliss/plan: cheek-rub or clasp, arc eyes, goal thought-bubble shrinks away |
| 3 | 2.5–4.5 | 2.0 | Wide setup: place chair/desk prop, settle sit; tiny-wide geography, antagonist enters top frame |
| 4 | 4.5–6.5 | 2.0 | Cycle 1 problem: diagonal obstacle hits only lead; medium surprise o-mouth, `?` pop |
| 5 | 6.5–9.5 | 3.0 | Relocation/retry 1: drag prop across empty ground, wide; partner deadpan watcher edge-peek |
| 6 | 9.5–11.0 | 1.5 | Reaction: smug recline/determined hunch; wash yellow step |
| 7 | 11.0–14.0 | 3.0 | Cycle 2 bigger: obstacle follows, faster cuts wide→close; annoyed toss/side-eye, wash orange |
| 8 | 14.0–16.0 | 2.0 | Judging two-scale or insert: goal object insert, then deflated pout single |
| 9 | 16.0–19.0 | 3.0 | Cycle 3 biggest: frantic/shiver peak build, shake lines, spiral/ring eyes, wash red |
| 10 | 19.0–20.5 | 1.5 | Peak punctuation: SPLAT/graphic card or scale drop-in reveal; sting, then silence |
| 11 | 20.5–23.5 | 3.0 | Quiet breath: stunned stand → pacing think, thought cloud; grey wash, music thins |
| 12 | 23.5–25.0 | 1.5 | Idea/reframe: lightbulb pop + wash flip to warm pink, idea hop |
| 13 | 25.0–28.0 | 3.0 | Resolution action: proud hold-up / sip relief / nest in finished prop; hearts/sparkles |
| 14 | 28.0–31.0 | 3.0 | Acceptance wide: same tiny-wide as problem, calm posture, sunset/peach wash, partner nuzzle/loaf |
| 15 | 31.0–33.0 | 2.0 | Final emotion hold: ECU serene/content or medium admire stand; gentle music tail begins |
| 16 | 33.0–35.0 | 2.0 | End card: pastel gradient, handwritten-style title, small mark; chime under tail |

Act check: setup 4.5s, cycles/escalation 14.5s, peak 1.5s, breath/idea 4.5s,
resolution 8s, end card 2s = 35.0s. Cuts accelerate inside cycles 1→3; wash dial
pink→yellow→orange→red→grey→pink→sunset; one peak; bookend wide rows 3/14.

## 5. Narration variant notes

- Lock Charon script before boarding final timings; board picture beats to natural
  narration pauses, never pause-compress voice to fit table.
- Caption column = exact spoken line segment, single lower line, word-synced.
- Opening line = curiosity hook in normal explaining tone; pause before turn; sadder/
  quieter after. Music ducked low under voice.
- Quota: plan 1 request; cache accepted take; artifact checks in `audio-voice.md` §4.3.
