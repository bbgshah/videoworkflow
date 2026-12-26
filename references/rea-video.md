# rea-video — reference breakdown tool

- Repo: https://github.com/JuneYaooo/rea-video
- Pinned commit (owner's local install): `f5226aeb83968d03dc2f6a557e119accb34c44e9`
- License: see upstream repo. Local, free; optional paid VLM/Capsule parts are NOT used without explicit owner approval.

## Install (isolated, per machine)
```bash
git clone https://github.com/JuneYaooo/rea-video ~/workspace/rea-video
cd ~/workspace/rea-video && git checkout f5226aeb83968d03dc2f6a557e119accb34c44e9
python3 -m venv .venv && .venv/bin/pip install -e .
.venv/bin/rea-video --help
```
Review code before running (third-party). Keep in its own folder/venv.

## Required analysis workflow

Every study uses [Codevideo learning](../codevideo/presets/README.md), including standalone analysis requests. Use the installed Rea Python environment for the shared command. Complete test renders, storage and GitHub verification before reporting success. The private numerical summary helps with frame review.

For new Shorts/Videos, the assigned reference agent handles an owner-supplied public YouTube link before research, then hands back to Gemini. Use both verified IDs in the [05 handoff](../codevideo/presets/README.md#production-handoff). Other explicitly chosen visual directions skip extraction and retain the pinned creative selection. Older runs retain their recorded graph.

Obtain material only where permitted. Review shots manually, especially pacing, typography, camera, composition and audio. Describe the original assets needed. Record limitations of pixel-only analysis. Remove temporary downloads after verification unless the owner asks to retain them. Never publish source media or raw reports.
