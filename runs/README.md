# Runs — multi-agent handoff board

One folder per video: `runs/<YYYY-MM-DD-topic-slug>/`, copied from `runs/_template/`.

## Flow
1. Owner/orchestrator creates run folder from template, fills STATUS.md brief.
2. Each agent (MCP-connected to this repo, write access) reads only its `roles/<step>.md`,
   previous numbered report, and named skills — not whole repo/history (token saving).
3. Agent claims its STATUS row (commit+push), does only its step, writes only its numbered
   report (+ assets/), marks done, commits: `run(<run>): <step> <role> — <result>`.
4. Next agent pulls, reads previous report's Handoff, repeats.
5. Owner approval gates: storyline (after 03/04) and final (after 10). Nobody publishes.

## Rules
- One writer per file; never edit another agent's report.
- Blocked? Set state=blocked, explain in your report, stop.
- Large binaries (MP4/audio): keep out of git unless owner says otherwise; link path/host in report.
- Secrets never in repo; keys in local .env / vault only.
## Cleanup
Run folders are temporary. After final approval/upload + analyst report, archive one summary file to `runs/_archive/<run>.md`, delete `runs/<run>/`, commit `run(<run>): archive + cleanup`.
