# 11-quality-check — Muse/Subhajit

Verdict: PASS (thumbnail headline fixed during QC).
Checked the final video (SHA-256 `f88c50a2fe24a7bf52cf26673fde44922499b25f67070618ca1602c074a02dca`, matches the registered final_video artifact; 1080x1920, 30 fps, 196 frames, 6.533s) on stills at 0/3/5.5s and audio by loudness/freeze checks. Note: Muse also did art cover, motion and render, so this is not fully independent; the owner's final watch is.

## Thumbnail fix
10-package flagged the headline touching both edges. Re-rendered at smaller type with safe inset, visually verified, uploaded and shared (Anyone with the link: Viewer): https://drive.google.com/file/d/1vb_5NC3lpgEchujG7qWNwZvSRfRptJPn/view?usp=drivesdk — use this v2 thumbnail for upload, not the 09-render-qa one.

## Checks
- Hook 0–3s: PASS. Moving shark, timeline, hook caption at frame 0.
- No frozen stretches: PASS. freezedetect (-60dB, 0.5s) found none.
- Captions: PASS. Single lower line, no box, three phrases matching speech; SRT matches.
- Visuals on spoken words: PASS. Tree dim until payoff, gold marker pulse and labels `SHARK LINEAGE ~400M YRS` / `EARLY TREES ~390M YRS` staggered and readable, loop returns to opening.
- Voice over music: PASS. -14.3 LUFS, true peak -1.5 dBFS, music ducked, clean ending.
- Facts/script: PASS. Approved narration verbatim; lineage qualifier kept; corrected 390M tree label, no 350M.
- Title/thumbnail: PASS. Selected title "Are Sharks 400 Million Years Old?" pairs with fixed SHARKS BEFORE TREES? thumbnail; music credit in package description.
- NOT CHECKED: YouTube app playback; owner's final watch. Word-level caption sync (phrase-level only).

## Known imperfections (not blockers)
- 6.53s vs 5s target (natural narration, not compressed). Flat vector art.

## Handoff
- Owner: final watch, then final approval words ("upload now" or date, time and timezone).
- Uploader (12-upload, ChatGPT temporary per 10-package): only after final approval; use v2 thumbnail above, 10-package title/description/pinned comment, captions SRT, music credit.
