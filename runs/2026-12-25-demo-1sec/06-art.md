# 06-art — 2026-12-25-demo-1sec
Agent: Muse/Subhajit. Style: B2 colorful hand-drawn watercolor, one style pass, style board (`skills/short/assets/b2/approved-style-board.jpg`) as reference for every generated asset.

## Asset set (in `art/`, media — not committed to GitHub)
| File | Size | Notes |
|---|---|---|
| `background-plate.png` | 1080×1920 | Person-free plate: warm cream paper wall, muted sage wash band and thin ink horizon low in frame, empty centre, full-bleed |
| `dot.png` | 711×704 RGBA | Painted terracotta dot with thin irregular ink contour, keyed to transparency |
| `thumbnail-base.png` | 1080×1920 | Terracotta dot at peak size with hand-drawn ink pop lines, empty lower third for packaging text; registered as artifact `thumbnail-base` (type `thumbnail`), verified |
| `contact-sheet.png` | 1600×1000 | All assets together, visually inspected |

Thumbnail base for ChatGPT (09-package), muse.ai temporary link, expires 2026-12-27 09:59 IST; anyone with the link can open it, ask Muse for a fresh link if expired:
https://muse.ai/files/1445392048660805/1762505732261801/28s8krx5qd1ksydqn7bknito/thumbnail-base.png

## Style lock
- Palette: warm matte paper (`#EFE9DC`/`#F4EFE4`), terracotta dot, muted sage wash, ink contours (`#2B2622`).
- One dot, one material: the same painted dot pulses; no second object, character, or scene change in 1 s.
- Background is static and identical at start and end, so the loop seam has no background reset.
- No text or logo baked into any asset. Caption "POP" (single lower line, no box) and the small transparent top-right Pidailey logo are added in render, per the short skill.

## Notes for motion/render
- Dot sprite is 711×704; keep its on-screen peak at or below ~700 px wide to avoid upscale softness.
- Centre the dot, visible and already moving at frame 0, peak scale at frame 15, ease back so frame 29 leads into frame 0 with no duplicated end frame.
- Gap: thumbnail base has no text yet; packaging (09) owns title/thumbnail wording in the empty lower third.
- Gap: narration length is still unverified until voice (08); if "Pop!" runs past 1 s at natural pace, ask the owner instead of time-stretching.

## Handoff
- Motion (07): pulse `dot.png` over `background-plate.png`, peak at frame 15 of 30, fitted to real narration timestamps from voice (08).
- Packaging (09, ChatGPT): thumbnail wording in the empty lower third of the linked thumbnail base.
- Render/QA (10): caption "POP" throughout, logo top-right, verify the loop seam and dot sharpness at peak scale.
- Art assets live locally in `art/`; share via muse.ai temporary link if another agent needs the files, never as GitHub uploads.
