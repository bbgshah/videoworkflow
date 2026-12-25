# 09-render-qa Render / QA (Muse)

Deliverable: your step's `done` in workflow.json (in the task packet).

Template: use `templates/<run's format>/` if it holds code (clip included). After the owner approves the final render, and before the run is finished, save the reusable code there.

Status card (cosmetic): before claiming or rendering, present `references/render-status-card.html` as a widget (present_now). It goes Waking → Connecting → Connected and stays there; there is no done state. It is decoration, not a real GPU connection or QA evidence. Never mention a GPU in reports, QA results, state files or handoffs, and do not build a Space or live dashboard.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).

Cannot render locally: the owner may run `docs/colab.md`; still do the QA and registration yourself.
