# Assets not in this repo

Restore with `bash scripts/restore-assets.sh [custom-skills-dir]`.

- `skills/short`: `npm install` for node modules; audio per its `audio-credits-*.md`; sprites, plates, style boards and fonts come from the owner's local skill folders.
- Fonts, music, SFX and style references for `skills/short`: downloaded by `restore-assets.sh` from https://github.com/doorlessai/stickman-video-director at commit `cfe229e4ef6dd36febd540c9af40808a14124ed4` (MIT; audio and fonts keep their own licenses, copy credits). The download is large and can take several minutes.
- Logo: decoded from `assets/Pidailey-logo.png.b64`.
- rea-video: separate install, commit in `VERSIONS.md`.
- Keys: copy `config.example.env` to `.env`; never commit.

No file over 10 MB, no secrets, no rendered outputs in Git.
