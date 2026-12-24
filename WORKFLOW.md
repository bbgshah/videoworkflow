# WORKFLOW.md — Step-by-step reasoning

Companion to `AGENTS.md` (the contract). This file explains *why* each step exists,
what goes in, what comes out, and the gate that must pass before moving on.
Benchmarks referenced below live in `references/benchmarks.md`.

## Why this order

Decisions get more expensive as you go: topic → hook → script are text (cheap to change);
art, motion, voice, render are production (expensive). So every cheap decision is measured
and locked before production starts, packaging is decided before rendering so the first frame
can match the title, and analytics from the last video feed the next one's research.
Skipping early steps is how you get a beautifully rendered video nobody watches.

---

## 1. Research — `yt_viral`, `vyral_youtube_shorts`

**Why:** Shorts distribution is a test-batch system (~1–2k seed viewers, then expand or stop).
The topic must already have proven demand in the niche; originality comes from format, not topic gambling.
Rank by outlier multiple over each channel's own median — a 500k video on a 7k-median channel
teaches more than a 2M video on a 2M-median channel.

- **Inputs:** niche (default: MCU/franchise leaks, theories, explainers), recency window, owner constraints.
- **Do:** collect niche Shorts, compute median multiples, verify factual claims at primary sources,
  label leak/theory/speculation explicitly, check saturation (same angle posted 50× = dead).
- **Output:** ranked topics with evidence links, angle per topic, saturation note.
- **Gate:** ≥3 viable topics or an honest "nothing strong today"; no unverified claim presented as fact.

## 2. Hook score — `yt_script` (hookscore.py), `vyral_hooks`

**Why:** viewed-vs-swiped in the first seconds is the biggest test-batch gate.
A hook scorer is a heuristic — good at spotting weak hooks, coin-flip at picking viral ones —
so use it to eliminate weakness, not to promise outcomes.

- **Inputs:** chosen topic + angle.
- **Do:** ≥5 hooks across formulas (impossible claim, mistake, number, curiosity gap, direct address);
  score all; rewrite the best against its weakest dimension (specificity/address/stakes/curiosity/brevity).
- **Output:** chosen hook, all scores, weakest-link note.
- **Gate:** chosen hook beats the first draft; hook promises only what the video pays off.

## 3. Script — `yt_script`, `vyral_short_form`, `mkt_social`

**Why:** retention is engineered, not hoped for: open loop early, escalate, pay off late,
end where the beginning starts (rewatch/loop is the strongest expansion signal).

- **Inputs:** hook, topic evidence, target length range if owner stated one.
- **Do:** spoken script with retention beats marked (hook → escalation → turn → payoff → loop line);
  visual beat per spoken beat; comment-trigger question; emotional arc matched to genre
  (explainers start normal, not sad; gut-punch lands after a pause).
- **Output:** script + beat sheet (time, line, visual, caption).
- **Gate:** owner approves storyline when they asked to see it first; no beat is filler.

## 4. Reference — rea-video

**Why:** matching a proven reference's pacing/structure beats inventing structure.
Breakdown first also forces honesty about what this pipeline can and cannot reproduce.

- **Inputs:** closest reference Short (owner-supplied or research winner).
- **Do:** shot-by-shot breakdown (shots, durations, captions, audio, transitions);
  write match/gap statement; original script/visuals inspired by concept — never copied.
- **Output:** breakdown notes + match/gap statement.
- **Gate:** gaps stated to owner before production; average shot length noted (Shorts norm ≈1.7–2.4s).

## 5. Art — `stickman_shorts` (default) / `character_shorts`

**Why:** one consistent painted style is the channel's signature and the quality bar.
Mixed styles, code-drawn shapes over plates, or region-move shortcuts read as cheap instantly.

- **Inputs:** beat sheet, reference style notes.
- **Do:** single asset pass — plates, sprites, props, icons; contact sheet; check every beat has its visual.
- **Output:** asset set + contact sheet.
- **Gate:** contact sheet viewed; style consistent; no placeholder shapes; moves planned unique per beat.

## 6. Motion — `hyperframes*`, `gsap_*`, `emil_*`

**Why:** continuous, well-eased motion synced to words is what separates this from a slideshow.
HyperFrames renders HTML/CSS/GSAP frame-exact to MP4; emil rules govern timing/easing/choreography.

- **Inputs:** assets, beat sheet, word timings (or script timings pre-voice).
- **Do:** kinetic captions (single, lower, no box), animated titles/charts, transitions between beats,
  camera moves (push-in/pull-out) with intent, scale punctuation and negative space.
- **Output:** scene files / motion layer.
- **Gate:** no still pose held over narration; every cut/transition motivated; caption sync checked.

## 7. Voice — Gemini TTS Charon

**Why:** Charon is the house voice (deep American suspenseful). Natural pace carries emotion;
time-stretched voice sounds robotic and was rejected. Quota is scarce, so script locks first.

- **Inputs:** locked script, emotion arc.
- **Do:** one directed take (`# AUDIO PROFILE / ## THE SCENE / ### DIRECTOR'S NOTES / #### TRANSCRIPT`);
  extract clean transcript timing; trim static tail + fade; fix sentence-end artifacts;
  keep sharpness (light processing only). On 429: stop, report reset time, never loop.
- **Output:** narration WAV + word timings.
- **Gate:** listened/checked waveform; no direction notes read aloud; duration = natural.

## 8. Package — `yt_package`

**Why:** titles drive reach; title+thumbnail+first frame are one promise.
Deciding package before render lets frame 1 match the title instead of contradicting it.

- **Inputs:** script, hook, key visual.
- **Do:** title options linted with thumbnail text as a pair (duplication/truncation/vagueness);
  thumbnail in house style; caption + pinned-comment question.
- **Output:** recommended title + alternates, thumbnail, caption kit.
- **Gate:** no title/thumbnail text duplication; first-frame plan matches title.

## 9. Render / QA — `ffmpeg_skill`

**Why:** deterministic specs and loudness; verified delivery, not assumed delivery.

- **Inputs:** motion layer, voice, music/SFX, logo, package.
- **Do:** composite 1080×1920, 30fps; BGM ducked under voice; ≈−14 LUFS; gentle end pause/fade;
  compliance check; ffprobe verify; watch/contact-sheet final frames.
- **Output:** final MP4 + thumbnail + upload kit + spec report.
- **Gate:** AGENTS.md quality checklist all ticked; specs stated; **nothing published** — owner uploads.

## 10. Retention learn — `yt_retention`

**Why:** the test batch already graded the video; read the grade properly.
Drop seconds + what was said/shown there beats any pre-posting score.

- **Inputs:** analytics export/screenshots (views, stayed %, swipe %, avg view duration, likes/comments/shares/subs).
- **Do:** locate cliffs (0–5s hook leak, mid slide, end drop), compare vs benchmarks,
  diagnose 1.2k-wall cause (swipe vs duration vs engagement vs wrong test audience),
  write 3 concrete changes for the next video.
- **Output:** diagnosis + next-video fix list, filed into next run's steps 1–3.
- **Gate:** every fix traces to a metric; no generic advice.

---

## Failure handling

- **Quota/429 (voice or APIs):** stop that step, report reset time, offer to continue other steps.
- **Reference can't be matched:** say so at step 4, propose closest achievable version, owner decides.
- **Render too slow (CPU-only machines):** preview first 10s for approval before full render.
- **Owner says stop:** halt everything, confirm nothing running, keep files as-is.
- **Any paid step appears:** pause and ask. Default answer is the free route.
