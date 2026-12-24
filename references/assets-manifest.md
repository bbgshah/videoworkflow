# Assets not in this repo

Restore with `bash scripts/restore-assets.sh [custom-skills-dir]`.

- `skills/short`: `npm install` for node modules; audio per its `audio-credits-*.md`; sprites, plates, style boards and fonts come from the owner's local skill folders.
- Missing from Git for `skills/short`: fonts (`assets/fonts/`), music (`assets/audio/music/`), style board and reference clips (`assets/b2/`), example plates, sprites and voice (`examples/two-moons/`). Without the owner's folders the worked example will not render.
- Logo: decoded from `assets/Pidailey-logo.png.b64`.
- rea-video: separate install, commit in `VERSIONS.md`.
- Keys: copy `config.example.env` to `.env`; never commit.

No file over 10 MB, no secrets, no rendered outputs in Git.
