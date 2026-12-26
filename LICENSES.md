# Licenses & upstream sources

Bundled skills retain their upstream licenses. Keep this file and any LICENSE files
inside skill folders intact when redistributing. Workflow docs (README/AGENTS/
references) and the original skills `short` and `clip` are the owner's.

| Skills in this repo | Upstream | License |
|---|---|---|
| `yt_*` (4) | Jakeschincariol/youtube-agent-skill | MIT |
| `vyral_*` (4) | vyralcontent/content-skills | MIT (modified: promotional text removed) |
| `ffmpeg_skill` | kajisho5/ffmpeg-skill | MIT |
| `short` | Owner original (B2 watercolor model) | Owner — audio is mixed: CC0 and CC BY 4.0 (e.g. Kevin MacLeod; credit required). Check `assets/b-audio-library/CREDITS.md` (fetched by `scripts/fetch-assets.sh`) per track |

External tools referenced but **not** bundled (install locally, own licenses apply):
rea-video (JuneYaooo/rea-video),
ffmpeg (LGPL/GPL depending on build), Gemini TTS (Google terms; free-tier quota applies).

Notes:
- Fonts/sprites/plates inside original skills are owner assets; check per-file credits before reuse elsewhere.

## Codevideo
Original drawing, motion, workflow and demonstration source. No reference frames, recordings or Rea Video source are included. Open Sans ExtraBold is restored separately from [Debian fonts-open-sans 1.11-2](https://deb.debian.org/debian/pool/main/f/fonts-open-sans/) under Apache-2.0. See the package copyright restored alongside the local font. The adapter imports the existing word alignment helper and uses the pinned short skill canvas dependency.
