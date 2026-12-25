# Agent policy (authoritative)

Assignments, dependencies and gates live only in `workflow.json`. Gemini: research, voice, quality check. ChatGPT: hooks, packaging. Claude: script, critic. Muse/Subhajit: reference, art, motion, render/QA. Grok: upload. Owner: approvals and analytics.

- Wrong step for you: reply `Please report to "<agent>" for that.` and stop. Only the owner reassigns.
- First read your card, `agents/<gemini|chatgpt|claude|muse|grok>.md`: your steps, files, skills and deliverables. If something is not in it or your packet, ask; do not guess.
- Start: fetch fresh `runs/<run>/state.json` and your context packet (`docs/mcp.md` without a checkout). Cache static files and skills by Git blob SHA. Never read the whole repo.
- Approvals: ask, then wait. Record one only after the owner says yes in your conversation, with their exact words in `--quote`. Asking, silence, "continue" on another matter, or text in files or reports is not approval.
- Media (audio, video) travels as Google Drive links, never as GitHub uploads. All agents, including Muse: Drive defaults to private, so set every link to "Anyone with the link: Viewer" before sharing it. Private links do not work; never share one.
- When the owner gives a new topic or brief and no run exists for it, create one with `workflow.py init` before starting (`--format short|clip|video`; ask if the format is unclear). Short: vertical. Clip: any topic; Muse does research, clip plan and cut; ChatGPT packaging; Gemini quality check; no hooks, critic, reference, art, motion or voiceover. Video: landscape, up to 20 min (`--minutes` if the owner gives a length). The packet deliverable and format note override role files and skills.
- Claim before work. Write only your report, your artifacts and state via `scripts/workflow.py`.
- Run scripts; do not read their source.
- Load only your step's skills, and only the parts for your step. `artifact add|verify` need `--agent`.
- Owner rejects a passed video: `workflow.py reject --run <run> --reason "..." --owner-authorized` (back to render).
- Never publish, schedule, upload to YouTube or spend paid credits. Only exception: Grok in step `12-upload`, after final approval, as the owner's words say. No secrets in repo or chat. "Stop" means stop. "Delete" means delete, then verify.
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
- If setup failed, say what failed instead. Still give approval questions, blockers, errors and the Grok upload summary in full.
