# INSTRUCTIONS.md - skills, setup, rules

# AGENTS.md — Pidailey Workflow

## ⚠️ AGENT LOCK — READ FIRST
Gemini=01 Researcher,08 Voice,11 Analyst | ChatGPT=02 Hook,09 Package | Claude=03 Script,04 Critic | Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA | Owner=approvals/upload.
Wrong agent asked → reply exactly: `Please report to "Agent name" for that.` Finished → `Done, go to (Agent Name) for (Task).`


You are producing vertical Shorts/Reels for the owner. This file is the contract.
Read `INSTRUCTIONS.md` first, then this file, then only your role file. Follow the serial flow in order; do not skip steps,
do not reorder. Detailed reasoning per step: `INSTRUCTIONS.md`. Benchmarks: `references/benchmarks.md`.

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

## Multi-agent mode (GitHub as shared codebase + task board)

Multiple agents (Muse, Claude, GPT, Gemini, …), each MCP-connected to this repo with write
access, split the serial flow by role so no single agent carries the whole history — this
reduces work and token exhaustion per agent.

- **Roles:** `roles/01-researcher.md` … `roles/11-analyst.md`. Each role file defines mission,
  read-only inputs, write-only output, claim protocol, done criteria, commit format.
- **Runs:** one folder per video, `runs/<YYYY-MM-DD-topic>/`, copied from `runs/_template/`
  (see `runs/README.md`). Handoff is via numbered report files `01-*.md` … `11-*.md`.
- **Claim before work:** pull latest, check `runs/<run>/STATUS.md`, set your row to
  `claimed` + your agent name + time, commit+push immediately. Already claimed = stop.
- **One writer per file:** write only your numbered report, your STATUS row, and your assets.
  Never edit another agent's report; disagree inside your own report.
- **Read narrowly (token saving):** your role file + previous report + named skills only.
  Do not read whole repo, other runs, or full conversation history.
- **Owner gates:** storyline approval after script/critic (03/04), final approval after
  render/QA (10). No agent publishes, schedules, uploads, or spends paid credits — ever,
  without explicit owner approval. Owner uploads.
- **Blocked:** set STATUS state=`blocked`, explain in your report, stop. Do not skip steps
  or do another role's step unless owner reassigns it in STATUS.
- **Commits:** `run(<run>): claim <step> <role>` and `run(<run>): <step> <role> — <result>`.
- **Tell owner the next move (mandatory):** owner guide + copy-paste prompts live in
  `README.md`. After finishing your step, your reply to the owner must END with exactly
  exactly: `Done, go to (Agent Name) for (Task).` (fill in agent + task) plus that role's copy-paste prompt from `README.md`,
  filled with this run folder. If blocked or an owner approval gate is next (topic
  after 01, storyline after 04, final after 10), end instead with
  `⛔ Blocked / approval needed: <what owner must decide>` and do not route onward.
  Never end a reply without telling the owner the next move.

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
- **Run cleanup:** `runs/<run>/` is temporary flow state. After owner final approval + upload, analyst (11) archives summary to `runs/_archive/<run>.md` (topic, hook, title, specs, analytics lesson) then deletes the run folder in same commit. Never delete before final approval.
## Agent lock (mandatory)
Assignment: Gemini=01 Researcher,08 Voice,11 Analyst; ChatGPT=02 Hook,09 Package; Claude=03 Script,04 Critic; Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA; Owner=approvals/upload.
If asked to do a step not designated to you, do NOT do it. Reply exactly: `Please report to "Agent name" for that.` (fill designated agent), then give copy-paste prompt from README.md. Only owner can reassign, by editing this assignment + STATUS.
## Muse / Subhajit — designated roles only
Roles: 05 Reference, 06 Art, 07 Motion, 10 Render/QA + final approval request.
Install/load ONLY: stickman_shorts, character_shorts, hyperframes, hyperframes_cli, gsap_core, gsap_timeline, emil_animate, emil_choreograph, ffmpeg_skill (+ rea-video local, HyperFrames framework local, logo restore).
Do NOT install/load yt_*, vyral_*, mkt_* or other agents' skills. If asked for their step, reply: `Please report to "Agent name" for that.`
After reset: clone repo, read INSTRUCTIONS.md → AGENTS.md → roles/05,06,07,10 only, run scripts/install.sh + restore-assets.sh, then wait for run STATUS handoff.


---
# INSTRUCTIONS.md — Step-by-step reasoning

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


---
# INSTRUCTIONS.md — Install every skill + missing pieces

This repo contains **64 skills** as plain folders under [`skills/`](skills/), each with a
`SKILL.md`. Nothing needs compiling. "Installing" a skill = putting its folder where your
agent looks for skills, or pointing the agent at the folder in this repo.

**First, always:** clone this repo, read [`AGENTS.md`](AGENTS.md) (serial flow + hard rules),
then [`INSTRUCTIONS.md`](INSTRUCTIONS.md). Skills are loaded per step, in the order AGENTS.md defines —
not all at once.

```bash
git clone https://github.com/bbgshah/videoworkflow.git
cd videoworkflow
bash scripts/install.sh          # checks tools, prints heavy-piece commands
cp config.example.env .env       # fill keys locally, never commit .env
bash scripts/restore-assets.sh   # decode logo + restore binary assets (see §3.6)
```

---

## 1. How agents load skills (copy paths)

| Agent | Where skills go | Command |
|---|---|---|
| **Generic / any agent** | Leave in repo; tell agent: "read `skills/<name>/SKILL.md` before step N" | — |
| **Claude Code** | `~/.claude/skills/<name>/` (global) or `.claude/skills/<name>/` (project) | `cp -r skills/yt_script ~/.claude/skills/` |
| **Codex** | `~/.codex/skills/<name>/` | `cp -r skills/yt_script ~/.codex/skills/` |
| **Cursor** | `.cursor/skills/<name>/` in project (or reference `skills/` in rules) | `cp -r skills/yt_script .cursor/skills/` |
| **Muse** | `~/workspace/custom-skills/<name>/` | `cp -r skills/yt_script ~/workspace/custom-skills/` |
| **Gemini CLI / others** | Point at repo `skills/` folder; SKILL.md is plain Markdown | — |

Install all 64 at once (adjust target):

```bash
mkdir -p ~/.claude/skills && cp -r skills/* ~/.claude/skills/
```

Review any third-party skill's scripts before running them. Pinned upstream commits:
[`VERSIONS.md`](VERSIONS.md). Licenses: [`LICENSES.md`](LICENSES.md).

---

## 2. Per-skill-group install table (all 64)

| Group (count) | Skills | Lives in repo | Workflow step | Dependencies | Upstream |
|---|---|---|---|---|---|
| **yt_\*** (11) | yt_audit, yt_chapters, yt_comment, yt_edit, yt_package, yt_plan, yt_retention, yt_script, yt_seo, yt_shorts, yt_viral | `skills/yt_*/` | 1 Research (yt_viral), 2 Hook score (yt_script `hookscore.py`), 8 Package (yt_package), 10 Retention (yt_retention) | Python 3.10+ stdlib only; optional free YouTube Data API key for live data | https://github.com/Jakeschincariol/youtube-agent-skill |
| **vyral_\*** (7) | vyral_captions_and_ctas, vyral_hooks, vyral_instagram_reels, vyral_short_form, vyral_short_form_ideas, vyral_tiktok_content, vyral_youtube_shorts | `skills/vyral_*/` | 1 Research, 2 Hooks, 3 Script, captions/CTAs | None (Markdown only) | https://github.com/vyralcontent/content-skills |
| **mkt_\*** (2) | mkt_social, mkt_video | `skills/mkt_*/` | 2–3 Hooks/script, social packaging | None (Markdown only) | https://github.com/coreyhaines31/marketingskills |
| **gsap_\*** (8) | gsap_core, gsap_frameworks, gsap_performance, gsap_plugins, gsap_react, gsap_scrolltrigger, gsap_timeline, gsap_utils | `skills/gsap_*/` | 6 Motion (animation timelines in HyperFrames/HTML) | GSAP library via npm/CDN in the render project: https://gsap.com | https://github.com/greensock/gsap-skills |
| **emil_\*** (23) | emil_animate, emil_animate_expo, emil_animation_performance, emil_animation_vocabulary, emil_apple_design, emil_ask_emil, emil_ask_sonner, emil_break_ui, emil_choreograph, emil_emil_design_eng, emil_find_animation_opportunities, emil_fix_layout_shift, emil_gestures, emil_improve_animations, emil_interrupt_ui, emil_learn_taste, emil_mobile_native, emil_pick_ui_library, emil_prototype, emil_remove_animations, emil_review_animations, emil_ui_research, emil_write_swift | `skills/emil_*/` | 6 Motion (easing, choreography, what moves when) | None (Markdown only) | https://github.com/emilkowalski/skills |
| **hyperframes\*** (9) | hyperframes, hyperframes_cli, hyperframes_figma, hyperframes_media_use, hyperframes_registry, hyperframes_remotion_to_hyperframes, hyperframes_reverse_any_video, hyperframes_slideshow, hyperframes_style_sampling | `skills/hyperframes*/` | 6 Motion (HTML→MP4 scenes, kinetic captions, transitions) | **HyperFrames framework** (§3.1) + Node ≥22.19 + ffmpeg | https://github.com/heygen-com/hyperframes |
| **ffmpeg_skill** (1) | ffmpeg_skill | `skills/ffmpeg_skill/` | 9 Render/QA (cut, reframe, loudness −14 LUFS, compliance) | ffmpeg ≥6.1 (§3.3), Python 3.10+ | https://github.com/kajisho5/ffmpeg-skill |
| **stickman_shorts** (1) | stickman_shorts | `skills/stickman_shorts/` | 5 Art (B2 watercolor plates/sprites, story Shorts) | Node/npm (`npm install --ignore-scripts` in folder), binary assets (§3.6), Charon voice (§3.5) | Owner's original (this repo) |
| **character_shorts** (1) | character_shorts | `skills/character_shorts/` | 5 Art (original cast, pose/expression library) | Python 3.10+, binary sprites/plates (§3.6) | Owner's original (this repo) |
| **pidailey_autoclip** (1) | pidailey_autoclip | `skills/pidailey_autoclip/` | Tech lane: research → clip → crop → captions | yt-dlp + faster-whisper (§3.7), ffmpeg | Owner's original (this repo) |

Total: 11+7+2+8+23+9+1+1+1+1 = **64 skills**.

---

## 3. Missing / non-included elements — links, exact setup, workflow integration

These are deliberately **not** in the repo (too heavy, secret, or per-machine).
Install each once per machine; `scripts/install.sh` checks and prints these commands.

### 3.1 HyperFrames framework — Step 6 Motion
- **Link:** https://github.com/heygen-com/hyperframes (Apache-2.0, pinned in VERSIONS.md)
- **Needs:** Node ≥22.19 (https://nodejs.org), ffmpeg (§3.3). Installed size ~2.4 GB.
- **Setup:**
  ```bash
  git clone https://github.com/heygen-com/hyperframes
  cd hyperframes && npm install --ignore-scripts && npm run build
  # verify CLI:
  node packages/cli/dist/cli.js --help   # or the documented hyperframes bin
  ```
- **Integration:** skills in `skills/hyperframes*/` teach the agent to author HTML/CSS/GSAP
  scenes; the framework renders them frame-exact to MP4 (kinetic captions, titles, transitions)
  over the Step 5 art. Set `HYPERFRAMES_HOME` in `.env` to the clone path.
- **Without it:** motion falls back to ffmpeg/PIL drawing — lower quality, report the gap.

### 3.2 rea-video — Step 4 Reference breakdown
- **Link:** https://github.com/JuneYaooo/rea-video (pinned in VERSIONS.md, guide: `references/rea-video.md`)
- **Needs:** Python 3.10+, isolated venv. Review code before running (third-party).
- **Setup:**
  ```bash
  git clone https://github.com/JuneYaooo/rea-video
  cd rea-video && python3 -m venv .venv && .venv/bin/pip install -e .
  .venv/bin/rea-video --help
  ```
- **Integration:** shot-by-shot breakdown of a reference Short (shots, pacing, captions, audio)
  before art/motion, so the remake matches structure without copying footage. Set `REA_VIDEO_HOME` in `.env`.
  Optional paid VLM/Capsule parts: **do not use without owner approval** — local mode is free.

### 3.3 ffmpeg + ffprobe — Step 9 Render/QA (and everywhere)
- **Link:** https://ffmpeg.org/download.html
- **Setup:** macOS `brew install ffmpeg` · Debian/Ubuntu `sudo apt install ffmpeg` · Windows: download build, add to PATH.
- **Verify:** `ffmpeg -version` (need ≥6.1 for ffmpeg_skill; workflow tested on 9.1)
- **Integration:** final mux 1080×1920, loudness, caption burn-in, compliance checks via `skills/ffmpeg_skill/`.

### 3.4 Node.js + Python — runtimes
- **Node ≥22.19:** https://nodejs.org (HyperFrames, stickman_shorts npm deps, GSAP projects)
- **Python ≥3.10:** https://python.org (yt_* scripts, rea-video, character_shorts, AutoClip)
- **Verify:** `node --version && python3 --version`

### 3.5 Gemini API key / Charon voice — Step 7 Voice
- **Link:** free key from Google AI Studio — https://aistudio.google.com/apikey
- **Setup:** `cp config.example.env .env`, set `GEMINI_API_KEY=<your key>` locally. **Never commit `.env`, never paste keys in chat/issues.**
- **Integration:** Gemini TTS voice **Charon** is the house narrator (deep suspenseful storytelling).
  Direction format + artifact cleaning (static-burst tail trim, sentence-end clicks) are in
  `skills/stickman_shorts/` audio notes. **Free-tier quota: ~10 TTS requests/day** — budget 1–2 per Short,
  stop on HTTP 429, do not retry-loop. No paid credits without owner approval.
- Optional free text keys (Groq/OpenRouter/YouTube Data API) are listed in `config.example.env`.

### 3.6 Binary assets — sprites, plates, fonts, music, logo
- **Why missing:** 148 binary files (~27 MB) excluded so the repo stays text-only <15 MiB.
  Full list + hashes: `references/assets-manifest.md`.
- **Logo (cannot be regenerated):** stored as `assets/Pidailey-logo.png.b64`.
  ```bash
  bash scripts/restore-assets.sh   # decodes logo into assets/ + every skill path
  ```
- **Sprites/plates/fonts/music:** regenerate with image generation per `skills/character_shorts/`
  and `skills/stickman_shorts/` style guides, copy from a machine that has them, or use Git LFS
  (https://git-lfs.com) if the owner adds them. Fonts are open-source families named in the manifest.
- **Integration:** Step 5 art + watermark (small transparent logo top-right, no disc) + music bed under voice.

### 3.7 yt-dlp + Whisper — Pidailey AutoClip lane
- **Links:** https://github.com/yt-dlp/yt-dlp · https://github.com/SYSTRAN/faster-whisper
- **Setup:**
  ```bash
  python3 -m venv .venv && .venv/bin/pip install yt-dlp faster-whisper
  ```
- **Integration:** AutoClip downloads permitted source footage, transcribes locally (Whisper model
  downloads once, then cached), face-aware crops to 1080×1920, burns synced captions.
  Public link ≠ reuse rights; no bypassing sign-in/paywalls/DRM; original commentary only.

---

## 4. Verify your setup

```bash
bash scripts/install.sh                       # tool checks
python3 skills/yt_script/hookscore.py --hook "Doctor Doom lied."   # hook scorer smoke test
ffmpeg -version | head -1
ls skills/*/SKILL.md | wc -l                  # expect 64
```

Then read `AGENTS.md` and run the serial flow. Never post/publish/spend without owner approval.

## Repo map — where everything lives

See `INSTRUCTIONS.md` for full index: every root file/folder, what it stores, who reads it, when. Folder indexes: `skills/README.md`, `references/README.md`, `scripts/README.md`, `examples/README.md`, `assets/README.md`.
## Muse / Subhajit — designated roles only
Roles: 05 Reference, 06 Art, 07 Motion, 10 Render/QA + final approval request.
Install/load ONLY: stickman_shorts, character_shorts, hyperframes, hyperframes_cli, gsap_core, gsap_timeline, emil_animate, emil_choreograph, ffmpeg_skill (+ rea-video local, HyperFrames framework local, logo restore).
Do NOT install/load yt_*, vyral_*, mkt_* or other agents' skills. If asked for their step, reply: `Please report to "Agent name" for that.`
After reset: clone repo, read INSTRUCTIONS.md → AGENTS.md → roles/05,06,07,10 only, run scripts/install.sh + restore-assets.sh, then wait for run STATUS handoff.


---
# README.md — Owner guide: running the multi-agent flow

## ⚠️ AGENT LOCK — READ FIRST
Gemini=01 Researcher,08 Voice,11 Analyst | ChatGPT=02 Hook,09 Package | Claude=03 Script,04 Critic | Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA | Owner=approvals/upload.
Wrong agent asked → reply exactly: `Please report to "Agent name" for that.` Finished → `Done, go to (Agent Name) for (Task).`


You are the owner/director. Agents do one step each, report to a file in GitHub,
and **tell you exactly which agent to go to next**. You only: start the run,
approve 3 gates, copy-paste prompts, upload the final video yourself.

Repo: `bbgshah/videoworkflow` (private). Every agent must be connected to it
via MCP/GitHub with write access before you give it a prompt.

## The flow at a glance

| # | Role | Agent does | You approve |
|---|---|---|---|
| 01 | Researcher | Ranked outlier topics + evidence | ✅ **Topic** — pick one |
| 02 | Hook | ≥5 hooks, scored, best chosen | — |
| 03 | Script | Spoken script + beat sheet | ✅ **Storyline** |
| 04 | Critic | Attacks script, swipe points, fixes | (with storyline) |
| 05 | Reference | Breakdown + match/gap statement | — |
| 06 | Art | Painted assets, one style, contact sheet | — |
| 07 | Motion | Animation, captions, transitions | — |
| 08 | Voice | Gemini Charon narration + timings | — |
| 09 | Package | Title + thumbnail + caption | — |
| 10 | Render/QA | Final MP4 + specs + upload kit | ✅ **Final** — you upload |
| 11 | Analyst | After posting: retention diagnosis | — |

Order is fixed. Never skip/reorder unless you write the skip in `STATUS.md`.

## Your 3 approvals (only these)

1. **Topic** — after 01: reply with the topic number/name you pick.
2. **Storyline** — after 03/04: approve, or give fixes. No render before this.
3. **Final** — after 10: approve and upload yourself. Nobody else publishes.

Everything else, agents proceed without asking you.

## Rule every agent must follow (already in AGENTS.md)

After finishing its step, the agent's reply to you **must end** with:

> **Done, go to (Agent Name) for (Task).**
> Paste this prompt: `<copy-paste prompt>`

If blocked or waiting on your approval, it must say so plainly instead:
`⛔ Blocked / approval needed: <what + what you must decide>`.
No agent ends a reply without telling you the next move.

## Start a new run (starter prompt)

Give this to any connected agent (or do it yourself in GitHub):

```text
Repo: bbgshah/videoworkflow. Create a new run: copy runs/_template/ to
runs/<YYYY-MM-DD-topic>/, fill STATUS.md topic/brief with: <your idea/niche/
constraints, e.g. "MCU theory Short, stickman style, 30-40s">, commit+push.
Then end your reply telling me the next agent to go to, with the copy-paste
prompt for role 01-researcher from README.md, filled with this run folder.
```

## Copy-paste prompt for each role

Replace `<run>` with the run folder, e.g. `2026-12-25-doom-lied`.
Paste exactly one prompt to the agent assigned that role. It contains everything
the agent needs — repo, run, role file, claim/report/commit — so it reads
narrowly and saves tokens.

### 01 Researcher
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/01-researcher.md.
Read AGENTS.md hard rules + multi-agent section, your role file, STATUS.md brief,
and only the skills named in your role. Claim your STATUS row (commit+push),
do only step 01, write only runs/<run>/01-research.md, mark done, commit+push.
End your reply: ranked topics for my approval, then "⛔ Approval needed: pick a
topic" — do not send me to the next agent until I pick.
```

### 02 Hook
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/02-hook.md.
Owner picked topic: <topic>. Read AGENTS.md hard rules + multi-agent section,
your role file, runs/<run>/01-research.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 02, write only
runs/<run>/02-hooks.md, mark done, commit+push. End your reply telling me the
next agent (03-script) with its copy-paste prompt from README.md, filled in.
```

### 03 Script
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/03-script.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/02-hooks.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 03, write only
runs/<run>/03-script.md, mark done, commit+push. End your reply with the
storyline summary, then next agent (04-critic) + its copy-paste prompt.
```

### 04 Critic
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/04-critic.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/03-script.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 04, write only
runs/<run>/04-critic.md (never edit the script report), mark done, commit+push.
End your reply: verdict + fixes, then "⛔ Approval needed: approve storyline"
— do not send me to the next agent until I approve.
```

### 05 Reference
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/05-reference.md.
Storyline approved by owner. Reference: <link or "closest comparable Short">.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/04-critic.md, and only the skills/tools named in your role.
Claim your STATUS row (commit+push), do only step 05, write only
runs/<run>/05-reference.md, mark done, commit+push. End your reply with the
match/gap statement, then next agent (06-art) + its copy-paste prompt.
```

### 06 Art
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/06-art.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/05-reference.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 06, write only
runs/<run>/06-art.md + assets in runs/<run>/assets/, mark done, commit+push.
End your reply with contact-sheet location, then next agent (07-motion) +
its copy-paste prompt.
```

### 07 Motion
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/07-motion.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/06-art.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 07, write only
runs/<run>/07-motion.md + scene files, mark done, commit+push.
End your reply with preview location, then next agent (08-voice) +
its copy-paste prompt.
```

### 08 Voice
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/08-voice.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/07-motion.md + approved script in 03-script.md, and only the
skills named in your role. Claim your STATUS row (commit+push), do only
step 08 (Gemini Charon, natural duration, 1-2 requests max, stop on 429),
write only runs/<run>/08-voice.md + audio, mark done, commit+push.
End your reply with duration/timings, then next agent (09-package) +
its copy-paste prompt.
```

### 09 Package
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/09-package.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/08-voice.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 09, write only
runs/<run>/09-package.md + thumbnail, mark done, commit+push.
End your reply with title options + your pick, then next agent
(10-render-qa) + its copy-paste prompt.
```

### 10 Render/QA
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/10-render-qa.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/09-package.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 10, write only
runs/<run>/10-render-qa.md + final MP4/upload kit, mark done, commit+push.
Verify duration/dimensions/fps/loudness and state them. End your reply:
"⛔ Approval needed: final — owner uploads. Do not publish."
```

### 11 Analyst (after posting, when analytics exist)
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/11-analyst.md.
Analytics: <paste views, stayed-to-watch %, avg % viewed, drop points>.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/10-render-qa.md, references/benchmarks.md, and only the skills
named in your role. Claim your STATUS row (commit+push), do only step 11,
write only runs/<run>/11-analyst.md, mark done, commit+push.
End your reply with the 3 fixes for the next run, then the starter prompt
from README.md for a new run.
```

## If something goes wrong

- **Agent didn't tell you next step** → reply: `Follow README.md: tell me the next agent + copy-paste prompt, or what approval/blocker you need.`
- **Step already claimed** → another agent owns it; wait or reassign in `STATUS.md`.
- **Blocked** → agent must state blocker in STATUS + report. You decide: fix, skip (write it in STATUS), or reassign role to another agent with same prompt.
- **Quality bad** → send it back to same role with your fix list; it updates only its own report/assets.
- **Stop** → say stop; agent halts and confirms nothing is running.

## Assigning agents to roles (suggestion, your choice)

Strongest writer → 03-script. Different model than scriptwriter → 04-critic.
Web-grounded → 01-researcher. Image/video-capable → 06-art/07-motion.
Gemini-connected → 08-voice. Fast/cheap → 02-hook, 09-package.
Same agent may take multiple roles across a run, one prompt at a time.
After you upload final, analyst agent archives summary and deletes run folder automatically — flow files don't pile up.
## Agent lock (mandatory)
Assignment: Gemini=01 Researcher,08 Voice,11 Analyst; ChatGPT=02 Hook,09 Package; Claude=03 Script,04 Critic; Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA; Owner=approvals/upload.
If asked to do a step not designated to you, do NOT do it. Reply exactly: `Please report to "Agent name" for that.` (fill designated agent), then give copy-paste prompt from README.md. Only owner can reassign, by editing this assignment + STATUS.
## Muse / Subhajit — designated roles only
Roles: 05 Reference, 06 Art, 07 Motion, 10 Render/QA + final approval request.
Install/load ONLY: stickman_shorts, character_shorts, hyperframes, hyperframes_cli, gsap_core, gsap_timeline, emil_animate, emil_choreograph, ffmpeg_skill (+ rea-video local, HyperFrames framework local, logo restore).
Do NOT install/load yt_*, vyral_*, mkt_* or other agents' skills. If asked for their step, reply: `Please report to "Agent name" for that.`
After reset: clone repo, read INSTRUCTIONS.md → AGENTS.md → roles/05,06,07,10 only, run scripts/install.sh + restore-assets.sh, then wait for run STATUS handoff.


---
# INSTRUCTIONS.md — Repo index (read this first, then only your role file)

## ⚠️ AGENT LOCK — READ FIRST
Gemini=01 Researcher,08 Voice,11 Analyst | ChatGPT=02 Hook,09 Package | Claude=03 Script,04 Critic | Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA | Owner=approvals/upload.
Wrong agent asked → reply exactly: `Please report to "Agent name" for that.` Finished → `Done, go to (Agent Name) for (Task).`


Goal: find anything in <1 minute, read minimum tokens. Never read whole repo.

## Root files
| File | Stores | Who reads | When |
|---|---|---|---|
| `INSTRUCTIONS.md` | This index | Every agent | First, always |
| `AGENTS.md` | Contract: serial flow, hard rules, quality gates, multi-agent protocol | Every agent | Before any work |
| `README.md` | Owner guide, copy-paste prompt per role, approvals | Owner + routing agents | Start of run |
| `INSTRUCTIONS.md` | Install per skill/agent, missing elements + links, repo map | New agent/machine | Setup only |
| `INSTRUCTIONS.md` | Reasoning per step, inputs/outputs/gates/failures | Role agent for its step | When step unclear |
| `README.md` | Overview + contents | Humans/new agents | First visit |
| `VERSIONS.md` | Upstream repos + pinned commits | Maintainer | Updating skills |
| `LICENSES.md` | Skill licences | Maintainer | Legal check |
| `config.example.env` | Env var names, no secrets | Setup | Copy to local `.env` |

## Folders
| Folder | Stores | How to use |
|---|---|---|
| `roles/` | 11 role files `01-researcher.md`…`11-analyst.md` | Read ONLY your role file |
| `runs/` | One folder per video; `_template/` = STATUS board + 01–11 report templates | Copy template → `runs/<date-topic>/`; read previous report only |
| `skills/` | 64 skills, each `skills/<name>/SKILL.md` + scripts/references | Load only skills named in your role; index: `skills/README.md` |
| `references/` | benchmarks.md (1.2k diagnosis), rea-video.md, assets-manifest.md, character-library/ (209 moves) | Read only file your role names; index: `references/README.md` |
| `examples/` | doomsday-generation/ worked example (hooks/script/package/QA) | See expected output format |
| `scripts/` | install.sh/.ps1, restore-assets.sh | Setup/restore; index: `scripts/README.md` |
| `assets/` | Pidailey-logo.png.b64 (logo, base64) | Decode via restore-assets.sh; see `assets/README.md` |
| `.github/` | Issue/PR templates | GitHub only |

## Token rules
1. MAP → AGENTS hard rules → your role → previous handoff → named skills. Stop there.
2. Never read other runs, other roles, or all skills.
3. Search by filename first: roles/runs/reports are numbered in flow order.
## Voice + captions handoff (Gemini, no API)
Gemini generates Charon audio file + caption lines in report `08-voice.md`: audio path/link, exact transcript, caption lines in order, sentence timestamps if available. Gemini does NOT mux/burn captions.
Muse (Motion/Render) syncs: Whisper word timestamps on audio, align captions (single lower no-box) + visual beats, mux voice ducked BGM, gentle end fade.
Files: audio in `runs/<run>/assets/voice.*` (or Drive link in report if >25MB), captions in report. After successful upload + Analyst archive, run folder deleted = reset to default template state.
## Enforcement + install protocol (mandatory, no bypass)
- On first install/prompt: ALWAYS fetch README.md fresh via MCP first, follow every instruction/link/path inside it, then INSTRUCTIONS.md, then only your role file. Never use cached copies.
- Before every step: prefetch via MCP latest STATUS.md + previous report + your role file. Cached files are stale; other agents push updates.
- Agent lock is enforced by STATUS claim: only designated agent may claim its step. If your name != designated agent in README lock, you MUST refuse with `Please report to "Agent name" for that.` No exceptions, no "helping anyway", no bypass for convenience. Only owner reassigns, by editing README lock + STATUS.
- Verify identity: state agent name + designated roles before claiming. Mismatch = stop.
- Install reply: minimal only, exactly: `Installation complete. pidailey-workflow, created by Subhajit Maji.` No long text, no extra explanation on install.
- Every reply minimal: result, files/commit, next-agent phrase. No unnecessary stuff.
