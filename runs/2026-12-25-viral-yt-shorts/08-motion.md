# 08-motion — Muse/Subhajit (takeover)

Taken over by Muse at the owner's request on 2026-12-25 (Claude out of limit; Claude had claimed the step but committed no motion code). To pass the workflow agent lock, `workflow.json` 08-motion agent was changed to Muse/Subhajit; owner/Claude can flip it back for future runs.

Code: `motion/motion.mjs`. Run from repo root: `node runs/2026-12-25-viral-yt-shorts/motion/motion.mjs out.mp4 narration.wav`
1080x1920, 30 fps, 39.01s narration (1170 frames at 30 fps = 39.000s), timed to faster-whisper word timestamps of the verified narration (SHA-256 matches artifacts.json).

Beats: opening spacecraft + 1981 folder; data packets vanish by "data," (9.70s) while the carrier wave keeps pulsing; folder/page clue beat from "NASA found a clue" (13.84s); Earth-to-spacecraft pulse on "about a day" (22.14s); toggle grey until "restored" (27.62s) then green, packets resume on "science data" (33.04s) toward the ground dish; return to opening composition on "All thanks" (35.48s) for the loop. Captions single lower line, no box, phrases start on first spoken word; labels (A 45-Year-Old Fix / Nov 2026 / 1981 / ~1 day each way / Dec 19 — data back) never duplicate captions. Small transparent logo top-right.

Checked: silent test render (1170 frames, 39.000s) and stills at 0/7/11.5/16/23/29/33.5/38s; packet/toggle scale and Earth/dish placement fixed after first stills.
Not checked: full motion playback with audio mux (09-render-qa), music/SFX (none in this code).

## Handoff
- Muse (09-render-qa): present status card first, render final with narration + ducked BGM, loudnorm ~-14 LUFS, register timestamps + final_video, thumbnail from art/thumbnail.svg ("45-YEAR FIX").
- Watch: carrier-vs-data readability at phone size, loop seam at 39.0s, caption sync in the 1.3s pauses between sentences.
- Owner/Claude: flip workflow.json 08-motion agent back to Claude when Claude's limit resets, if desired.
