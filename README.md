# Pidailey Workflow

## Agents: start here
Open [AGENTS.md](AGENTS.md) and your own card, then follow them. Do not read other files unless your card or task packet lists them. For every standalone video reference analysis, any agent follows [preset learning](codevideo/presets/README.md). Otherwise, if no run or step was given, reply after setup only "Installation complete. Pidailey Workflow, created by Subhajit Maji." (on two lines) and stop. If one was given, do that step. Talk only when necessary ([How to talk](AGENTS.md#how-to-talk)).

| You are | Your card |
|---|---|
| Gemini | [agents/gemini.md](agents/gemini.md) |
| ChatGPT | [agents/chatgpt.md](agents/chatgpt.md) |
| Claude | [agents/claude.md](agents/claude.md) |
| Muse/Subhajit | [agents/muse.md](agents/muse.md) |

Shorts, Clips and Videos produced by four agents with three owner approvals (topic, storyline, final) plus a mandatory render-backend choice for Shorts and Videos. Claude uploads by default; an owner-authorized per-run cover can assign upload to ChatGPT.

v4 flow: research → [topic] → hook → script → critic → [storyline] → art → voice → motion → [choose Internal Hardware or Google Colab] → render/QA → packaging → quality check → [final] → upload. When given a public YouTube reference, Muse runs Rea Video alongside script development after topic selection. Step 05 returns a verified preset pair, a visual brief and original asset requirements. Without a reference, the controller skips extraction and uses the catalog defaults. Art waits for the approved script/critic and completed or skipped reference. Legacy v2/v3 runs retain their graph.

Before render/QA, Muse must obtain and verify your **Internal Hardware (Muse sandbox)** or **Google Colab** choice, then show that backend's card before claiming/rendering. Clips use internal rendering. Full requirements: [render role](roles/09-render-qa.md) and [agent policy](AGENTS.md).

At upload, the assigned uploader first shows a video summary with scores and quality checks, then offers Download, Upload or Both. Uploads ask publish now, schedule or private, then request explicit final authorization. Download alone leaves the upload step open.

Final approval words must say "upload now", "upload now, private" or confirm the exact scheduled ISO date/time and timezone (`--publish-at`).

## Who does what
Each agent reads only `AGENTS.md`, its card in `agents/`, its context packet (which includes its role file) and the skills listed for its step in `workflow.json`.

| Agent | Short / Video | Clip |
|---|---|---|
| Gemini | research, script, voice | none |
| ChatGPT | hooks, critic, packaging | packaging |
| Claude | art, upload | upload |
| Muse/Subhajit | optional visual reference, motion, render/QA, quality check | research, clip plan, cut, render/QA, quality check |

## Shared animation style

[Codevideo](codevideo/README.md) is the starting point for original Shorts and Videos. It provides a common character rig, camera and gesture controls, a Rea Video analysis adapter, a word-timed plan and two example worlds. The style stays recognizable across topics. Every new production gets its own script, setting, cast, props and motion. Start with your handoff row after opening the live packet. Step 05 remains optional.

**“Analyze this video” is enough.** All four agents use [one learning procedure](codevideo/presets/README.md). They extract motion and style, test both, index new controls on main and verify the result. The [catalog](codevideo/presets/index.json) supplies the default pair when a new Short or Video has no reference. New studies stay available without replacing the shared defaults. Source footage and full reports stay private.

Format notes for Muse live in [Short](templates/short/README.md), [Video](templates/video/README.md) and [Clip](templates/clip/README.md).

## Owner use
1. New run: `python3 scripts/workflow.py init --run 2026-01-01-topic --brief "..." --agent Gemini` (add `--format clip` or `--format video [--minutes N]`; default is short; clip runs use `--agent Muse`; optional `--reference <public YouTube URL>` for Short/Video)
2. What next: `python3 scripts/workflow.py next --run <run>` (prints who is next)
3. Approve: `python3 scripts/workflow.py approve --run <run> --gate topic|storyline|final --owner-authorized --quote "your words" --expect-revision N` (topic may include `--reference URL`)
4. Render selection (Short/Video, after motion): `python3 scripts/workflow.py approve --run <run> --gate render --backend internal|colab --owner-authorized --quote "your exact choice" --expect-revision N`.
5. Or tell any agent: "Repo bbgshah/videoworkflow, run <run>. You are <Agent>, step <step>. Follow AGENTS.md and agents/<agent>.md."
6. To send a quality-checked video back to render (reset steps 09–12 and render/final approvals, preserve steps 01–08 and old files): `python3 scripts/workflow.py reject --run <run> --reason "..." --owner-authorized --expect-revision N`
7. After the assigned uploader uploads: `python3 scripts/workflow.py finish --run <run> --owner-authorized --expect-revision N` clears the run folder. Analytics are yours, in YouTube Studio.

8. Temporary Claude cover for an existing run only: `python3 scripts/workflow.py reassign --run <run> --step 06-art --agent Muse --owner-authorized --quote "owner words" --expect-revision N` (also 12-upload → ChatGPT). Motion is now assigned to Muse by default. Restore pending art/upload with `--agent Claude`, or motion with `--agent Muse`. The default assignments, other runs and approval gates remain unchanged.

Policy: [AGENTS.md](AGENTS.md) · Workflow: [workflow.json](workflow.json) · Setup: [docs/setup.md](docs/setup.md) · No checkout: [docs/mcp.md](docs/mcp.md) · Production: [docs/production.md](docs/production.md) · Licenses: [LICENSES.md](LICENSES.md), [VERSIONS.md](VERSIONS.md)

## Fresh install

Each agent's setup is on its own card under **Your setup**; install only that. Nothing paid. Never commit keys (`.env` stays local).

- [Gemini](agents/gemini.md)
- [ChatGPT](agents/chatgpt.md)
- [Claude](agents/claude.md) (`bash scripts/setup-claude.sh` for art)
- [Muse/Subhajit](agents/muse.md)

Details: [docs/setup.md](docs/setup.md), [references/assets-manifest.md](references/assets-manifest.md).

## Studio toolkit and console

The [local Studio toolkit](docs/studio-tools.md) covers templates, idea and packaging scoring, calendar, asset metadata, script comparison, storyboard, measured render QA, review player, genuine retention feedback, provider/cost planning, render queue and private publication drafts. Owner-only planning panels in the [console source](console/README.md) save scoped proposals with explicit confirmation; the [blueprint validator](docs/release-41.md) verifies dependency proposals without changing state. Inspect stalled claims with `workflow.py inspect --run <run>`; recover or restore a validated checkpoint only with explicit owner authority and the latest revision.

## Companion app
The owner can use Pidailey Studio privately for workflow status, handoff history, recovery requests, QA evidence, separate Drive profiles and measured analytics. GitHub state.json remains authoritative. The app coordinates owner-confirmed render/backend and pending role choices only; never publishes a video automatically. Use private analytics feedback for research/hooks/script/critic when authorized; this public repository must not contain private metrics or accounts. If the private tool is unavailable, proceed without inventing numbers.

See [companion console synchronization](docs/console-sync.md) for manual and scheduled source reads, credential setup, failure behavior, and ownership boundaries.

### Google Drive organization
New private Composio Drive accounts are automatically registered. Use `subhajit-workflow/<run-id>/` for generated files and keep the root `key.subhajitkey` private. Only a deleted run's verified managed subfolders are trashed; full [account sign-in and folder rules](docs/console-sync.md).
