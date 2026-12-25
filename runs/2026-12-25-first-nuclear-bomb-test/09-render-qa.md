# 09-render-qa — Muse/Subhajit

Run: 2026-12-25-first-nuclear-bomb-test. Short, vertical 9:16.
Final MP4 (muse.ai temporary link, expires 2026-12-27 18:33 IST, anyone with the link can open): https://muse.ai/files/1445392048660805/1068465799620848/bimea9dk1bid1p8bjjyxsqmx/final.mp4
Thumbnail PNG (same expiry): https://muse.ai/files/1445392048660805/2243291136588367/7dt21lt9jw1ve039m0dn3qkn/thumbnail.png
Preview JPEGs made locally under `preview/` but not committed: Muse's GitHub push is text-only and a base64 attempt landed corrupt, so it was removed (commits 9f358ea, bdfd6b3); evidence in `render/evidence.txt`; captions in `render/captions.srt`; upload kit in `render/upload-kit.md`.

## Render
- Rendered the committed art + motion code (`motion/motion.mjs`), with CUES aligned to faster-whisper word timestamps from the verified narration (SHA-256 matches artifacts.json; transcript exact). Flash/push now trigger on "Trinity" (3.46s), Fermi slides in on "Physicist" (5.00s), return to opening pose on "power." (9.74s). Caption baseline/logo size set to the short-skill standard.
- Narration 10.410s natural, no time-stretch; video 312 frames at 30 fps = 10.400s, audio trimmed to the frame grid.
- Music: "Investigations" Kevin MacLeod (incompetech.com), CC BY 4.0, ducked under voice, faded in/out. Credit in upload kit.
- Specs: 1080x1920, h264 yuv420p, 30/1 fps, 312 frames, AAC 48kHz stereo 160k, faststart, 1,690,598 bytes, SHA-256 `29b56238a82dfafbafd935697815a5243ccbf530b84d4d0f634980495f4c5679`.
- Loudness: -14.0 LUFS integrated, true peak -1.8 dBFS.
- Artifacts registered + verified: `timestamps` (render/words.json), `final-video` (final_video, link above).

## QA (passed)
- Contact sheet inspected at 0/0.5/2/3.6/4.5/5.5/7/9/10.2s: falling scraps and hook caption at frame 0, flash at the Trinity beat, Fermi in frame from "Physicist", opening hand framing returns for the loop.
- Captions: single lower line, no box, start on each phrase's first spoken word; SRT matches burned captions.
- Logo small, transparent, top-right only. No bars, full-bleed 9:16.
- Loop seam: MAD frame 0 vs frame 311 = 3.1 (vs 15.59 mid-video); composition matches, scrap positions differ slightly.
- Audio tail: last 0.15s mean -38.5 dB, max -23.8 dB, BGM fading out, no click or static.
- Thumbnail: PAPER vs. ATOMIC POWER readable at full size, hand + scraps, logo top-right.

## Honest gaps
- Art is flat vector SVG (06-art gap), not B2 watercolor; hand overlaps Fermi's chest during his beat, as 08-motion warned.
- Loop is a composition match, not a pixel match; caption switches from "power." back to the hook line on replay.
- 1.1s pause between "Trinity?" and "Physicist" is in the narration; flash decay fills it visually.
- Upload kit is provisional; 10-package owns final title/description/hashtags.

## Handoff
- ChatGPT (10-package): package against the PAPER vs. ATOMIC POWER thumbnail and paper-scraps hook; keep the music credit in the description; no yield numbers.
- Muse (11-quality-check): watch the linked final with sound after packaging; ask Muse for fresh links if expired.
- Owner: final approval after quality check; final words must say "upload now" or give date, time and timezone.
- Claude (12-upload): only after final approval, with thumbnail, SRT and music credit.
