# 10-render-qa — 2026-12-25-test-demo-5sec
Agent: Muse/Subhajit. Rendered from `motion/scene.mjs` (Node canvas frames piped to FFmpeg), art assets from 06, narration from 08, package from 09.

## Deliverables (in `render/`, media not committed to GitHub)
- `final.mp4` — 877,063 bytes, SHA-256 `84ecdc520ae07bba6296c9c3ac164925dd6b646f49eb01afa7292502f7f49191`; registered as artifact `final-video` (type `final_video`), verified.
- `thumbnail.png` — 1080×1920, thumbnail base + "SPOT THE SEAM" + small transparent top-right logo.
- `captions.srt` — matches burned captions exactly.
- `upload-kit.md` — selected title, alternate, description with music credit, hashtags, pinned comment.
- `render.mjs` — render script; `qa/contact-sheet.png` — beat frames at t=0/0.5/1.1/1.7/2.8/4.0/4.97 s, visually inspected.

## ffprobe specs
- Video: h264, 1080×1920, 30/1 fps, 150 frames, yuv420p, crf 21, faststart.
- Audio: AAC 160k, narration at offset 0.0 s over "Fluffing a Duck" (Kevin MacLeod, CC-BY 4.0; trimmed to 5 s, ducked to 0.10, faded in/out; credit in upload kit).
- Duration: 5.000 s exactly.

## Loudness
- Integrated: −13.3 LUFS (target ≈ −14), true peak −0.5 dBFS, measured with ebur128.

## QA list
- [x] Frame 1: cube fully visible and falling, caption fading in, logo top-right, no bars/frame border.
- [x] Captions: single lower line, no box, exact critic wording, timed to real word timestamps (0.00–0.92 / 0.92–1.88).
- [x] Morph lands on spoken beats: begins on "before" (0.92), sphere complete by "seconds?" (1.88).
- [x] Loop seam: frame 0 vs frame 149 mean absolute pixel difference 1.86 (vs 9.49 for frame 0 vs t=0.5 s); remaining difference is the caption, which is off at the seam. Pose, background and logo match.
- [x] Motion present throughout except the brief empty frame while the object exits/re-enters at the top (~4.0 s), as scripted.
- [x] Audio ending clean, no clipping; true peak −0.5 dBFS.
- [x] Thumbnail text readable, no overlap with logo.

## Honest gaps
- Drive upload not done: Muse has no Google Drive connection in this workspace, so the MP4 is local at `render/final.mp4` and was handed to the owner in chat. Owner or Grok needs to put it on Drive (Anyone with the link: Viewer) for Gemini's quality check, or Gemini reviews the owner-shared copy.
- Morph is a sprite crossfade, so mid-morph frames show slight ghosting of cube/sphere edges. Acceptable for a 5 s pipeline demo; a true painted in-between set would be cleaner.
- Sprites are ~390 px source, shown at ~620–660 px; slight softness on close inspection.
- BGM fades out/in across the seam rather than looping seamlessly; narration does not repeat within the 5 s.

## Handoff
- Quality check (11, Gemini): watch the final MP4, verify title/thumbnail promise and the loop seam independently.
- Final approval is the owner's (topic and storyline already approved); nothing uploads before the owner says "upload now" or gives date/time/timezone.
- Upload (12, Grok): use `render/upload-kit.md`, thumbnail and pinned comment as packaged; music credit is in the description.
- After owner approval of the final render, save the reusable render code to `templates/short/` before the run is finished.
