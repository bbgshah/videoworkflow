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

## Usage in the optional Muse visual-research branch (step 05-reference)
For new v4 runs this branch is enabled only by a public owner-supplied YouTube link. It starts after topic approval alongside hooks/script development, before storyboard/art. No link means skipped, not a blocked production step. Older runs retain their recorded graph.
1. Download/obtain reference only where rights allow; public link != reuse rights.
2. Run breakdown: shot list, pacing, captions, composition, edit rhythm, and high-level audio observations only. Do not reproduce protected music or identifiable source material.
3. Output a visual-style brief, scene references, and original asset requirements for a new storyboard; delete any lawfully downloaded temporary reference media after analysis unless the owner says keep.
4. State match/gap plainly before building. Never copy footage/wording (owner's own excepted).
5. Caveat: pixel labels can mislabel flat 2D; verify visually.

## Shared analysis adapter
Use [the local bridge](../codevideo/README.md#visual-research) to turn a permitted local breakdown into timing and motion statistics. Review actual frames. Record observations, uncertainty and original art needs in the existing report. Never infer exact motion from a storyboard. Reading the shared art direction does not activate step 05.

## Explicit save requests
Follow [preset learning](../codevideo/presets/README.md) to store anonymous controls. Normal analysis does not write to the shared catalog. Use the installed Rea Python environment for the extractor and keep the matched source and report in private scratch until verification.
