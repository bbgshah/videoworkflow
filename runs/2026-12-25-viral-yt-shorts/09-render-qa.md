# 09-render-qa — Muse/Subhajit

Run: 2026-12-25-viral-yt-shorts. Short, vertical 9:16.
Final MP4 (muse.ai temporary link, expires 2026-12-27 20:15 IST, anyone with the link can open): https://muse.ai/files/1445392048660805/1222757253762737/oiu7rkqruiqqgd9klxljzanp/final.mp4
Thumbnail PNG (same expiry): https://muse.ai/files/1445392048660805/2119006072113375/6ifdomewmzaqk9mfz0igq8iu/thumbnail.png
Preview JPEGs not committed (Muse's GitHub push is text-only); evidence in `render/evidence.txt`, captions in `render/captions.srt`, upload kit in `render/upload-kit.md`.
Also in this commit: workflow.json 08-motion agent flipped back to Claude at the owner's request (temporary takeover over).

## Render
- Rendered committed art + motion code (`motion/motion.mjs`, Muse takeover), narration SHA-256 matches artifacts.json, faster-whisper transcript exact.
- Narration 39.010s natural, no time-stretch; video 1170 frames at 30 fps = 39.000s.
- Music: "Investigations" Kevin MacLeod (incompetech.com), CC BY 4.0, ducked under voice, faded in/out. Credit in upload kit.
- Specs: 1080x1920, h264 yuv420p, 30/1 fps, 1170 frames, AAC 48kHz stereo 160k, faststart, 3,581,721 bytes, SHA-256 `7abd41ea2ed7cec1f5663cebc9f083a67e8aececf3d658790e072d2b5b966557`.
- Loudness: -14.3 LUFS integrated, true peak -0.7 dBFS.
- Artifacts registered + verified: `timestamps` (render/words.json), `final-video` (final_video, link above).

## QA (passed)
- Contact sheet at 0/7/11.5/16/23/29/33.5/38.5s: hook spacecraft + 1981 folder at frame 0, packets + carrier at 7s, carrier alone at 11.5s, page clue at 16s, Earth/pulse at 23s, toggle + dish at 29s, packets resumed at 33.5s, opening composition returns at 38.5s.
- Captions single lower line, no box, start on each phrase's first spoken word; SRT matches burned captions.
- Logo small, transparent, top-right only. No bars, full-bleed 9:16.
- Thumbnail: 45-YEAR FIX? readable, spacecraft + 1981 folder, logo top-right.

## Honest gaps
- Art is flat vector SVG, not B2 watercolor (06-art style choice).
- Sentence pauses (~1.3s) hold captions/visuals; drift and wave pulse fill them.
- Upload kit provisional; 10-package owns final title/description/hashtags.

## Handoff
- ChatGPT (10-package): package against the 45-YEAR FIX? thumbnail and hook; keep music credit; no claim the 1981 cause was identical.
- Muse (11-quality-check): watch linked final with sound after packaging; ask Muse for fresh links if expired.
- Owner: final approval after quality check; words must say "upload now" or give date, time and timezone.
- Claude (12-upload): only after final approval, with thumbnail, SRT and music credit. 08-motion is yours again in workflow.json.
