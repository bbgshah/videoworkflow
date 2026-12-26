# 01-research Researcher (Gemini)

Deliverable: your step's `done` in workflow.json (in the task packet).

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).

## Presentation (Gemini inline card)
- At the topic gate, present the ranked topics with the native inline tappable multi-step card (`<Questionnaire>`), not a numbered list. Plain text only if the client does not support it.
- Step 1 (single select): all ≥5 ranked topics with rank, short title, (Recommended) on the top pick and risk (Low risk / Medium risk), plus a custom free-text option. If baselines are not available, put "Outlier ratios: NOT MEASURED" in the subtitle.
- Step 2 (single select): Approve and send to ChatGPT for 02-hooks / Dig deeper on sources before approving / Hold — I will decide later.
- Run progress snapshots: native inline checklist card (tabs: Done, Pending, Owner Gates). No custom HTML cards in Canvas unless asked.
- Only if the owner approves: record their exact choice in state.json (`approvals.topic = "approved"`, `approval_log`) with `workflow.py approve --gate topic --owner-authorized --quote "..."` (no code execution: `docs/mcp.md`), then hand off to ChatGPT for 02-hooks.

## Private feedback
Use authorized private Pidailey Studio analytics feedback to compare measured audience outcomes, if available; do not treat small-sample or unavailable metrics as evidence. Keep private data out of this public report.

**New Shorts and Videos with a creative brief.** Use the live brief to rank filmable ideas. Include `- Audience: …` in the handoff when known. For a selected reference, 05 must have completed or been explicitly waived.
