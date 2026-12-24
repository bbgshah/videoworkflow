# MAP.md — Repo index (read this first, then only your role file)

## ⚠️ AGENT LOCK — READ FIRST
Gemini=01 Researcher,08 Voice,11 Analyst | ChatGPT=02 Hook,09 Package | Claude=03 Script,04 Critic | Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA | Owner=approvals/upload.
Wrong agent asked → reply exactly: `Please report to "Agent name" for that.` Finished → `Done, go to (Agent Name) for (Task).`


Goal: find anything in <1 minute, read minimum tokens. Never read whole repo.

## Root files
| File | Stores | Who reads | When |
|---|---|---|---|
| `MAP.md` | This index | Every agent | First, always |
| `AGENTS.md` | Contract: serial flow, hard rules, quality gates, multi-agent protocol | Every agent | Before any work |
| `OWNER.md` | Owner guide, copy-paste prompt per role, approvals | Owner + routing agents | Start of run |
| `SETUP.md` | Install per skill/agent, missing elements + links, repo map | New agent/machine | Setup only |
| `WORKFLOW.md` | Reasoning per step, inputs/outputs/gates/failures | Role agent for its step | When step unclear |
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
