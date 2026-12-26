# Setup

`python3 scripts/setup.py --profile research|writing|packaging|production|analytics [--install]`
Exits non-zero when a requirement is missing or too old. Versions and pins: `scripts/deps.json`. Connector-only agents need nothing installed. Only `production` needs Node, FFmpeg and rendering tools.

`bash scripts/fetch-assets.sh` downloads the fonts, B2 references and audio and restores the logo (see `references/assets-manifest.md`). Use a local `.env` for keys.

Install only the skills your step lists in `workflow.json` (copy the `skills/<name>` folder into your agent's skill directory).

## Media storage
Binaries (audio, video) stay out of Git (`.gitignore`). Keep them in `runs/<run>/assets/` locally and share them as Google Drive links (upload to Google Drive with the Composio Drive connector, share as "Anyone with the link: Viewer"), and record them in `runs/<run>/artifacts.json`. A link is "stored", not "verified": whoever downloads the file runs `workflow.py artifact verify`.

Optional: render on Google Colab, see [colab.md](colab.md).

## Original animation
For art, motion and render use the [codevideo setup](../codevideo/README.md#setup). Its Node modules resolve the existing short skill dependencies. All four agents can read the style without installing anything. Every agent performing video analysis needs a separate [Rea Video](../references/rea-video.md) installation, the Codevideo setup and GitHub write access. A skipped reference needs no tool installation.
