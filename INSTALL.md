# Fresh install

Install only what your own role needs. Nothing paid. Never commit keys (`.env` stays local).

## Gemini, ChatGPT, Claude
Nothing to install with a GitHub connector. With a local copy: Python 3.10+.

## Muse (production)
1. Git 2.30+, Python 3.10+, Node 22.19+, npm 10+, FFmpeg and ffprobe 6.1+.
2. HyperFrames and rea-video at the commits in `VERSIONS.md`.
3. Your own HyperFrames, GSAP and emil animation plugins (not stored in this repo).
4. `bash scripts/restore-assets.sh [custom-skills-dir]` (logo and binary assets).
5. `python3 scripts/setup.py --profile production --install` (installs `skills/short` npm packages and checks versions; it only prints the HyperFrames and rea-video commands).

## Clip only
Python 3.12, FFmpeg with libass and libx264, a bold font for the target language, then `bash skills/clip/scripts/run.sh setup` (Whisper, OpenCV, yt-dlp).

Details: `docs/setup.md`, `references/assets-manifest.md`.
