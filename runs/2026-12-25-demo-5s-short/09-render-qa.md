# 09-render-qa — Muse/Subhajit

Run: 2026-12-25-demo-5s-short. Short, vertical 9:16.
Final MP4 (Google Drive, Anyone with the link: Viewer): https://drive.google.com/file/d/1yqmuzlOIiI2BawCNi8VAFGh4yGA08t1-/view?usp=drivesdk
Thumbnail PNG (Google Drive, Anyone with the link: Viewer): https://drive.google.com/file/d/1GTz6uZyWMrp5FMUV7ll2ZytMpckYU3-x/view?usp=drivesdk
Evidence in `render/evidence.txt`, captions in `render/captions.srt`, upload kit in `render/upload-kit.md`.

## Render
- Rendered committed art + motion code; narration SHA-256 matches artifacts.json.
- Narration 6.530s natural (over the 5s target, reported, not compressed); video 196 frames at 30 fps = 6.533s.
- Music: "Carefree" Kevin MacLeod (incompetech.com), CC BY 4.0, ducked under voice, faded in/out. Credit in upload kit.
- Specs: 1080x1920, h264 yuv420p, 30 fps, 196 frames, AAC 48kHz stereo 160k, faststart, 414,224 bytes, SHA-256 `f88c50a2fe24a7bf52cf26673fde44922499b25f67070618ca1602c074a02dca`.
- Loudness: -14.3 LUFS integrated, true peak -1.5 dBFS.
- Artifacts registered + verified: `timestamps` (render/words.json), `final-video` (final_video, Drive link above).

## QA (passed)
- Stills at 0/3/5.5s: moving shark + hook caption at frame 0, timeline/tree dim mid, labels `SHARK LINEAGE ~400M YRS` and `EARLY TREES ~390M YRS` readable and staggered at payoff, opening composition returns for the loop.
- Captions single lower line, no box, three phrases on phrase starts; SRT matches.
- Logo small, transparent, top-right only. No bars, full-bleed 9:16.
- Thumbnail: SHARKS BEFORE TREES? readable, shark + timeline, logo top-right.

## Honest gaps
- Phrase-level caption timing from silence segmentation, not word-level alignment.
- Flat vector art, not watercolor. Duration 6.53s vs 5s target is the natural narration.
- Upload kit provisional; 10-package owns final copy.

## Handoff
- ChatGPT (10-package): package against SHARKS BEFORE TREES? thumbnail; pinned comment "Would you have guessed sharks came first?"; keep music credit and lineage qualifier.
- Muse (11-quality-check): watch Drive final with sound after packaging.
- Owner: final approval after quality check; words must say "upload now" or give date, time and timezone.
- Claude (12-upload): only after final approval, with thumbnail, SRT and music credit.
