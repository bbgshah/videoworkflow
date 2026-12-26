# Assets not in this repo

Restore with `bash scripts/fetch-assets.sh`.

- `skills/short`: `npm install` for node modules; plates and sprites are generated per video.
- Fonts, SFX and style references for `skills/short`: downloaded by `fetch-assets.sh` from https://github.com/doorlessai/stickman-video-director at commit `cfe229e4ef6dd36febd540c9af40808a14124ed4` (MIT; audio and fonts keep their own licenses, copy credits). The download is large and can take several minutes. Music is not fetched automatically; put original or user-provided authorized tracks in the local music directory, with their credits and rights metadata.
- Logo: decoded from `assets/Pidailey-logo.png.b64`.
- rea-video: separate install, commit in `VERSIONS.md`.
- Keys: put them in a local `.env`; never commit.

No file over 10 MB, no secrets, no rendered outputs in Git.

## Codevideo
The [animation kit](../codevideo/README.md) contains original drawing and motion source. `python3 codevideo/assets/font.py` verifies and restores Open Sans ExtraBold and its copyright notice into ignored local storage. Reuse the existing logo. Store run media and raw Rea reports outside Git.
