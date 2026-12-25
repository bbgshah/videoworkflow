# 08-motion — Muse/Subhajit

Code: `motion/motion.mjs`. Run from repo root: `node runs/2026-12-25-demo-5s-short/motion/motion.mjs out.mp4 narration.wav`
1080x1920, 30 fps, timed to the 6.530s narration (195 frames; actual duration over the 5s target, reported not compressed). Phrase cues from silence segmentation of the verified narration (SHA-256 matches artifacts.json): "Sharks before trees?" 0s, "How old are they?" 2.37s, "About 400 million years." 3.78s.

Motion: one continuous scene. Shark glides left-to-right with bobbing and wraps into the opening composition for the loop; tree dim (0.45) until the payoff, then lit; gold shark marker pulses on "About 400 million years."; timeline labels `SHARK LINEAGE ~400M YRS` (3.9s) then `EARLY TREES ~390M YRS` (4.8s), staggered so they never overlap. Captions single lower line, no box, three phrases on their first spoken word. Small transparent logo top-right.

Checked: test render with narration muxed (195 frames, 6.530s) and stills at 0/3/5.5s; label overlap fixed after first stills.
Not checked: word-level caption sync (phrase-level only, no faster-whisper in this environment); final loudness/music (09-render-qa).

## Handoff
- Muse (09-render-qa): present status card first, render final with ducked BGM, loudnorm ~-14 LUFS, register timestamps + final_video, upload MP4/thumbnail to Drive via Composio (Anyone with the link: Viewer).
- Watch: loop seam at 6.53s, label readability at phone size, caption phrase timing.
- ChatGPT (10-package): pinned comment "Would you have guessed sharks came first?"; keep lineage qualifier.
