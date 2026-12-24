# Assets manifest — what is NOT in this repo

To keep the repo lean and GitHub-friendly, heavy binaries were excluded during packaging.
Skills' instructions, references, scripts, sprites/plates/icons/fonts (small) are included.
Excluded, and how to restore per machine:

| Excluded | Where it lived | Restore |
|---|---|---|
| `node_modules/` (stickman_shorts ~62 MB) | skills/stickman_shorts | `cd skills/stickman_shorts && npm install` |
| Music/SFX audio (`*.mp3`, ~50 MB) | stickman_shorts/assets/audio | Re-download CC0 tracks per `audio-credits-*.md` in that skill |
| Example/reference videos (`*.mp4`) | stickman_shorts/examples, assets/b2, b3 | Regenerate from skill examples/timelines, or copy from owner's archive |
| HyperFrames framework (~2.4 GB installed) | separate local install | `scripts/install.sh` prints commands; skills/hyperframes* are instructions only |
| rea-video tool + venv (~505 MB) | separate local install | `scripts/install.sh` prints commands |
| API keys / .env | local only | Copy `config.example.env` to `.env`, fill locally, never commit |

Rule for future commits: no file >10 MB, no secrets, no node_modules, no rendered outputs.
Rendered videos belong in the owner's files, not in git history.

## Snapshot-push trim (2026-12-24)

Removed all binary/non-UTF-8 assets so the repo fits GitHub snapshot push
limits (max 2000 files, 16 MiB UTF-8 text, no binary): **148 files,
27,059,450 bytes** — 106 PNG (14,816,550 B), 16 TTF fonts (4,330,368 B),
8 WebP (4,079,728 B), 12 JPG (3,696,928 B), 6 WOFF2 (135,876 B).
By skill (at the time of the trim): stickman_shorts 40 files (style boards, example plates/
sprites, fonts, Pidailey logo), hyperframes 6 WOFF2 preset fonts.
All SKILL.md, scripts, references and workflow docs were kept.

Restore locally (not in git):
- stickman_shorts sprites, plates, sheets, style boards:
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


## Restore + hashes (2026-12-24)
Run `bash scripts/restore-assets.sh` to copy local assets back. Verify with sha256 (first 16 hex shown).
Git LFS alternative: `git lfs install && git lfs track "*.png" "*.ttf" "*.webp" "*.jpg" "*.woff2" "*.mp3"` then commit assets — only with owner approval (bandwidth/storage costs).

| Local asset | Bytes | sha256[:16] |
|---|---:|---|
| custom-skills/stickman_shorts/assets/Pidailey-logo.png | 7686 | 0718fc26dd8b3586 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-carefree.mp3 | 6566713 | 8433b770a630d9b1 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-cipher.mp3 | 9252699 | d3d0614535a61d74 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-classic-horror-1.mp3 | 3736043 | 4c24dd0c10537e2b |
| custom-skills/stickman_shorts/assets/audio/music/bgm-darkest-child.mp3 | 9551329 | 7591bd67ba227c2a |
| custom-skills/stickman_shorts/assets/audio/music/bgm-decisions.mp3 | 3544412 | 2f6632cd35fc689e |
| custom-skills/stickman_shorts/assets/audio/music/bgm-heartbreaking.mp3 | 3947252 | b888fa087b580959 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-impact-moderato.mp3 | 3031166 | a85d378af027d750 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-investigations.mp3 | 3745876 | 699f7a3cd227dfe5 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-morning.mp3 | 3068475 | 25a18be2e8b47ee7 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-sneaky-snitch.mp3 | 5466943 | db1710333d68a215 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-teller-of-the-tales.mp3 | 6798250 | 320b37a09fc37ec5 |
| custom-skills/stickman_shorts/assets/audio/music/bgm-temple-of-the-manes.mp3 | 6336457 | 21774c909751472f |
| custom-skills/stickman_shorts/assets/b1/portrait-approved-2026-11-13.mp4 | 384075 | 1158501e08340f4b |
| custom-skills/stickman_shorts/assets/b2/approved-style-board.jpg | 154041 | 6632fb3987b63f53 |
| custom-skills/stickman_shorts/assets/b2/portrait-approved-2026-11-13.jpg | 46118 | 4d21b418ec195f26 |
| custom-skills/stickman_shorts/assets/b2/portrait-approved-2026-11-13.mp4 | 657761 | f119bcef6da34435 |
| custom-skills/stickman_shorts/assets/b2/public-showcases/b2-colorful-phone-weather.mp4 | 2680284 | b03f6c963f71639a |
| custom-skills/stickman_shorts/assets/b2/public-showcases/b2-colorful-sleep.mp4 | 2782904 | ff918555b4a9d365 |
| custom-skills/stickman_shorts/assets/b3/portrait-approved-2026-11-13.mp4 | 1284554 | b0f54650e2c05137 |
| custom-skills/stickman_shorts/assets/b5/example/assets/fonts/Instrument-Sans-1.ttf | 48552 | d25efe5b0dcf3b36 |
| custom-skills/stickman_shorts/assets/fonts/AmaticSC-Bold.ttf | 144608 | 3dbdd1cb02d77a09 |
| custom-skills/stickman_shorts/assets/fonts/AmaticSC-Regular.ttf | 141044 | cceb66482d8bfffa |
| custom-skills/stickman_shorts/assets/fonts/Anton.ttf | 130324 | fd9301f2837c99df |
| custom-skills/stickman_shorts/assets/fonts/ArchivoBlack.ttf | 90988 | dd9a89a019b4849f |
| custom-skills/stickman_shorts/assets/fonts/Caveat.ttf | 403648 | 0bdb6b660482d315 |
| custom-skills/stickman_shorts/assets/fonts/ComicNeue-Bold.ttf | 52548 | c5949dd254b2b718 |
| custom-skills/stickman_shorts/assets/fonts/ComicNeue-Regular.ttf | 54012 | eb2986a22ec07d26 |
| custom-skills/stickman_shorts/assets/fonts/NotoSans.ttf | 2049096 | bfb7bb691513f12e |
| custom-skills/stickman_shorts/assets/fonts/Nunito.ttf | 132164 | e67d3588b1bcf987 |
| custom-skills/stickman_shorts/assets/fonts/Poppins-Bold.ttf | 155996 | 983676516167748b |
| custom-skills/stickman_shorts/assets/fonts/Poppins-ExtraBold.ttf | 149072 | 5e8a5c3c2a56c3bc |
| custom-skills/stickman_shorts/assets/fonts/Poppins-SemiBold.ttf | 151516 | dae40ca7b35fe750 |
| custom-skills/stickman_shorts/examples/two-moons/assets/chunks-sheet.webp | 565262 | 81d10bd07ca55dc7 |
| custom-skills/stickman_shorts/examples/two-moons/assets/plate-ladder.webp | 689814 | d0cb1fbb70145633 |
| custom-skills/stickman_shorts/examples/two-moons/assets/plate-two.webp | 727806 | 98ba58ed93f1c7e9 |
| custom-skills/stickman_shorts/examples/two-moons/assets/plate-village.webp | 775200 | 804f288291f60567 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-0.png | 114099 | d58c47c76dbbf360 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-1.png | 138264 | 5ed19a91ef7d4759 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-10.png | 140362 | cd295ced9d2bddb0 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-11.png | 78459 | aea1e4dd6828aa88 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-2.png | 105907 | eb9176e6b0582321 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-3.png | 71978 | 05cff22485414589 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-4.png | 95318 | 4a463236b54338ba |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-5.png | 149489 | 1bbe6b5b0da01f2a |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-6.png | 104314 | 6d4baf7c8e7f10cc |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-7.png | 92710 | 07cd535d73b4c8fa |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-8.png | 78052 | 528cf4485852d2ae |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/gold-9.png | 123374 | f956a9facbac1885 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-12.png | 128683 | 32ff972b9dc1c4ac |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-13.png | 173940 | afb8817d47787091 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-14.png | 128910 | fa45208a4a4cb385 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-15.png | 107007 | 5419bfd47487ab3d |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-16.png | 123668 | de8d0018c97b787a |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-17.png | 170824 | c5aee383bfd2d427 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-18.png | 123986 | 22882c868dc9fb98 |
| custom-skills/stickman_shorts/examples/two-moons/assets/sprites/pale-19.png | 118184 | 30b3a08f95a5ab85 |
