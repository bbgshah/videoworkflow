# Pidailey Workflow

Portable, agent-agnostic workflow for producing vertical Shorts/Reels end to end:
research → hook → script → reference breakdown → art → motion → voice → package → render/QA → retention learning.

Any agent that can read Markdown and run shell commands (Muse, Claude Code, Codex, Cursor, Gemini CLI, …)
can follow this repo and produce the same workflow with the same reasoning, references, and quality gates.
This repo is the **single source of truth** — change it here, every agent pulls the latest.

## Start here (agents)

1. Read [`AGENTS.md`](AGENTS.md) — the serial flow and hard rules. Non-negotiable.
2. Read [`WORKFLOW.md`](WORKFLOW.md) — step-by-step reasoning, inputs, outputs, gates.
3. Load skills from [`skills/`](skills/) as each step requires. Each skill is a folder with `SKILL.md`.
4. Check [`references/benchmarks.md`](references/benchmarks.md) before scoring hooks or diagnosing analytics.
5. Never post, publish, schedule, upload, or spend paid credits without the owner's explicit approval.

## Setup (humans / new machine)

> **Full install guide: [`SETUP.md`](SETUP.md)** — per-skill install table for all 64 skills
> (Claude Code / Codex / Cursor / Muse copy paths, dependencies, upstream links) plus every
> missing/non-included piece (HyperFrames framework, rea-video, ffmpeg, Node, Python,
> Gemini/Charon key, binary assets + logo restore, yt-dlp/Whisper) with exact setup commands
> and how each integrates into the serial workflow.

```bash
git clone <this-repo>
cd pidailey-workflow
bash scripts/install.sh        # macOS/Linux
# Windows: see scripts/install.ps1 notes
cp config.example.env .env     # fill in your own keys locally — never commit .env
```

Local-only heavy pieces are **not** in this repo and install per machine:
HyperFrames framework (~2.4 GB with dependencies), rea-video, ffmpeg, Node ≥ 22.19, Python 3.10+.
`scripts/install.sh` checks for them and prints exact install commands.

## What's inside

| Path | Contents |
|---|---|
| `SETUP.md` | Install guide: all 64 skills + missing pieces, links, exact commands |
| `AGENTS.md` | Serial flow, hard rules, quality gates — read first, every run |
| `WORKFLOW.md` | Detailed per-step reasoning, inputs/outputs, pass/fail gates |
| `skills/` | 64 skills: yt_* (11), vyral_* (7), mkt_* (2), gsap_* (8), emil_* (23), hyperframes* (9), ffmpeg_skill, stickman_shorts, character_shorts, pidailey_autoclip |
| `references/` | Benchmarks, asset manifest, rea-video guide, character-library notes (209 moves) |
| `examples/` | Worked Doomsday generation: hooks/script/package/QA |
| `VERSIONS.md` | Pinned upstream commits |
| `scripts/` | install.sh / install.ps1 |
| `config.example.env` | Key names only, no secrets |
| `LICENSES.md` | Upstream sources and licenses |

## House style (summary — full rules in AGENTS.md)

- Hook with action + curiosity in the first seconds, or viewers swipe.
- Duration follows natural narration. Never time-stretch voice to force a length.
- Single lower captions, no background box. Small transparent logo top-right, no disc.
- One consistent painted asset style per video; continuous animation, real transitions.
- Honest gaps: report what won't match a reference before building, not after.

## License

Workflow docs and original skills (stickman_shorts, character_shorts): owner's.
Bundled third-party skills retain their upstream licenses — see `LICENSES.md`.
