# Pidailey Workflow

Shorts, Clips and Videos produced by four agents with three owner approvals (topic, storyline, final). You upload.

Flow: research → [topic] → hook → script → critic → [storyline] → reference, voice, packaging (independent) → art → motion (needs real narration) → render/QA → [final] → upload → analyst.

## Owner use
1. New run: `python3 scripts/workflow.py init --run 2026-01-01-topic --brief "..."` (add `--format clip` or `--format video [--minutes N]`; default is short)
2. What next: `python3 scripts/workflow.py next --run <run>` (prints agent + prompt)
3. Approve: `python3 scripts/workflow.py approve --run <run> --gate topic|storyline|final --owner-authorized --quote "your words"`
4. Or tell any agent: "Repo bbgshah/videoworkflow, run <run>. You are <Agent>, step <step>. Follow AGENTS.md."

Policy: `AGENTS.md` · Workflow: `workflow.json` · Setup: `docs/setup.md` · No checkout: `docs/mcp.md` · Production: `docs/production.md` · Licenses: `LICENSES.md`, `VERSIONS.md`
