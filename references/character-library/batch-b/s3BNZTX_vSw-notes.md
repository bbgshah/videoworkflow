# Batch B — s3BNZTX_vSw

> Analysis-only reference study for a generic pose/expression/background library.
> No character designs, names-as-assets, logos or artwork are to be copied; entries below describe *generic* staging, emotion and motion patterns only.

## Metadata
- Title: Shhh… don't wake Kuromi! 😴💤💜 #Kuromi #Sanrio
- Channel: Hello Kitty and Friends
- URL: https://youtube.com/shorts/s3BNZTX_vSw
- Duration: 16.7s (metadata 17s), 1080×1920 native / analysed 720×1280, 24fps, portrait 9:16
- Views at analysis: 70,339
- Upload date returned by yt-dlp: 2026-11-14 (as returned; treat as platform metadata)
- Coverage: full video. Contact sheet every 1.0s (17 frames) + dense check every 0.5s (34 frames).
- rea-video: decompose `--no-vlm --lang en --ocr-lang en --no-asr --no-stems` (no paid/VLM call). Tool detected **7 shots**; its pixel-only labels (cg_3d/code_render, conf. 0.565) are overridden by visual review: flat **2D animation** throughout. Music estimate 156.6 BPM (tool, unconfirmed source).

## Shots (rea-video boundaries, visually described)
| # | Time | What happens (generic description) |
|---|---|---|
| 1 | 0.00–0.33 | Fast push/pan into a purple room; a bandaged mummy-like figure foreground right, piano top-left. Hook = looming figure, no title card. |
| 2 | 0.33–1.88 | Two mummy figures shuffle/tiptoe rightward past piano; a small pink sleeper is visible behind furniture top-centre. |
| 3 | 1.88–6.54 | Cut to extreme close-up: hooded character asleep on side, face mask on, eyes shut, body horizontal filling lower frame; mummy passes behind (2.2–3.7s), grey cat enters left edge ~6.1s. Very slow drift. |
| 4 | 6.54–9.04 | Same sleeping close-up, near-static hold; only breathing-scale micro-motion / background parallax. |
| 5 | 9.04–15.88 | Character rolls from side-lying to prone/front-facing, chin/paws on floor, still eyes-closed, then one-eye peek + small smile ~12–13.5s; mummy crosses foreground as a wipe ~14.2s; grey cat reaction insert bottom-right ~15.2s with two yellow emphasis shapes. |
| 6 | 15.88–16.21 | Foreground mummy fills frame (slide/wipe transition). |
| 7 | 16.21–16.67 | Mummy exits right, sleeper partly visible left; loop-friendly tail, no end card. |

Average shot ≈2.4s, but distribution is extreme: two sub-0.5s bookends around one ~13s sleeping hold split by micro-cuts. Rhythm = fast threat → long stillness → tiny facial payoff → fast exit.

## Unique poses / expressions / moves (14)
By emotion/action; timestamps are first clear occurrence.

### Sleep / calm
1. **Side-lying full sleep** (2.2s) — body horizontal, head turned 90° to camera, eyes curved shut, tiny open smile, paws tucked right. Portrait trick: rotate the whole body so a landscape sleeping pose fills a 9:16 frame diagonally.
2. **Prone chin-rest sleep** (9.2–11.2s) — after a slow roll, face front, chin near floor, forepaws flat either side, ears/hood points up; symmetrical “rug” silhouette.
3. **Breathing hold** (4.2–8.2s) — no pose change for ~4s; life comes from 1–2px scale/position breathing and background drift, not limb motion.
4. **Contented closed-eye smile** (11.2s) — mouth opens slightly while eyes stay shut; emotion change carried by mouth only.

### Sneak / tension (secondary figures)
5. **Mummy tiptoe shuffle** (0.2–1.7s) — arms bent forward zombie-style, body swaying side-to-side, feet hidden by trailing bandage “skirt” so no walk cycle is needed.
6. **Paired tiptoe** (1.2s) — second identical figure offset behind-left, same cycle phase-shifted; depth from overlap + scale, not perspective.
7. **Background pass-behind** (3.2s) — large figure crosses behind the sleeper's head, eyes/mouth downturned (worried), creating threat without waking payoff.
8. **Foreground wipe pass** (14.2s, 16.2s) — figure crosses *in front*, filling frame; doubles as transition and gag reset.

### Wake / mischief payoff
9. **Slow roll-over** (8.2–9.7s) — side-lying → prone in ~1.5s, head leading, body following; the only large body move in the middle 10s, so it reads as an event.
10. **One-eye peek** (12.2s) — one eye opens as a flat half-lid while the other stays shut, small smirk; classic “pretending to sleep” read in a single frame.
11. **Peek + grin** (13.2s) — same pose, mouth opens; escalation by mouth only, head does not lift.
12. **Deadpan side-eye reaction** (15.2s, grey cat) — front-facing, ears up, flat mouth, half-lid eyes looking off-camera; contrast character supplies the judgement the sleeper won't.
13. **Emphasis-shape pop** (15.2s) — two plain yellow wedge shapes beside the reactor's head; punctuation without text.
14. **Partial-frame exit** (16.2s) — sleeper cropped by left edge while foreground figure dominates right; ends mid-motion for looping.

## Background library
- **B1 Purple music room (0–1.9s):** magenta upright piano top-left, sheet music, tiled lilac floor with teal cloud/mist shapes at floor level, deep-purple wall panels. Foreground mist = soft occlusion layer characters shuffle through.
- **B2 Dream-cloud wall (1.9–16.7s):** flat horizontal bands of magenta/purple with repeating teal scalloped clouds (3 rows), dark-purple wainscot/arch pattern along the bottom ~15%. Zero perspective; rows can parallax at different speeds. The sleeper lies *on* the wainscot line, which acts as a floor/bed edge.
- Palette staging: saturated magenta/teal background vs black-and-white character = instant silhouette read at thumbnail size. Green face-mask patch is the single accent colour on the face.
- Interaction: background is never touched except as floor line; all depth is layering (mist → figures → piano / clouds → sleeper → foreground wipe figure).

## Portrait staging
- Subject occupies 70–100% of frame width; head alone ~55% width in close-up. Negative space is all above (cloud rows), none at sides — cropping is intentional, ears/hood tips touch frame edges.
- Horizontal body in a vertical frame via 90° head turn + prone front pose; verticality supplied by hood points/ears and stacked cloud rows.
- Reaction insert placed bottom-right, smaller scale, looking up-left toward the main subject — eyeline geometry works even cropped.

## Timing / rhythm
- 0–1.9s threat setup (2 shots), 1.9–9.0s stillness (2 shots, ~7s), 9.0–13.8s roll + peek payoff, 14–16.7s wipe-out/loop.
- Facial changes are spaced ~1s apart and held; no lip-sync, no dialogue dependence — readable muted.
- Reusable pattern: *long hold + one-feature-at-a-time face change* (eyes → mouth → one eye) stretches 3 expressions across 12 seconds.

## Files
- `s3BNZTX_vSw-contact.jpg` (1s interval, timestamped), `s3BNZTX_vSw-storyboard.jpg` (rea-video storyboard)
- Downloaded reference deleted after analysis.
