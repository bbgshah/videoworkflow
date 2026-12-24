# Pidailey Workflow

## ⚠️ AGENT LOCK — READ FIRST
Gemini=01 Researcher,08 Voice,11 Analyst | ChatGPT=02 Hook,09 Package | Claude=03 Script,04 Critic | Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA | Owner=approvals/upload.
Wrong agent asked → reply exactly: `Please report to "Agent name" for that.` Finished → `Done, go to (Agent Name) for (Task).`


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
| `OWNER.md` | **Owner guide: multi-agent flow, 3 approvals, copy-paste prompt per role** |
| `SETUP.md` | Install guide: all 64 skills + missing pieces, links, exact commands |
| `AGENTS.md` | Serial flow, hard rules, quality gates — read first, every run |
| `WORKFLOW.md` | Detailed per-step reasoning, inputs/outputs, pass/fail gates |
| `skills/` | 64 skills: yt_* (11), vyral_* (7), mkt_* (2), gsap_* (8), emil_* (23), hyperframes* (9), ffmpeg_skill, stickman_shorts, character_shorts, pidailey_autoclip |
| `references/` | Benchmarks, asset manifest, rea-video guide, character-library notes (209 moves) |
| `roles/` | 11 multi-agent role files: mission, read/write scope, claim protocol |
| `runs/` | Per-video run folders, STATUS board, numbered report templates |
| `examples/` | Worked Doomsday generation: hooks/script/package/QA |
| `VERSIONS.md` | Pinned upstream commits |
| `scripts/` | install.sh / install.ps1 |
| `config.example.env` | Key names only, no secrets |
| `LICENSES.md` | Upstream sources and licenses |

## Multi-agent mode

Split the workflow across agents (Muse / Claude / GPT / Gemini), each MCP-connected to this
repo with write access, each owning one role — GitHub is the shared codebase and task board,
handoff is via files, so no agent burns tokens on the whole history.

- [`roles/`](roles/) — 11 role files (researcher → hook → script → critic → reference → art →
  motion → voice → package → render/QA → analyst): mission, read-only inputs, write-only
  report, claim protocol, done criteria.
- [`runs/`](runs/) — one folder per video from `runs/_template/`; `STATUS.md` board
  (step/owner/state/updated/commit), numbered reports `01`–`11`.
- Protocol: pull → claim your STATUS row → do only your step → write only your report →
  mark done → commit. One writer per file, never edit another agent's report.
- Owner approves topic, storyline, and final; nobody publishes or spends paid credits.
- After each step the agent must tell the owner exactly which agent to go to next,
  with that role's copy-paste prompt — or state the blocker/approval needed.

**Owner: start at [`OWNER.md`](OWNER.md)** — flow table, starter prompt to create a
run, copy-paste prompt for each of the 11 roles, troubleshooting.
Full rules: `AGENTS.md` → Multi-agent mode. Board guide: `runs/README.md`.

## House style (summary — full rules in AGENTS.md)

- Hook with action + curiosity in the first seconds, or viewers swipe.
- Duration follows natural narration. Never time-stretch voice to force a length.
- Single lower captions, no background box. Small transparent logo top-right, no disc.
- One consistent painted asset style per video; continuous animation, real transitions.
- Honest gaps: report what won't match a reference before building, not after.

## License

Workflow docs and original skills (stickman_shorts, character_shorts): owner's.
Bundled third-party skills retain their upstream licenses — see `LICENSES.md`.

Start: `MAP.md` → `OWNER.md`/`AGENTS.md` → `roles/`.
