# SETUP.md — Install every skill + missing pieces

This repo contains **64 skills** as plain folders under [`skills/`](skills/), each with a
`SKILL.md`. Nothing needs compiling. "Installing" a skill = putting its folder where your
agent looks for skills, or pointing the agent at the folder in this repo.

**First, always:** clone this repo, read [`AGENTS.md`](AGENTS.md) (serial flow + hard rules),
then [`WORKFLOW.md`](WORKFLOW.md). Skills are loaded per step, in the order AGENTS.md defines —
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

See `MAP.md` for full index: every root file/folder, what it stores, who reads it, when. Folder indexes: `skills/README.md`, `references/README.md`, `scripts/README.md`, `examples/README.md`, `assets/README.md`.
## Muse / Subhajit — designated roles only
Roles: 05 Reference, 06 Art, 07 Motion, 10 Render/QA + final approval request.
Install/load ONLY: stickman_shorts, character_shorts, hyperframes, hyperframes_cli, gsap_core, gsap_timeline, emil_animate, emil_choreograph, ffmpeg_skill (+ rea-video local, HyperFrames framework local, logo restore).
Do NOT install/load yt_*, vyral_*, mkt_* or other agents' skills. If asked for their step, reply: `Please report to "Agent name" for that.`
After reset: clone repo, read MAP.md → AGENTS.md → roles/05,06,07,10 only, run scripts/install.sh + restore-assets.sh, then wait for run STATUS handoff.
