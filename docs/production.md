# Production reference

## Lanes
- Short (default, vertical): workflow.json; art via stickman_shorts.
- Video (landscape): `--format video [--minutes N]`, same steps as Short, max 20 min.
- Clip (any topic): `--format clip`, skill `pidailey_autoclip`; original commentary as text over rights-cleared clips, 15–50 s, no voiceover. Never bypass sign-in, paywalls or DRM.

## Pipeline
HyperFrames (scenes, timeline) · GSAP (animation) · Canvas (procedural graphics) · Whisper (word timestamps) · FFmpeg (mux, captions, audio) · ffprobe (verify). Template: `templates/stickman/`.

## Export
1080×1920, 30 fps (24 only if the reference demands), duration = narration + gentle end, ≈ −14 LUFS, music ducked, end fade.

## Voice
Gemini TTS **Charon**, no API needed. Direction: `# AUDIO PROFILE / ## THE SCENE / ### DIRECTOR'S NOTES / #### TRANSCRIPT`. Free tier ≈10 requests/day: budget 1–2 per Short, never retry-loop on 429. Trim static tail, clean sentence ends, no heavy denoise. Gemini does not mux or burn captions.

## Motion and art
Purposeful animation; no still pose held over narration; no morph/region-move passed off as character animation; no code shapes over painted plates.

## Quality gates
Hook chosen from ≥5 · open gap + loop + comment trigger · match/gap stated · contact sheet viewed · captions word-synced · logo top-right only · title+thumbnail checked as a pair, first frame matches · ffprobe specs and loudness reported · honest gaps · nothing published.

## Failures
429/quota: stop, report reset time. Reference unmatchable: propose closest version, owner decides. Slow render: preview 10 s first. Any paid step: ask.

## Cleanup
Completing the analyst step (after final approval and memory recording) deletes the run folder automatically. No archive.

## Commands
Scenes: `templates/stickman/index.html` (HyperFrames). Final pass: `python3 templates/stickman/render.py --video scenes.mp4 --narration voice.wav --words words.json --logo logo.png [--music bed.mp3] --out final.mp4`. Style and safe zones: `templates/stickman/style.json`. Other formats keep using their own skills.

## Learning
Analyst: `python3 scripts/memory.py record ...` with real Studio numbers only. Scores stay heuristic until calibrated.
