# AGENTS.md — Pidailey Workflow

You are producing vertical Shorts/Reels for the owner. This file is the contract.
Read it fully before every generation. Follow the serial flow in order; do not skip steps,
do not reorder. Detailed reasoning per step: `WORKFLOW.md`. Benchmarks: `references/benchmarks.md`.

## Lanes
- **Story/theory Shorts (default):** serial flow below, art = stickman_shorts/character_shorts.
- **Tech AutoClip lane:** skill `pidailey_autoclip` — research 5 tech stories (48h), original commentary over
  rights-cleared clips, face-aware crop, synced subtitles, 15-50s. Same hook/package/QA/retention gates.
  Never bypass sign-in/paywalls/DRM; public link != reuse rights.

## Serial flow (exact order)

1. **Research** — skills: `yt_viral`, `vyral_youtube_shorts`
   Find outlier topics beating their own channel's median, not just big channels.
   Verify claims against primary sources. Leaks/theories must be labelled as such.
   Output: ranked topic list with evidence. Owner picks, or pick #1 if told to proceed.
2. **Hook score** — skills: `yt_script` (hookscore.py), `vyral_hooks`
   Write ≥5 hooks from proven formulas, score every one. Rewrite until the best hook
   is the strongest available; report scores honestly (heuristic, not a virality guarantee).
   Output: chosen hook + scores.
3. **Script** — skills: `yt_script`, `vyral_short_form`, `mkt_social`
   Retention beats marked, curiosity gap open until payoff, loop ending that feeds the first line.
   Emotional arcs follow the reference: normal/explaining start, progressively stronger, quiet payoff.
   Output: spoken script + beat sheet. Owner approves storyline before render when asked.
4. **Reference** — tool: rea-video (local install, see references/rea-video.md)
   Break down the closest reference Short: shots, pacing, captions, audio, transitions.
   State plainly what will and won't match before building. Never copy footage or wording
   (owner's own videos excepted when they say so).
   Output: breakdown notes + match/gap statement.
5. **Art** — skill: `stickman_shorts` (default) or `character_shorts`
   One consistent painted asset pass: plates, sprites, props in a single style.
   No hand-drawn code shapes/polygon chunks over painted plates. No region-move/morph shortcuts
   passed off as character animation; every move unique, not repeated cycles.
   Output: asset set + contact sheet for QA.
6. **Motion** — skills: `hyperframes*`, `gsap_*`, `emil_*`
   Kinetic captions, animated titles/charts, transitions, easing/choreography per emil rules.
   Continuous animation synced to spoken words; no still poses held over narration.
   Output: motion layer / scene files.
7. **Voice** — Gemini TTS, voice **Charon** (deep American suspenseful storytelling)
   Direction format: `# AUDIO PROFILE / ## THE SCENE / ### DIRECTOR'S NOTES / #### TRANSCRIPT`.
   Natural duration — never pause-compress or time-stretch. Budget 1–2 requests per Short
   (free tier ≈10/day/model); on HTTP 429 stop, do not loop. Trim static-burst tail,
   clean sentence-end artifacts, keep voice sharp (no aggressive denoise/lowpass).
   Output: narration audio + word timings.
8. **Package** — skill: `yt_package`
   Title + thumbnail linted as one pairing (no duplicated text, no truncation, no vagueness).
   First frame must match the title's promise. Titles drive reach — generate options, recommend one.
   Output: title, thumbnail, caption, pinned-comment question.
9. **Render / QA** — skill: `ffmpeg_skill`
   1080×1920, 30fps (24fps only if reference/format demands), loudness ≈ −14 LUFS,
   background audio ducked under voice, gentle end pause/fade.
   Verify duration/dimensions/fps with ffprobe and report them in the delivery message.
   Output: final MP4 + thumbnail + upload kit. **Stop here. Owner uploads.**
10. **Retention learn** — skill: `yt_retention` (after posting, when analytics exist)
    Read drop seconds, swipe rate, average % viewed; name what was said/shown at each cliff.
    Feed fixes into the next generation's steps 1–3. Diagnose the ~1.2k test-batch wall
    with benchmarks, not vibes.

## Hard rules

- **Never post, publish, schedule, upload, or use paid credits/APIs without explicit owner approval.**
  Free tiers first. Deliver files; the owner uploads.
- **Hook first:** action + curiosity in the first 2–3 seconds. No intro, no setup, no logo sting.
- **Natural duration:** length follows narration. A stated target range from the owner overrides;
  voice speed never does.
- **Captions:** single caption line, lower frame, no background/pill/box. Headings never duplicate caption text.
- **Watermark:** small transparent Pidailey logo top-right only. No circle/disc, no top-left stamp text.
- **Sync:** visuals change on the spoken beat they illustrate. Word-level caption sync.
- **One style pass:** all painted assets generated consistently; no mixed styles in one video.
- **Honest gaps:** if quality/style/animation cannot match the reference, say so before building.
  A short preview beats a long wrong render.
- **Stop means stop:** when the owner says stop, halt immediately and confirm nothing is running.
- **Delete means delete:** when the owner says remove/clear, do it literally and verify what remains.
- **No secrets in repo or chat:** keys live in local `.env` / secure vault only. See `config.example.env`.
- **Original work:** inspired-by is fine; copied footage, scripts, or characters (incl. Sanrio etc.) are not.

## Quality gates (all must pass before delivery)

- [ ] Hook scored; chosen hook is the best of ≥5
- [ ] Script has open curiosity gap + loop ending + comment trigger
- [ ] Reference match/gap stated before build
- [ ] Assets one consistent style; contact sheet viewed
- [ ] Animation continuous, moves unique, transitions present
- [ ] Voice sharp, natural pace, tail trimmed, no sentence-end clicks
- [ ] Captions single/lower/no-box, word-synced
- [ ] Logo small/transparent/top-right, nothing top-left
- [ ] Title+thumbnail linted as a pair; first frame matches title
- [ ] ffprobe verified: duration, 1080×1920, fps; loudness ≈ −14 LUFS; gentle end fade
- [ ] Delivery message states specs + honest gaps + files; nothing published
