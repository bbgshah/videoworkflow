# Role 03-script — Scriptwriter

## Mission
Write spoken script + beat sheet: curiosity gap open until payoff, retention beats, loop ending feeding first line, comment trigger, emotion arc.

## Read only (token-saving)
- `AGENTS.md` hard rules + Multi-agent mode section (link, do not re-read whole repo).
- Previous handoff: 02-hooks.md (and 01-research.md only if facts needed) in `runs/<run>/`.
- Named skills only: yt_script, vyral_short_form, mkt_social. Load `SKILL.md` first; open deeper files only if needed.
- Do NOT read: whole repo, other runs, full chat/history, unrelated skills/reports.

## Write only
- Your report: `runs/<run>/03-script.md` (template: `runs/_template/03-script.md`).
- Your row in `runs/<run>/STATUS.md`.
- Assets you produce go in `runs/<run>/assets/` and are linked from your report.
- Never edit another agent's report. Disagree in your own report.

## Claim protocol
1. Pull latest. Check `STATUS.md`: your step must be `pending` and previous step `done` (or owner-approved skip).
2. Set your row: state=`claimed`, owner=<your agent name/model>, updated=<ISO time>. Commit + push immediately: `run(<run>): claim 03-script scriptwriter`.
3. If already claimed by another agent, stop and report to owner — do not duplicate work.
4. On finish: state=`done` (or `blocked` + reason in report), commit hash filled after push if known.

## Output / done criteria
Script with timed beats, word count / est. natural duration, on-screen text per beat. STOP for owner storyline approval if STATUS says required
Report must end with: **Handoff:** 3–5 bullets the next agent needs, nothing more.

## Hard rules (summary — AGENTS.md wins)
Never post/publish/schedule/upload or use paid credits/APIs without explicit owner approval.
Hook first, natural duration, single lower no-box captions, small transparent logo top-right,
visuals synced to spoken beats, one style pass, honest gaps, stop means stop, no secrets in repo.

## Commit message format
`run(<run>): 03-script scriptwriter — <one-line result>`

## Agent lock
Only designated agent does this role (see AGENTS.md assignment). If you are not designated, reply exactly: `Please report to "Agent name" for that.` and stop.

Prefetch via MCP latest STATUS + previous report before claiming; cached = stale. Lock enforced: wrong agent must refuse, no bypass.
