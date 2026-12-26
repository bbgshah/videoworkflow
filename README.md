# Pidailey Workflow

## Agents: start here
Open [AGENTS.md](AGENTS.md) and your own card, then follow them. Do not read other files unless your card or task packet lists them. If no run or step was given, reply after setup only "Installation complete. Pidailey Workflow, created by Subhajit Maji." (on two lines) and stop. If one was given, do that step. Talk only when necessary ([How to talk](AGENTS.md#how-to-talk)).

| You are | Your card |
|---|---|
| Gemini | [agents/gemini.md](agents/gemini.md) |
| ChatGPT | [agents/chatgpt.md](agents/chatgpt.md) |
| Claude | [agents/claude.md](agents/claude.md) |
| Muse/Subhajit | [agents/muse.md](agents/muse.md) |

Shorts, Clips and Videos produced by four agents with three owner approvals (topic, storyline, final) plus a mandatory render-backend choice for Shorts and Videos. Claude uploads by default; an owner-authorized per-run cover can assign upload to ChatGPT.

Flow: research → [topic] → hook → script → critic → [storyline] → reference → art → voice → motion → [choose Internal Hardware or Google Colab] → render/QA → packaging → quality check → [final] → upload.

Before render/QA, Muse must ask which backend you want: **Internal Hardware (Muse sandbox)** or **Google Colab**. No status card, claim or rendering until your exact choice is recorded and verified. Then Muse shows the card for your selected backend before rendering. Clips always use internal rendering and show the internal card automatically.

At upload, the assigned uploader first shows a video summary with scores and quality checks, then offers Download, Upload or Both. Uploads ask publish now, schedule or private, then "Confirm post?". Download alone leaves the upload step open.

Final approval words must say "upload now" or give the date, time and time zone.

## Who does what
Each agent reads only `AGENTS.md`, its card in `agents/`, its context packet (which includes its role file) and the skills listed for its step in `workflow.json`.

| Agent | Short / Video | Clip |
|---|---|---|
| Gemini | research, script, voice | none |
| ChatGPT | hooks, critic, packaging | packaging |
| Claude | art, upload | upload |
| Muse/Subhajit | reference, motion, render/QA, quality check | research, clip plan, cut, render/QA, quality check |

Templates (Muse): `templates/short/`, `templates/video/`, `templates/clip/`. Filled after the first approved video of each format.

## Owner use
1. New run: `python3 scripts/workflow.py init --run 2026-01-01-topic --brief "..." --agent Gemini` (add `--format clip` or `--format video [--minutes N]`; default is short; clip runs use `--agent Muse`)
2. What next: `python3 scripts/workflow.py next --run <run>` (prints who is next)
3. Approve: `python3 scripts/workflow.py approve --run <run> --gate topic|storyline|final --owner-authorized --quote "your words"`
4. Render selection (Short/Video, after motion): `python3 scripts/workflow.py approve --run <run> --gate render --backend internal|colab --owner-authorized --quote "your exact choice"`.
5. Or tell any agent: "Repo bbgshah/videoworkflow, run <run>. You are <Agent>, step <step>. Follow AGENTS.md and agents/<agent>.md."
6. To send a quality-checked video back to render (reset steps 09–12 and render/final approvals, preserve steps 01–08 and old files): `python3 scripts/workflow.py reject --run <run> --reason "..." --owner-authorized`
7. After the assigned uploader uploads: `python3 scripts/workflow.py finish --run <run> --owner-authorized` clears the run folder. Analytics are yours, in YouTube Studio.

8. Temporary Claude cover for an existing run only: `python3 scripts/workflow.py reassign --run <run> --step 06-art --agent Muse --owner-authorized --quote "owner words"` (also 12-upload → ChatGPT). Motion is now assigned to Muse by default. Restore pending art/upload with `--agent Claude`, or motion with `--agent Muse`. The default assignments, other runs and approval gates remain unchanged.

Policy: [AGENTS.md](AGENTS.md) · Workflow: [workflow.json](workflow.json) · Setup: [docs/setup.md](docs/setup.md) · No checkout: [docs/mcp.md](docs/mcp.md) · Production: [docs/production.md](docs/production.md) · Licenses: [LICENSES.md](LICENSES.md), [VERSIONS.md](VERSIONS.md)

## Fresh install

Each agent's setup is on its own card under **Your setup**; install only that. Nothing paid. Never commit keys (`.env` stays local).

- [Gemini](agents/gemini.md)
- [ChatGPT](agents/chatgpt.md)
- [Claude](agents/claude.md) (`bash scripts/setup-claude.sh` for art)
- [Muse/Subhajit](agents/muse.md)

Details: [docs/setup.md](docs/setup.md), [references/assets-manifest.md](references/assets-manifest.md).

## Companion app
The owner can use Pidailey Studio privately for workflow status, handoff history, recovery requests, QA evidence, separate Drive profiles and measured analytics. GitHub state.json remains authoritative. The app coordinates owner-confirmed render/backend and pending role choices only; never publishes a video automatically. Use private analytics feedback for research/hooks/script/critic when authorized; this public repository must not contain private metrics or accounts. If the private tool is unavailable, proceed without inventing numbers.\n\nSee [companion console synchronization](docs/console-sync.md) for manual and scheduled source reads, credential setup, failure behavior, and ownership boundaries.\n
### Google Drive organization
Each connected account uses a private `subhajit-workflow` root and one exact run-ID subfolder per run. Store new generated Drive files in that run folder. Keep the root `key.txt` private; it is used only for the Console's Drive-key sign-in. The coordinator trashes only a deleted run's verified managed subfolders. See [companion sync and account sign-in](docs/console-sync.md).
