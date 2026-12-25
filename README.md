# Pidailey Workflow

## Agents: start here
Open [AGENTS.md](AGENTS.md) and your own card, then follow them. Do not read other files unless your card or task packet lists them. If no run or step was given, reply after setup only "Installation complete. Pidailey Workflow, created by Subhajit Maji." (on two lines) and stop. If one was given, do that step. Talk only when necessary ([How to talk](AGENTS.md#how-to-talk)).

| You are | Your card |
|---|---|
| Gemini | [agents/gemini.md](agents/gemini.md) |
| ChatGPT | [agents/chatgpt.md](agents/chatgpt.md) |
| Claude | [agents/claude.md](agents/claude.md) |
| Muse/Subhajit | [agents/muse.md](agents/muse.md) |

Shorts, Clips and Videos produced by four agents with three owner approvals (topic, storyline, final). Claude uploads.

Flow: research → [topic] → hook → script → critic → [storyline] → reference, voice (independent) → art → packaging (needs thumbnail), motion (needs real narration) → render/QA → quality check → [final] → upload.

At upload, Claude first shows a video summary with scores and quality checks, then offers Download, Upload or Both. Uploads ask publish now, schedule or private, then "Confirm post?". Download alone leaves the upload step open.

Final approval words must say "upload now" or give the date, time and time zone.

## Who does what
Each agent reads only `AGENTS.md`, its card in `agents/`, its context packet (which includes its role file) and the skills listed for its step in `workflow.json`.

| Agent | Short / Video | Clip |
|---|---|---|
| Gemini | research, voice | none |
| ChatGPT | hooks, packaging | packaging |
| Claude | script, critic, quality check, upload | quality check, upload |
| Muse/Subhajit | reference, art, motion, render/QA | research, clip plan, cut, render/QA |

Templates (Muse): `templates/short/`, `templates/video/`, `templates/clip/`. Filled after the first approved video of each format.

## Owner use
1. New run: `python3 scripts/workflow.py init --run 2026-01-01-topic --brief "..."` (add `--format clip` or `--format video [--minutes N]`; default is short)
2. What next: `python3 scripts/workflow.py next --run <run>` (prints who is next)
3. Approve: `python3 scripts/workflow.py approve --run <run> --gate topic|storyline|final --owner-authorized --quote "your words"`
4. Or tell any agent: "Repo bbgshah/videoworkflow, run <run>. You are <Agent>, step <step>. Follow AGENTS.md and agents/<agent>.md."
5. To send a quality-checked video back to render: `python3 scripts/workflow.py reject --run <run> --reason "..." --owner-authorized`
6. After Claude uploads: `python3 scripts/workflow.py finish --run <run> --owner-authorized` clears the run folder. Analytics are yours, in YouTube Studio.

Policy: [AGENTS.md](AGENTS.md) · Workflow: [workflow.json](workflow.json) · Setup: [docs/setup.md](docs/setup.md) · No checkout: [docs/mcp.md](docs/mcp.md) · Production: [docs/production.md](docs/production.md) · Licenses: [LICENSES.md](LICENSES.md), [VERSIONS.md](VERSIONS.md)

## Fresh install

Install only what your own role needs. Nothing paid. Never commit keys (`.env` stays local).

### Gemini, ChatGPT, Claude
Nothing to install with a GitHub connector. With a local copy: Python 3.10+.

### Muse (production)
1. Git 2.30+, Python 3.10+, Node 22.19+, npm 10+, FFmpeg and ffprobe 6.1+.
2. rea-video at the commit in `VERSIONS.md` ([install commands](references/rea-video.md)).
3. `bash scripts/fetch-assets.sh` (required: downloads fonts, style references, music and SFX into `skills/short/assets/`, and restores the logo; can take several minutes).
4. `python3 scripts/setup.py --profile production --install` (installs `skills/short` npm packages and faster-whisper, and checks versions; it only prints the rea-video install commands).
5. Only after steps 3 and 4, copy `skills/short` (with its `assets/`), `skills/clip` and `skills/ffmpeg_skill` into your skill directory. Check that `assets/fonts/` and `assets/b-audio-library/` are there; if not, report it.

The assets live inside the `short` skill folder, not beside it. Final layout in your skill directory:

```
<skill-dir>/
  clip/
  ffmpeg_skill/
  short/
    SKILL.md
    package.json
    node_modules/
    scripts/
    references/
    assets/
      Pidailey-logo.png
      fonts/
      b2/
      b-audio-library/   (music and SFX in audio/)
```

### Claude upload step
A YouTube tool that can upload video, and GitHub access to this repo. Without upload support, Claude blocks the step and gives the link for manual upload.

### Clip only
Python 3.12, FFmpeg with libass and libx264, a bold font for the target language, then `bash skills/clip/scripts/run.sh setup` (Whisper, OpenCV, yt-dlp).

Details: [docs/setup.md](docs/setup.md), [references/assets-manifest.md](references/assets-manifest.md).
