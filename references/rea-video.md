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

## Usage in flow (step 05-reference)
1. Download/obtain reference only where rights allow; public link != reuse rights.
2. Run breakdown: shot list, pacing, captions, audio, editing, filmed/AI/coded verdicts.
3. Output VIDEO.md/report/storyboard; delete downloaded reference media after analysis unless owner says keep.
4. State match/gap plainly before building. Never copy footage/wording (owner's own excepted).
5. Caveat: pixel labels can mislabel flat 2D; verify visually.
