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
| custom-skills/character_shorts/assets/cast-contact.jpg | 620292 | b07b15314ae80417 |
| custom-skills/character_shorts/assets/demo-contact.jpg | 413572 | ce30d9f6e1a5283f |
| custom-skills/character_shorts/assets/fonts/ArchivoBlack.ttf | 90988 | dd9a89a019b4849f |
| custom-skills/character_shorts/assets/fonts/Caveat.ttf | 403648 | 0bdb6b660482d315 |
| custom-skills/character_shorts/assets/fonts/Nunito.ttf | 132164 | e67d3588b1bcf987 |
| custom-skills/character_shorts/assets/icons/exclaim.png | 2590 | dc3d8eb74eeb1042 |
| custom-skills/character_shorts/assets/icons/heart.png | 1726 | 0366f1d3f674ca56 |
| custom-skills/character_shorts/assets/icons/lightbulb.png | 2225 | 46f744b762fcdcd7 |
| custom-skills/character_shorts/assets/icons/note.png | 1331 | 7630431f49c8f8b1 |
| custom-skills/character_shorts/assets/icons/question.png | 4467 | 66828b0dd9eab083 |
| custom-skills/character_shorts/assets/icons/scribble.png | 2418 | 9370f0eb8be34515 |
| custom-skills/character_shorts/assets/icons/spark.png | 1730 | a64aa0e420b2c38d |
| custom-skills/character_shorts/assets/icons/sweat.png | 1572 | 576516de5c4e143a |
| custom-skills/character_shorts/assets/icons/zzz.png | 6413 | a4c8db17cf895eae |
| custom-skills/character_shorts/assets/logo.png | 7686 | 0718fc26dd8b3586 |
| custom-skills/character_shorts/assets/music-demo-150bpm.wav | 1920044 | 663446401ac40d2b |
| custom-skills/character_shorts/assets/plates/bedroom-wash-night.png | 691188 | 35ae16d237472fc1 |
| custom-skills/character_shorts/assets/plates/bedroom-wash-pink.png | 737191 | d14551a15f9bd972 |
| custom-skills/character_shorts/assets/plates/bedroom-wash-red.png | 746941 | 7805507dd33ffe2e |
| custom-skills/character_shorts/assets/plates/bedroom-wash-sunrise.png | 719319 | 6b595ed34a8fef9d |
| custom-skills/character_shorts/assets/plates/bedroom-wash-warm.png | 742076 | edf3f5626c70a56b |
| custom-skills/character_shorts/assets/plates/bedroom.png | 783192 | 7fbcf14835b0794f |
| custom-skills/character_shorts/assets/plates/cafe.png | 39078 | 7e4bee0ee6e4ae3b |
| custom-skills/character_shorts/assets/plates/desk.png | 42461 | 7e9e6f4b315ca45f |
| custom-skills/character_shorts/assets/plates/horizon.png | 69330 | 70fa9615ee41bea7 |
| custom-skills/character_shorts/assets/sheets/bramble-sheet.jpg | 348161 | 4800bc3bcb35436d |
| custom-skills/character_shorts/assets/sheets/lulu-sheet.jpg | 247106 | a356529b917361ea |
| custom-skills/character_shorts/assets/sheets/miso-sheet.jpg | 144966 | 86fb27635c8aa58a |
| custom-skills/character_shorts/assets/sheets/nana-sheet.jpg | 331864 | 5a9e8291b68c3ece |
| custom-skills/character_shorts/assets/sheets/piko-sheet.jpg | 295929 | 756254bdae930a7c |
| custom-skills/character_shorts/assets/sheets/raw/media-generation-character-pose-sprite-sheet-on-0-02677a26-ce54-4ab2-9a28-d3fdf2d8477e.webp | 284106 | 1a6ecb2ef18acb68 |
| custom-skills/character_shorts/assets/sheets/raw/media-generation-character-pose-sprite-sheet-on-0-20fb37aa-53bc-4385-827f-06579fc7a135.webp | 311886 | e00e84b3428b3617 |
| custom-skills/character_shorts/assets/sheets/raw/media-generation-character-pose-sprite-sheet-on-0-2780d628-8c4c-4f0d-b7e5-735924f90087.webp | 381010 | d9c561a8cb9fb887 |
| custom-skills/character_shorts/assets/sheets/raw/media-generation-character-pose-sprite-sheet-on-0-ac354b1d-7872-49e7-b506-2e35e0640aba.webp | 344644 | cd925a01d85cdd7f |
| custom-skills/character_shorts/assets/sheets/rocco-sheet.jpg | 392665 | 0393051b4f63c10f |
| custom-skills/character_shorts/assets/sprite-library.jpg | 326593 | a66029aac16c8c2e |
| custom-skills/character_shorts/assets/sprites/bramble/pose-00.png | 109896 | f63ac96604a231e9 |
| custom-skills/character_shorts/assets/sprites/bramble/pose-01.png | 114285 | 9466d96bc20c3dec |
| custom-skills/character_shorts/assets/sprites/bramble/pose-02.png | 116543 | 77a142575f663a0c |
| custom-skills/character_shorts/assets/sprites/bramble/pose-03.png | 110566 | a0e6021985dcd5dd |
| custom-skills/character_shorts/assets/sprites/bramble/pose-04.png | 120091 | 9014f50a9f821a5d |
| custom-skills/character_shorts/assets/sprites/bramble/pose-05.png | 117995 | 3bb5a5fa7b37f40c |
| custom-skills/character_shorts/assets/sprites/bramble/pose-06.png | 130574 | 9669643cda55c048 |
| custom-skills/character_shorts/assets/sprites/bramble/pose-07.png | 124844 | 70797e451b883f14 |
| custom-skills/character_shorts/assets/sprites/bramble/pose-08.png | 115414 | 05b2adc4a974d543 |
| custom-skills/character_shorts/assets/sprites/bramble/pose-09.png | 109722 | e41611b2b63a8d24 |
| custom-skills/character_shorts/assets/sprites/bramble/pose-10.png | 124586 | ecb2300a5ce76b3d |
| custom-skills/character_shorts/assets/sprites/bramble/pose-11.png | 110409 | 7d5830c712bd0e27 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-00.png | 102627 | 953b38cc20f7c672 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-01.png | 123809 | e110236840b34c51 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-02.png | 112320 | d9655f01800a30d3 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-03.png | 121061 | c27dbb1e10add9ec |
| custom-skills/character_shorts/assets/sprites/lulu/pose-04.png | 117420 | 3a69b826ebffef54 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-05.png | 115994 | 767bb263e9048bd6 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-06.png | 128157 | ea6f28c4a68e4082 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-07.png | 127637 | 337a883202350096 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-08.png | 112683 | c3dc10683ebc729c |
| custom-skills/character_shorts/assets/sprites/lulu/pose-09.png | 116574 | b7bc356bd9061908 |
| custom-skills/character_shorts/assets/sprites/lulu/pose-10.png | 143782 | d28a1d1877da795d |
| custom-skills/character_shorts/assets/sprites/lulu/pose-11.png | 119560 | 87617f1c19b2fa4b |
| custom-skills/character_shorts/assets/sprites/miso/pose-00.png | 143868 | fc0d99f0dc60096e |
| custom-skills/character_shorts/assets/sprites/miso/pose-01.png | 157336 | cf65c491044f37a3 |
| custom-skills/character_shorts/assets/sprites/miso/pose-02.png | 167492 | b8bf4d3c297cba5f |
| custom-skills/character_shorts/assets/sprites/miso/pose-03.png | 174506 | 771013e6c6ac6386 |
| custom-skills/character_shorts/assets/sprites/miso/pose-04.png | 231247 | 2bd084af8bad79aa |
| custom-skills/character_shorts/assets/sprites/miso/pose-05.png | 165076 | 984940e0872d5c52 |
| custom-skills/character_shorts/assets/sprites/nana/pose-00.png | 103864 | ed728b5db6c67dae |
| custom-skills/character_shorts/assets/sprites/nana/pose-01.png | 97708 | 5975218071a7ec2b |
| custom-skills/character_shorts/assets/sprites/nana/pose-02.png | 96878 | 922f287e69fa8d66 |
| custom-skills/character_shorts/assets/sprites/nana/pose-03.png | 97305 | 7c14fed47ff69762 |
| custom-skills/character_shorts/assets/sprites/nana/pose-04.png | 116966 | 5294aa51b27b8a26 |
| custom-skills/character_shorts/assets/sprites/nana/pose-05.png | 111564 | 4ebe1ab3369f0a17 |
| custom-skills/character_shorts/assets/sprites/nana/pose-06.png | 124981 | a1fdd087d3da265c |
| custom-skills/character_shorts/assets/sprites/nana/pose-07.png | 123745 | e7f4395d2d147b83 |
| custom-skills/character_shorts/assets/sprites/nana/pose-08.png | 107370 | 495a85ddbbefa4d0 |
| custom-skills/character_shorts/assets/sprites/nana/pose-09.png | 100010 | 308607b6fcc2f9f7 |
| custom-skills/character_shorts/assets/sprites/nana/pose-10.png | 114785 | 7f195ac53129e018 |
| custom-skills/character_shorts/assets/sprites/nana/pose-11.png | 95096 | 0899449c1df1942b |
| custom-skills/character_shorts/assets/sprites/piko/pose-00.png | 88354 | 4ef767b05dcf7a04 |
| custom-skills/character_shorts/assets/sprites/piko/pose-01.png | 89671 | 644e7a3cd84df359 |
| custom-skills/character_shorts/assets/sprites/piko/pose-02.png | 83774 | c1c506aeb2970fe6 |
| custom-skills/character_shorts/assets/sprites/piko/pose-03.png | 92126 | 8b64a3411bd1bc5f |
| custom-skills/character_shorts/assets/sprites/piko/pose-04.png | 97154 | 3a92d598c13671d5 |
| custom-skills/character_shorts/assets/sprites/piko/pose-05.png | 96007 | 753dc436bebba430 |
| custom-skills/character_shorts/assets/sprites/piko/pose-06.png | 108660 | 6b95280f5749546c |
| custom-skills/character_shorts/assets/sprites/piko/pose-07.png | 102940 | b1ba5031e8ead67b |
| custom-skills/character_shorts/assets/sprites/piko/pose-08.png | 86614 | e8e1355e7c79bad9 |
| custom-skills/character_shorts/assets/sprites/piko/pose-09.png | 83959 | 4de6d7c8fd96503a |
| custom-skills/character_shorts/assets/sprites/piko/pose-10.png | 103443 | 68a5287ffab0b72b |
| custom-skills/character_shorts/assets/sprites/piko/pose-11.png | 83535 | 67b935386970d491 |
| custom-skills/character_shorts/assets/sprites/rocco/pose-00.png | 132284 | c311d740643f9bab |
| custom-skills/character_shorts/assets/sprites/rocco/pose-01.png | 129052 | 5ba2239ce28304e1 |
| custom-skills/character_shorts/assets/sprites/rocco/pose-02.png | 121447 | 83ca12659764a168 |
| custom-skills/character_shorts/assets/sprites/rocco/pose-03.png | 130278 | fdab1087fd657c81 |
| custom-skills/character_shorts/assets/sprites/rocco/pose-04.png | 127676 | e5ae4f297209cde8 |
| custom-skills/character_shorts/assets/sprites/rocco/pose-05.png | 125418 | 0479d5ceb89dcf2a |
| custom-skills/character_shorts/assets/sprites/rocco/pose-06.png | 142912 | 60f378b69bbfa773 |
| custom-skills/character_shorts/assets/sprites/rocco/pose-07.png | 135420 | b080efe7d1bcc56f |
| custom-skills/character_shorts/assets/sprites/rocco/pose-08.png | 123376 | 62e4a6ed927f538a |
| custom-skills/character_shorts/assets/sprites/rocco/pose-09.png | 121582 | 1caedcf52b2e9631 |
| custom-skills/character_shorts/assets/sprites/rocco/pose-10.png | 137009 | cf4276271dd2e3ae |
| custom-skills/character_shorts/assets/sprites/rocco/pose-11.png | 119365 | a8244554c4a47f67 |
| custom-skills/character_shorts/assets/verify-contact.jpg | 375621 | cb3304fcd5ab3be2 |
| custom-skills/character_shorts/examples/demo-10s.mp4 | 1635391 | 89a0c8b465287989 |
| skills-parked/pidailey_autoclip/assets/Pidailey-logo.png | 7686 | 0718fc26dd8b3586 |
