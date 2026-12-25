# 10-render-qa Render / QA (Muse/Subhajit)

Deliverable: your step's `done` in workflow.json (in the task packet).

Template: use `templates/<run's format>/` if it holds code (clip included). After the owner approves the final render, and before the run is finished, save the reusable code there.

Status card: at the start of this step, show `references/render-status-card.html` as a widget. Cosmetic only and simulated until the owner supplies live-metrics code through GitHub; do not build a Space or live dashboard. Never mention a GPU in reports, QA results, state files or handoffs. The card is not QA evidence; pass `done()` a QA line only after real QA passes.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).
