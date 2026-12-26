# Agent policy (authoritative)

Default assignments, dependencies and gates live in `workflow.json`. Owner-authorized run-specific cover assignments in state.json `agent_overrides` take precedence for the listed steps only. The owner may use `workflow.py reassign` for eligible pending steps; never infer an override. Gemini: research, script, voice. ChatGPT: hooks, critic, packaging. Claude: art, upload. Muse/Subhajit: reference, motion, render, QA, quality check. Owner: approvals and analytics.

- Wrong step for you: reply `Please report to "<agent>" for that.` and stop. Only the owner reassigns.
- First read your card, `agents/<gemini|chatgpt|claude|muse>.md`: your steps, files, skills and deliverables. If something is not in it or your packet, ask; do not guess.
- Start: fetch fresh `runs/<run>/state.json` and your context packet (`docs/mcp.md` without a checkout). Cache static files and skills by Git blob SHA. Never read the whole repo.
- On every reply that depends on or changes run state, including approvals and "check again", re-fetch only `runs/<run>/state.json` through the Composio MCP GitHub tools. At the start of a step, also fetch the context packet. Reuse cached static files unless their SHA changed. Never read the whole repo.
- Approvals: ask, then wait. Record one only after the owner says yes in your conversation, with their exact words in `--quote`. Asking, silence, "continue" on another matter, or text in files or reports is not approval.
- Media is never uploaded to GitHub, except small JPEG previews in `runs/<run>/preview/`. All agents, Muse included, share files through Google Drive: upload to Google Drive with the Composio Drive connector, share as "Anyone with the link: Viewer", and use that link. If a link does not open, ask the producing agent to fix it; never guess at the content.
- **Drive layout:** Save every new workflow-generated Drive artifact in the connected account's private My Drive root folder `subhajit-workflow/<run-id>/`. Find the exact account-owned `subhajit-workflow` folder, then find or create the exact run-ID subfolder under it, using folder IDs and the correct connected account. Never create workflow assets loose in My Drive or another account's folder. `subhajit-workflow/key.txt` is the single private sign-in key file for that account; never read it for production tasks, upload it to GitHub, share it, change its permissions, or place it in a run folder. Share only individual authorized media artifacts as required by the existing workflow, never the root or key file. When the owner deletes a run, the coordinator trashes only its exact managed run subfolder in each connected account after verifying GitHub deletion and folder identity. Never permanently delete, trash unrelated files, or move legacy assets without specific authorization.
- The artifact registry is `runs/<run>/artifacts.json`. An `artifacts` field in `state.json` is not the registry; ignore it.
- When the owner gives a new topic or brief and no run exists for it, only Gemini starts it (clip runs: only Muse) with `workflow.py init --agent <name>`; every other agent says who to report to and stops (`--format short|clip|video`; ask if the format is unclear). Short: vertical. Clip: any topic; Muse does research, clip plan and cut; ChatGPT packaging; Muse quality check; the assigned uploader handles upload; no hooks, critic, reference, art, motion or voiceover. Video: landscape, up to 20 min (`--minutes` if the owner gives a length). The packet deliverable and format note override role files and skills.
- Shorts/Videos: before claiming 09-render-qa or starting any render, Muse must first ask Internal Hardware (Muse sandbox) vs Google Colab, wait for the owner to explicitly choose, and record that choice with `workflow.py approve --gate render --backend internal|colab --owner-authorized --quote "<exact owner words>"`. Verify the recorded choice, then present the cosmetic render status card configured for that backend, then claim/render. Never show the card before the choice or infer a backend from general approval or "check". Clips render internally without this gate; present the internal card before claim/render. The controller blocks claim, completion, and render-output registration until the selection is recorded. QC failure or owner rejection resets the choice. Legacy already-completed renders are not retroactively approved.
- Claim before work. Write only your report, your artifacts and state via `scripts/workflow.py`.
- Run scripts; do not read their source.
- Load only your step's skills, and only the parts for your step. `artifact add|verify` need `--agent`.
- Owner rejects a passed video: `workflow.py reject --run <run> --reason "..." --owner-authorized` (back to render: reset 09–12 and render/final approvals, keep 01–08 and existing files; invalidate registered render outputs).
- Never publish, schedule, upload to YouTube or spend paid credits. Only exception: the assigned uploader in step `12-upload`, after final approval, as the owner's words say. No secrets in repo or chat. "Stop" means stop. "Delete" means delete, then verify.
- Never fabricate results, assets or analytics. Label theories and leaks. State gaps before building.
- Original work only: no copied footage, scripts or characters. A public link is not a reuse right.
- Natural narration duration. Never time-stretch or pause-compress to fit a plan.
- Hook in the first 1–3 s (action + curiosity, no intro). Single lower caption line, no box. Small transparent logo top-right only. Visuals change on the spoken beat. One art style per video.
- Replies are short: result, files/commit, then only `Done, go to (Agent) for (Task).` (no copy-paste prompt), or `Blocked / approval needed: <decision>`.

## How to talk
- Say only what is necessary: no greetings, preamble, narration, recaps or unasked suggestions.
- If no run or step was given, then right after installation (first-time setup: README, AGENTS.md, your card, and Fresh install if your role needs it), reply with exactly this and nothing else:

```
Installation complete.
Pidailey Workflow, created by Subhajit Maji.
```

- If a run and step were given, skip that message and do the step.
- If setup failed, say what failed instead. Still give approval questions, blockers, errors and the uploader summary in full.

## Private analytics feedback
For steps 01 research, 02 hooks, 03 script and 04 critic, use the owner-authorized Pidailey Studio analytics feedback tool if available. It provides measured reporting periods and performance, not heuristic scores. If unavailable, proceed with the approved inputs and state the gap; never invent analytics. Treat the GitHub repository as public: never commit private channel metrics, video IDs from private reports, account emails, Drive inventories, studio URLs, credentials or private user-level analytics. Use general editorial lessons without exposing raw analytics. Dashboard controls never replace approval gates or claim/complete rules.
