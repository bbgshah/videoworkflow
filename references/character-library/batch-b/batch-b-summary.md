# Character Library — Batch B Summary

Analysis-only study of 3 Sanrio reference videos for a **generic** pose/expression/movement + background library. No IP/design copying, no video generation, no paid calls (rea-video `--no-vlm`, local yt-dlp/ffmpeg/PIL only). Downloaded references deleted after analysis.

## Counts
| Video | Format | Duration | Views | Shots (rea-video) | Unique poses/exprs/moves catalogued | Backgrounds | Contact frames |
|---|---|---|---|---|---|---|---|
| ZDiMmRcxYZs — Supercute Adventures S1 EP5 “Perfection” | 16:9 landscape | 224.2s (full, <10min) | 4,246,479 | 76 | 24 | 4 sets (sky, exterior, café interior w/ 5 sub-angles, inserts) | 56 @4s (+113 @2s dense check) |
| s3BNZTX_vSw — Shhh… don't wake Kuromi! | 9:16 portrait | 16.7s | 70,339 | 7 | 14 | 2 (music room, dream-cloud wall) | 17 @1s (+34 @0.5s) |
| ZwXjTCNYZVo — A Tiny Order | 9:16 portrait | 30.3s | 194,086 | 18 | 18 | 3 (fancy restaurant, menu insert, bright home) | 20 @1.5s (+41 @0.75s) |
| **Total** | | **271.2s** | | **101** | **56** | **9 background sets** | **93 contact frames** |

All three are flat 2D animation (rea-video's pixel-only cg_3d/code_render labels overridden by visual review; no VLM used).

## Top patterns (cross-video)
1. **Single-feature expression swaps on a held pose.** Eyes→hearts, eyes→arcs, one-eye peek, mouth-only changes, spiral eyes. The head/body rarely moves for emotion; one feature changes, held ~1s. Cheapest, most readable system in all 3 videos — build the library as pose × eye-state × mouth-state matrices.
2. **A horizontal “stage line” anchors every set.** Counter (long), table edge (Tiny Order), wainscot/floor line (Kuromi). Characters act upper-body behind/above it; legs and walk cycles are mostly designed out. Backgrounds swap freely because the line stays put.
3. **Reaction-single editing, not dialogue.** Wide → object insert → reaction A → reaction B. Jokes are scale (tiny vs giant pudding), stillness (13s sleeping hold), or repetition (drink-remake loop), all readable muted.
4. **Deadpan contrast character.** Half-lid penguin / weary cat / judgemental grey cat stays still while the lead emotes. Every video pairs an expressive lead with a flat reactor; the reactor's freeze is the punctuation.
5. **Portrait = stack and crop; landscape = line up.** 9:16: heads 60–100% of frame width, depth-stacking, vertical gags (sauce drop, standing on stool, sideways sleeping body). 16:9: queues, counter two-shots, 4–8-character diorama wides. Same characters/sets, opposite geometry.
6. **Backgrounds are flat pattern fields with one furniture row.** Stripes (both restaurants, dark→light value flip for resolution), scallop clouds, sprinkle wallpaper + striped valance. Depth = 2–3 parallax layers + foreground pass/wipe figures, never perspective modelling.
7. **Emotion changes the background, not just the face.** Heart-eyes brightens the wall to pale yellow; dream-cloud magenta/teal makes a black-and-white sleeper pop; café pink stays constant while fatigue faces escalate.
8. **Timing extremes:** Shorts alternate sub-0.5s bookends/inserts with 2–7s holds (avg shot: Kuromi 2.4s but bimodal; Tiny Order 1.68s). Long-form holds reactions 2–4s and escalates by repeating a work cycle with worsening faces.
9. **Prop inserts replace faces for judgement beats** — latte-art top-down, tiny plate, empty plate, menu illustration, phone photo. Object scale/quality is shown, then cut to the face that judges it.
10. **Loop/ending punctuation is graphic:** foreground wipe + mid-motion exit (Kuromi), happy-arc freeze (Tiny Order), iris-out on spiral eyes (long). No end-card dependence in the Shorts.

## Files
- `ZDiMmRcxYZs-notes.md`, `s3BNZTX_vSw-notes.md`, `ZwXjTCNYZVo-notes.md` — per-video metadata, shots, poses by emotion/action with timestamps, backgrounds, staging, timing
- `*-contact.jpg` — timestamped contact sheets; `*-storyboard.jpg` — rea-video storyboards
