# Assets not in this repo

Restore with `bash scripts/restore-assets.sh [custom-skills-dir]`.

- `skills/short`: `npm install` for node modules; audio per its `audio-credits-*.md`; sprites, plates, style boards and fonts come from the owner's local skill folders.
- Logo: decoded from `assets/Pidailey-logo.png.b64`.
- HyperFrames and rea-video: separate installs, commits in `VERSIONS.md`.
- Keys: copy `config.example.env` to `.env`; never commit.

No file over 10 MB, no secrets, no rendered outputs in Git.
