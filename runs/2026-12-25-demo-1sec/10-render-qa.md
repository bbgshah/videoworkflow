# 10-render-qa — 2026-12-25-demo-1sec
Agent: Muse/Subhajit. Rendered from `motion/scene.mjs` (Node canvas frames piped to FFmpeg), art assets from 06, narration from 08, package from 09.

## Deliverables (in `render/`, media not committed to GitHub)
- `final.mp4` — 340,786 bytes, SHA-256 `3e68ba65183a95db3ef7ccdba0b3c9ddf21b7d556474008c92aa1060993fbd7c`; registered as artifact `final-video` (type `final_video`), verified.
- `thumbnail.png` — 1080×1920, thumbnail base + "POP" + small transparent top-right logo.
- `captions.srt` — matches the burned caption exactly ("POP", 0.000–1.000 s).
- `upload-kit.md` — selected title, alternate, description with sound-effect credit, hashtags, pinned comment.
- `render.mjs` — render script; `qa/contact-sheet.png` and `qa/frame-{0,5,15,29}.png`, visually inspected.

Fresh muse.ai temporary links for Gemini (11-quality-check), expire 2026-12-27 10:09 IST; anyone with a link can open it, ask Muse for fresh links if expired:
- Final MP4: https://muse.ai/files/1445392048660805/4346902238775747/iq95q1q9so8u481z1kzk7gho/final.mp4
- Thumbnail: https://muse.ai/files/1445392048660805/1751680823184405/wgz6oxi1nxiz5crxc8cqwq1t/thumbnail.png

## ffprobe specs
- Video: h264, 1080×1920, 30/1 fps, 30 frames, yuv420p, crf 21, faststart.
- Audio: AAC, 48 kHz stereo; narration at offset 0.40 s, one soft bubble pop SFX at frame 15 (0.50 s) at volume 0.25, clearly below the voice, tail faded out by 0.85 s. No background music in this demo; SFX credit (rubberduck, CC0 1.0) is in the upload kit.
- Duration: 1.000 s exactly.

## Loudness
- Integrated: −12.8 LUFS (target ≈ −14; single-pass loudnorm on a 1 s clip with 0.64 s of silence measures hot), true peak −1.0 dBFS, measured with ebur128.

## QA list
- [x] Frame 0: dot fully visible and already growing (frame 0 → 5 mean absolute pixel difference 2.70), caption "POP" shown, logo top-right, no bars/frame border.
- [x] Caption: single lower line, no box, exact script wording, shown the whole second; `.srt` matches.
- [x] Peak lands on the spoken word: dot peaks at frame 15 (0.50 s), mid-word ("Pop!" 0.40–0.60 s from real word timestamps).
- [x] Loop seam: frame 29 vs frame 0 mean absolute pixel difference 0.84 (vs 6.70 for frame 0 vs frame 15); same centre, background, caption, and logo, no duplicated end frame.
- [x] Motion present in every sampled frame; no static hold, flash, or strobe.
- [x] Audio: voice clear over the pop SFX; last 0.15 s measures −91 dB (silence), so no tail or click at the loop restart; no clipping, true peak −1.0 dBFS.
- [x] Thumbnail "POP" readable in the lower third, no overlap with the logo or dot.

## Honest gaps
- Loudness measures −12.8 LUFS against the ≈ −14 target; acceptable for a 1 s demo, a two-pass loudnorm would land closer.
- Caption is the skill-standard 56 px, which reads small against a 1080-wide frame; kept per the short skill.
- The dot is a single painted sprite scaled in code, so the pulse is a scale change only, with no squash or secondary motion.

## Handoff
- Quality check (11, Gemini): watch the linked final MP4, verify title/thumbnail promise and the loop seam independently.
- Final approval is the owner's (topic and storyline already approved); nothing uploads before the owner says "upload now" or gives date/time/timezone.
- Upload (12, Gemini): use `render/upload-kit.md`, thumbnail, and pinned comment as packaged; sound-effect credit is in the description.
- After owner approval of the final render, save the reusable render code to `templates/short/` before the run is finished.
