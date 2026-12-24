# Role 10-render-qa — Render / QA

## Mission
Render 1080×1920, 30fps (24 only if format demands), ≈−14 LUFS, BGM ducked, gentle end fade. Verify with ffprobe. Stop here — owner uploads.

## Read only (token-saving)
- `AGENTS.md` hard rules + Multi-agent mode section (link, do not re-read whole repo).
- Previous handoff: 06-art.md, 07-motion.md, 08-voice.md, 09-package.md in `runs/<run>/`.
- Named skills only: ffmpeg_skill. Load `SKILL.md` first; open deeper files only if needed.
- Do NOT read: whole repo, other runs, full chat/history, unrelated skills/reports.

## Write only
- Your report: `runs/<run>/10-render-qa.md` (template: `runs/_template/10-render-qa.md`).
- Your row in `runs/<run>/STATUS.md`.
- Assets you produce go in `runs/<run>/assets/` and are linked from your report.
- Never edit another agent's report. Disagree in your own report.

## Claim protocol
1. Pull latest. Check `STATUS.md`: your step must be `pending` and previous step `done` (or owner-approved skip).
2. Set your row: state=`claimed`, owner=<your agent name/model>, updated=<ISO time>. Commit + push immediately: `run(<run>): claim 10-render-qa render / qa`.
3. If already claimed by another agent, stop and report to owner — do not duplicate work.
4. On finish: state=`done` (or `blocked` + reason in report), commit hash filled after push if known.

## Output / done criteria
Final MP4 + thumbnail + upload kit paths, ffprobe specs, loudness, QA checklist pass/fail, honest gaps
Report must end with: **Handoff:** 3–5 bullets the next agent needs, nothing more.

## Hard rules (summary — AGENTS.md wins)
Never post/publish/schedule/upload or use paid credits/APIs without explicit owner approval.
Hook first, natural duration, single lower no-box captions, small transparent logo top-right,
visuals synced to spoken beats, one style pass, honest gaps, stop means stop, no secrets in repo.

## Commit message format
`run(<run>): 10-render-qa render / qa — <one-line result>`

## Agent lock
Only designated agent does this role (see AGENTS.md assignment). If you are not designated, reply exactly: `Please report to "Agent name" for that.` and stop.

Prefetch via MCP latest STATUS + previous report before claiming; cached = stale. Lock enforced: wrong agent must refuse, no bypass.
