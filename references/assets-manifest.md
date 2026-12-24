# Assets manifest — what is NOT in this repo

To keep the repo lean and GitHub-friendly, heavy binaries were excluded during packaging.
Skills' instructions, references, scripts, sprites/plates/icons/fonts (small) are included.
Excluded, and how to restore per machine:

| Excluded | Where it lived | Restore |
|---|---|---|
| `node_modules/` (stickman_shorts ~62 MB) | skills/stickman_shorts | `cd skills/stickman_shorts && npm install` |
| Music/SFX audio (`*.mp3`, ~50 MB) | stickman_shorts/assets/audio | Re-download CC0 tracks per `audio-credits-*.md` in that skill |
| Example/reference videos (`*.mp4`) | stickman_shorts/examples, assets/b2, b3; character_shorts/examples | Regenerate from skill examples/timelines, or copy from owner's archive |
| Demo music (`*.wav`) | character_shorts/assets | Regenerate with character_shorts scripts/music.py |
| HyperFrames framework (~2.4 GB installed) | separate local install | `scripts/install.sh` prints commands; skills/hyperframes* are instructions only |
| rea-video tool + venv (~505 MB) | separate local install | `scripts/install.sh` prints commands |
| Pidailey AutoClip skill | owner's parked skills | Not part of this workflow package; add separately if needed |
| API keys / .env | local only | Copy `config.example.env` to `.env`, fill locally, never commit |

Rule for future commits: no file >10 MB, no secrets, no node_modules, no rendered outputs.
Rendered videos belong in the owner's files, not in git history.

## Snapshot-push trim (2026-12-24)

Removed all binary/non-UTF-8 assets so the repo fits GitHub snapshot push
limits (max 2000 files, 16 MiB UTF-8 text, no binary): **148 files,
27,059,450 bytes** — 106 PNG (14,816,550 B), 16 TTF fonts (4,330,368 B),
8 WebP (4,079,728 B), 12 JPG (3,696,928 B), 6 WOFF2 (135,876 B).
By skill: character_shorts 102 files (sprites, plates, sheets, contact
images, fonts), stickman_shorts 40 files (style boards, example plates/
sprites, fonts, Pidailey logo), hyperframes 6 WOFF2 preset fonts.
All SKILL.md, scripts, references and workflow docs were kept.

Restore locally (not in git):
- character_shorts / stickman_shorts sprites, plates, sheets, style boards:
  regenerate with each skill's asset scripts/prompts, or copy from the
  owner's local skill folders (`~/workspace/custom-skills/<skill>/assets/`)
  / archive. Fonts: download the named families (Caveat, Poppins, Anton,
  Archivo Black, Amatic SC, Comic Neue, Nunito, Noto Sans, Instrument Sans)
  from Google Fonts into the same `assets/fonts/` paths.
- Pidailey logo: copy owner's transparent logo to
  `skills/stickman_shorts/assets/Pidailey-logo.png`.
- HyperFrames preset fonts (EB Garamond, Inter, JetBrains Mono WOFF2):
  restored by the HyperFrames framework install / Google Fonts download
  into `skills/hyperframes/assets/frame-presets/code-editorial/fonts/`.

Rule going forward: repo stays text-only (UTF-8), under 15 MiB total;
binaries live locally per machine and are documented here.
