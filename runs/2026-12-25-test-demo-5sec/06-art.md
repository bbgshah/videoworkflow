# 06-art — 2026-12-25-test-demo-5sec
Agent: Muse/Subhajit. Style: B2 colorful hand-drawn watercolor, one style pass, style board (`skills/short/assets/b2/approved-style-board.jpg`) as reference for every generated asset.

## Asset set (in `art/`, media — not committed to GitHub)
| File | Size | Notes |
|---|---|---|
| `background-plate.png` | 1080×1920 | Person-free plate: warm cream paper wall, muted sage floor band, thin ink horizon, empty centre, full-bleed |
| `sprite-sheet.png` | 2304×960 | Source sheet: cube → morph → sphere, same terracotta material and lighting |
| `cube.png` | 394×389 RGBA | Painted cube sprite, keyed to transparency |
| `morph.png` | 392×378 RGBA | Mid-morph rounded cube sprite, keyed to transparency |
| `sphere.png` | 377×375 RGBA | Painted sphere sprite, keyed to transparency |
| `thumbnail-base.png` | 1080×1920 | Cube morphing into sphere with slate loop arrow, empty lower third for packaging text; registered as artifact `thumbnail-base` (type `thumbnail`) |
| `contact-sheet.png` | 1600×1000 | All assets together, visually inspected |

## Style lock
- Palette: warm matte paper (`#EFE9DC`/`#F4EFE4`), terracotta object, muted sage floor, slate loop arrow, ink contours (`#2B2622`).
- One object, one material across cube/morph/sphere so the morph reads as the same thing changing shape.
- Background is identical at start and end; nothing in the plate moves, so the loop seam has no background reset.
- No text, characters or logo baked into any asset. Captions and the small transparent top-right Pidailey logo are added in render, per the short skill.

## Notes for motion/render
- Sprite centres are near-identical in size; scale/position interpolation cube→morph→sphere should hold the object's centre and apparent volume steady.
- Caption text follows the critic's correction, not the reference draft: "CAN YOU SPOT THE LOOP" then "BEFORE 5 SECONDS?", single lower line, no box.
- Gap: sprites are ~390 px on the long side; upscale with care or keep the object at or below ~700 px on screen to avoid softness. Regenerate larger if motion needs a bigger object.
- Gap: thumbnail base has no text yet; packaging (09) owns title/thumbnail wording.

## Handoff
- Motion (07): animate cube falling → morph → sphere → bounce out top → re-enter top as cube, over `background-plate.png`; fit to real narration timestamps from voice (08).
- Keep frame 1 fully visible and moving; match pose and velocity across the loop seam.
- Thumbnail base is registered; packaging (09) adds wording in the empty lower third.
- Art assets live locally in `art/`; share via Drive link if another agent needs the files, never as GitHub uploads.
