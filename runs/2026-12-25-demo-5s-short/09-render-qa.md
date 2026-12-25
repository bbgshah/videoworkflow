# 09-render-qa — Muse/Subhajit

Run: 2026-12-25-demo-5s-short. Short, vertical 9:16. Backend: **Google Colab** (owner choice recorded with exact quote, card shown after recording, before claim).
Final MP4 (Google Drive, Anyone with the link: Viewer): https://drive.google.com/file/d/1rgKe9IdR6gwRY9WwxENZicd4lrcngTvH/view?usp=drivesdk
Thumbnail PNG (Google Drive, Anyone with the link: Viewer): https://drive.google.com/file/d/1XqC_5lv58HyncOx3sYQ2quy39HCZaetD/view?usp=drivesdk
Evidence in `render/evidence.txt`, captions in `render/captions.srt`, upload kit in `render/upload-kit.md`. Music URL in `music.txt`.

## Render
- Colab notebook `render-2026-12-25-demo-5s-short.ipynb` run by owner; outputs in Drive `videoworkflow/2026-12-25-demo-5s-short/`, evidence.txt written last.
- Downloaded final.mp4 SHA-256 `182d54b01ea7167f4441834db2627ceaceee00009845b987ef008addf71aa9ef` matches Colab evidence.txt.
- Specs: 1080x1920, h264 yuv420p, 30 fps, 195 frames, 6.629s, AAC, 419,468 bytes.
- Loudness: -15.1 LUFS integrated, true peak -1.5 dBFS.
- Music: "Carefree" Kevin MacLeod (incompetech.com), CC BY 4.0. Credit in upload kit.
- Artifacts registered + verified: `timestamps`, `final-video` (Drive link above).

## QA (passed)
- Stills at 0/3/5.5s: hook shark + caption at frame 0, dim tree mid, labels `SHARK LINEAGE ~400M YRS` / `EARLY TREES ~390M YRS` staggered and readable at payoff.
- Captions single lower line, no box; logo small top-right; full-bleed 9:16.

## Honest gaps
- Loudness -15.1 LUFS (Colab mix), slightly under -14 target.
- Phrase-level caption timing; flat vector art; 6.53s narration vs 5s target.

## Handoff
- ChatGPT (10-package): package against SHARKS BEFORE TREES? thumbnail; keep music credit and lineage qualifier.
- Muse (11-quality-check): watch Drive final with sound after packaging.
- Owner: final approval after quality check; words must say "upload now" or give date, time and timezone.
- Uploader (12-upload): only after final approval.
