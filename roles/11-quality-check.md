# 11-quality-check Quality Check (Muse)

Watch the whole final video with sound, from the link in the render report. Mark anything you could not see or hear NOT CHECKED. Check:
- hook in the first 1-3 s; no dead or frozen stretches
- captions match the speech and are readable; nothing covered or cut off
- visuals land on the spoken words; one art style
- voice clear over music; clean ending
- facts and script match the approved version; title and thumbnail match the video

Report PASS or FAIL with timestamps. If you cannot open or hear the video, say so; never guess.
On FAIL: `workflow.py block --step 11 --agent Muse --reason "..."` (sends it back to render).
No analytics: the owner does that in YouTube Studio.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).

For v4, complete only with an explicit single line `Verdict: PASS` after a genuine full audiovisual review. A failing check or inability to review the video is not a pass; use the block procedure and report the exact issue. Inspect the verified video artifact's measured QA metadata (stream/dimensions/FPS/duration/LUFS), but do not treat those technical checks as a substitute for visual or editorial review. Final approval hashes the reviewed reports and exact file checksum; changing the video or packaging invalidates that approval.

**New Shorts and Videos with a creative brief.** Watch the actual export alongside the brief. Inspect opening, middle, payoff and all flagged drift, including palette, character, environment, caption placement, voice contacts and rhythm. Record `Style evidence: …` with timestamps, findings and resolutions. Only on a genuine pass add `Style review: PASS` alongside the existing verdict. Block unresolved defects. Sampling alone cannot pass QC.
