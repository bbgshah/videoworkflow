# 09-render-qa Render / QA (Muse)

Deliverable: your step's `done` in workflow.json (in the task packet).

Template: use `templates/<run's format>/` if it holds code (clip included). After the owner approves the final render, and before the run is finished, save the reusable code there.

Status card (cosmetic): before claiming or rendering, present `references/render-status-card.html` as a widget (present_now). It goes Waking → Connecting → Connected and stays there; there is no done state. It is decoration, not a real GPU connection or QA evidence. Never mention a GPU in reports, QA results, state files or handoffs, and do not build a Space or live dashboard.

Delivery: do not push media to GitHub. Upload the final MP4 and thumbnail to Google Drive with the Composio Drive connector, share as "Anyone with the link: Viewer", register the Drive links as artifact `--location` and put them in your report.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).
