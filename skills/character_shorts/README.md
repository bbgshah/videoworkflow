# Character Shorts — quickstart for agents

Standalone original-character 2D animation Shorts package. No prior context needed.

## Verify install (renders proven 10s demo from package assets alone)
```bash
cd ~/workspace/custom-skills/character_shorts
python3 scripts/render.py examples/demo-10s.json --out /tmp/demo-check.mp4
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of default=noprint_wrappers=1 /tmp/demo-check.mp4
python3 scripts/contact.py /tmp/demo-check.mp4 --step 0.5 --out /tmp/demo-contact.jpg
```
Deps: Python 3.10+, Pillow, numpy, ffmpeg.

## Build a new Short
1. Read `SKILL.md` (hard rules + workflow), then `references/cast-bible.md`,
   `references/move-catalog.md`, `references/storyboard-template.md`.
2. Storyboard unique move per beat → timeline JSON (copy `examples/demo-10s.json`).
3. Music: `python3 scripts/music.py --bpm 150 --dur 35 --enter 1.2 --out assets/music.wav`
   (or narration per `references/audio-voice.md`).
4. Render, QA per `references/qa-checklist.md`, deliver MP4 + thumbnail + upload kit.
5. Never publish/post/use paid credits without explicit user approval.
