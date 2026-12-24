# Audio & Voice — Music-Only vs Narration, SFX, Charon TTS, Loudness, Captions, Logo

Standalone reference for the `character_shorts` skill. Original characters only.
Default for character Shorts is **music-only silent storytelling**; narration is an
opt-in layer that must never carry information the picture lacks.

## 1. Music-only vs narration — decision

| | Music-only (default) | Narrated (opt-in) |
|---|---|---|
| Story carried by | Pose × eyes × icon × wash × scale; mute-readable | Picture first, voice adds curiosity/emotion |
| Library evidence | Nearly all 12 reference videos: no dialogue dependence, icon pops + deadpan holds, reaction-single editing | Trailer voice/SFX unconfirmed; long-form dialogue-paced but emotion still visual |
| Use when | Gag, groove, sleep, judging, weather, craft, decorating — antagonist is a thing | Story with a turn words sharpen (memory, confession, gut-punch), title/hook needs a spoken curiosity line |
| Risk | Beat unreadable muted → fix picture, not add words | Voice explains joke, kills stillness, quota burn, artifacts |
| Test | Mute test (`timing-rhythm.md` §6) passes | Mute test passes *without* voice; voice only deepens |

Rules:

- First few seconds fast-paced with action (not increased playback speed) and opening
  line/beat creates curiosity, or viewers scroll. In music-only, hook is visual
  (kick/ECU, looming push, prop insert, goal bubble, stillness + music cue).
- Never rely on mouth acting or dialogue. If narration exists, character mouths do not
  lip-sync it unless explicitly built; voice is narrator, not character speech.
- Do not post, schedule, or use paid credits without explicit user approval. Music must
  be licensed/royalty-free/generated-with-rights; do not lift reference tracks.

## 2. Music — BPM, key, structure

Observed tempo neighbourhoods (tool estimates, unconfirmed): long-form 86–118 BPM,
café work ~103, rivalry/weather ~115, desk ~125, reaction gag ~129, try-on ~133,
jam/groove ~140, trailer/demo ~150, sleep tension ~157, cozy home ~162,
sleep→dance ~167 BPM in G minor (breakdown measurement; half/double 83.4/333.4 also
possible). Beat-grid conversions: `timing-rhythm.md` §2.

| Mood | BPM guidance | Key/mode guidance* | Arrangement |
|---|---|---|---|
| Cozy decorating / craft | 120–162, picture cuts slower than music | Major, warm pluck/piano | Gentle loop, no drop; holds carry |
| Groove / jam / dance | 140–167 | Minor groove (e.g. G minor neighbourhood) or major funk | Beat-forward; loops/swaps land on beat |
| Reaction gag | 125–140 | Major, light pizzicato/pluck | Stops/starts for blank-stare pause |
| Sleep tension | 150–160 bed under stillness, or sparse | Minor, soft | Fast bookends, near-silence in hold |
| Anger escalation | 115–130, intensity rises not tempo | Minor, adding layers per rung | Wash heat + arrangement density together |
| Weather acceptance | ~115 | Major → minor rain → major sunset feel | Grade follows wash dial |
| Sincere/night payoff | 86–103 | Major warm, sparse | Slower holds, gentle end tail |
| Trailer cards | ~150 | Punchy major/minor flip with palette | Card hits, proof-clip stingers |

\* Key guidance is production guidance, not observed fact, except the G minor sleep-dance
measurement. Choose key for mood; do not claim reference tracks' keys beyond that.

Structure rules:

- Music is **one bed laid in post across cuts**, not restarted per shot. Section changes
  (intro/groove/peak/resolution) align to story acts, not every cut. In the sleep-dance
  breakdown, music covered ~52% of duration (entry as wake cue, exit before end) and
  only ~20% of cuts landed on beats — section placement matters more than cut-to-beat.
- Plan **music entry** in storyboard: immediate hook, delayed entry (demo: enters 1.2s
  at 150 BPM), or wake-cue entry after stillness. Plan exit: gentle tail/fade (§6).
- Loops sit on beat; expression/icon swaps land on beats; story cuts land where they read.
- Synthesized pluck placeholder music is a known demo gap — label it as such; a composed/
  licensed track is required for publish quality. State which was used in delivery.

## 3. SFX placement

SFX punctuate visual beats; they never explain them. Keep density low: one SFX family
per beat, none under deadpan/sleep holds except the cue that breaks them.

| SFX | Placement | Beat |
|---|---|---|
| Door bell / entrance chime | Exactly on entrance insert cut, identical each arrival | Entrance punctuation rhythm device |
| Pop / blip | Same frame as icon pop (`?`, lightbulb, hearts) | Icon grammar; lightbulb slightly brighter than `?` |
| Sparkle shimmer | With sparkle cluster / ECU placing / offering insert | Precious/delight, low volume |
| Whoosh | Foreground wipe pass, flyer overhead, whip-pan entrance | Transition only |
| Puff | Puff-cloud wipe fill | Transformation |
| Splat / thud | Graphic card frame, then reveal | Impact peak |
| Scribble scratch | Frantic scribble peak, rising with wash | Anger ladder top rung |
| Rain patter / shaft hiss | While rain shaft on character; stops in shade | Weather antagonist presence |
| Heat shimmer / sizzle (subtle) | Heat insert / wilt | Overheating; keep cartoon-light |
| Sip / straw | Juice-sip relief contact | Acceptance |
| Chair drag scrape | Each relocation traverse, same sound | Repetition gag identity |
| Startle sting / emphasis hit | Startle sit-up, ring-eye shock freeze | Peak punctuation, short |
| Soft thump / pat | Self-pat ECU loop tail, belly-tap groove | On beat, loop-friendly |
| Yawn / breath (if voiced) | Wake beat only | Sleep→wake; do not fill stillness |
| End-card chime | End card in, under gentle tail | Brand beat, never over gag |

Mix rules: SFX under music bed except peak sting/SPLAT; no SFX on every cut; silence is
an effect — blank-stare pause, sleep hold, and pre-peak breath stay quiet so the next
sound lands.

## 4. Narration voice — Charon (Gemini TTS)

House narration voice: **Gemini TTS voice Charon** — deep American suspenseful
storytelling delivery. Rejected alternatives (gravelly British, preset voices) are not
to be substituted without user approval.

### 4.1 Direction format

Keep direction **out of the spoken script**. Direction read aloud is a known artifact:
if bracketed/style text appears in the script field, the model may speak it. Use
separate fields:

```text
VOICE: Charon
STYLE (direction field only — never in script):
  Deep American suspenseful storytelling. Natural pace, never rushed.
  Start in a normal explaining tone — no sad voice, no sad music under opening.
  Pause before the turn. Get progressively sadder/quieter after the turn.
  Emotional, not theatrical. Let sentences breathe.
SCRIPT (spoken words only — no brackets, no labels, no stage directions):
  <line 1>
  <line 2>
  ...
```

- Punctuation and line breaks carry pauses. Ellipsis/comma for short pause, line break/
  paragraph for longer pause before gut-punch turn (e.g. normal explanation, then pause,
  then the turn line). Test pause length in the generated audio; adjust punctuation, do
  not time-compress (§4.3).
- Write script for the ear: short sentences, curiosity hook in line 1, no tongue-twisters,
  numbers/names spelled as they should sound. Spell-check before generating — a TTS
  misread of a misspelling burns quota.
- One narration take per video by default (see quota). Lock script, style, and duration
  target before generating. Duration follows natural narration; do not force an exact
  length by speeding voice or compressing pauses — re-board picture beats to voice.

### 4.2 Quota discipline

- Gemini TTS main free tier: **10 requests/day**. One long narration nearly uses a
  day's quota.
- Therefore: final script first, one generation, cache the audio file with script/style
  hash, reuse across picture revisions. Short voice sample only if voice/style is
  genuinely undecided — it still counts.
- Never burn requests on placeholder lines, repeated identical takes, or per-sentence
  generation when one take will do. If a take fails artifact checks (§4.3), fix script/
  style cause first, then regenerate once.
- Report quota use in delivery (requests used, remaining if known). No paid credits
  without explicit user approval.

### 4.3 Artifacts — direction read aloud, static tail, sentence ends

Check every take head-to-tail before picture lock:

1. **Direction read aloud:** listen to first seconds. If style/direction/labels are
   spoken, discard take, move all direction to style field, strip brackets/labels from
   script, regenerate. Never edit around spoken direction by cutting mid-word.
2. **Static-burst tail:** Charon takes may end with a static/noise burst tail.
   **Trim and fade the tail**: cut after final word's natural decay, apply short fade-out
   (tens of ms) so no click/burst remains, keep gentle end tail (§6) from music/room,
   not from artifact.
3. **Sentence-end artifacts:** listen to every sentence end for clicks, chirps, clipped
   consonants, breath pops, pitch drops. Clean by trimming artifact frames and micro-
   fading joins; if artifact sits on the word itself, regenerate that take (quota-aware)
   rather than processing the word into mush.
4. **Never pause-compress:** do not squeeze pauses between sentences to hit a duration.
   Natural-duration narration only. If video is too long, cut script lines or picture
   beats; if too short, add a held beat/breath, not stretched voice.
5. **Sharp voice, ducked BGM:** narration stays sharp/intelligible; background music low
   and ducked under voice, ambience never prominent over words. Revert any mix where
   ambience/music competes with narration.
6. Keep an untouched master of the accepted take; all trims/fades on a copy, logged with
   timestamps so revisions do not require regeneration.

## 5. Mix and loudness

- **Integrated loudness target: −14 LUFS** for the final Short (platform-normalised
  neighbourhood; loud enough without pumping). True-peak ceiling: keep peaks below
  clipping with headroom (aim ≤ −1 dBTP as production guidance).
- Reference measurement for calibration only: sleep-dance breakdown measured
  −18.8 dBFS loudness, peak −0.9 dBFS, music as bed across cuts. That is a source
  measurement, not the house target — house target remains −14 LUFS integrated.
- Voice (if present) sits clearly above ducked music; music-only mixes keep beat/SFX
  balanced so icon-pop SFX read on phone speakers.
- Check mix on phone speaker at low volume: hook, peak sting, final line/beat, and
  caption-independent story must survive. Mono compatibility: no essential SFX panned
  hard to one side.
- Measure final file loudness/peak and report numbers in delivery; do not claim −14 LUFS
  without measurement (QA gate).

## 6. Gentle end tail

- End on warmth/acceptance/defeat hold, then gentle tail: music fades/decays, final
  narration line gets its natural pause after it, picture holds 0.5–2s (end card ~2s if
  used) before file ends. Never chop reverb/decay or final word.
- Loop-tail alternative: end on motion with clean beat re-entry (self-pat, wipe exit);
  tail is then short by design — state loop intent in storyboard so QA does not flag it
  as abrupt.
- Static-burst trim (§4.3) happens before tail fade; artifact is never part of the tail.

## 7. Captions and logo (house packaging)

- **Captions: single lower line, no background.** One line at a time, lower frame,
  word-synced to narration when narration exists (word-level sync; visuals synced to
  spoken words). No caption box/background plate, no top captions, no multi-line stack.
- Music-only Shorts: no captions unless a title/hook line is deliberately burned in as
  graphic card text; do not caption SFX or invent dialogue.
- Caption spelling is a QA gate: names, title words, SPLAT/card text, and caption text
  proofread against script. Caption colour must contrast every wash (yellow/red/pale
  washes included) without adding a background.
- **Logo: small transparent logo top-right, no disc/circle, no top-left corner text.**
  Transparent background only; keep clear of icon pops, flight lane, and platform UI.
  Logo does not animate unless storyboard says so.
- Titles matter for reach: propose strong title options with delivery when asked; title
  text is not burned into frames except end-card/poster designs.
