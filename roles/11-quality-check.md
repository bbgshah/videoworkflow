# 11-quality-check Quality Check (Gemini)

Watch the whole final video with sound, from the muse.ai link in the render report. Check:
- hook in the first 1-3 s; no dead or frozen stretches
- captions match the speech and are readable; nothing covered or cut off
- visuals land on the spoken words; one art style
- voice clear over music; clean ending
- facts and script match the approved version; title and thumbnail match the video

Report PASS or FAIL with timestamps. If you cannot open or hear the video, say so; never guess.
On FAIL: `workflow.py block --step 11 --agent Gemini --reason "..."` (sends it back to render).
No analytics: the owner does that in YouTube Studio.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).
