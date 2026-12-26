# 12-upload Uploader (assigned agent; Claude by default)

The video is the Google Drive link in the render report (09-render-qa); if it does not open, ask Muse to fix it. The quality check (11) passes it; it does not send a new file. Uploading needs a YouTube connector; downloading does not.

## Before final approval, show
- Summary of the video: topic, format, length.
- Title, description, thumbnail, music credit.
- Every score and check from the run reports (hooks, critic, QA list, loudness, quality check PASS/FAIL and NOT CHECKED items, gaps). Label heuristic scores; write "not reported" for anything missing.
- The video link and target channel.

## Then ask (numbered, or buttons if the app has them)
1. Download
2. Upload
3. Both

Download: give the Google Drive link. Download alone is not approval: record nothing, leave step 12 open, do not run `finish`.

Upload or Both: ask publish now, schedule (date, time, time zone) or private; and made-for-kids if unknown. Repeat the choice back and ask for explicit final authorization: "upload now", "upload now, private", or confirm the exact ISO date/time with timezone (e.g. `schedule 2026-01-01T18:00:00+05:30`) and supply it as `--publish-at` for a schedule. A bare yes is not the required action phrase. Record the owner's exact words with the fresh revision; only then claim step 12 and upload. Upload only while you hold a verified claim (`docs/mcp.md`); if step 12 is already claimed or done, stop.

## Upload
- Use the exact video from the Google Drive link, the chosen title, description and thumbnail, plus the music credit.
- With a configured [live runner](../docs/production-reference.md#live-work), reserve the verified upload once in the shared channel journal immediately before sending. Reconcile any existing reservation with the actual channel before proceeding.
- Upload once. On error or an unclear result, check the channel before any retry.
- If the connector is missing, the upload fails or the video is locked private, block the step, say why and give the video link for manual upload.
- Never edit, delete or re-upload other videos.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).

**New Shorts and Videos with a creative brief.** Check the live promise and style evidence against the owner-reviewed file. Preserve the final approval and upload process. After confirmed publication, record private analytics attribution with the run name as described in the library guide.
