# Character Library — Batch A (Sanrio reference analysis)

> Analysis only, for building an **original** character pose/expression/background library.
> Do not copy Sanrio characters, costumes, logos, names or designs. Patterns below are generic staging/emotion techniques.
> Reference videos were downloaded analysis-only and deleted after analysis. No video generated, no paid calls (rea-video ran with `--no-vlm --no-asr --no-ocr`).

## Videos

| # | Video | Format | Duration | Views* | Pose/move entries | Background sets | Notes |
|---|---|---|---|---|---|---|---|
| 01 | Hello Kitty and Friends Supercute Adventures \| The Perfect Gift S1 EP1 (`pRJ-Dai3oB0`) | 16:9 landscape | 3:43 | 13,799,799 | 30 | 9 | `01-pRJ-Dai3oB0-notes.md` |
| 02 | There's more than one way to jam with Tuxedosam! (`qOuFF4vn1RM`) | 9:16 portrait | 17.6s | 51,341 | 14 | 3 | `02-qOuFF4vn1RM-notes.md` |
| 03 | Our Place (`bypBPa4r_rs`) | 9:16 portrait | 30.0s | 51,481 | 20 | 5 | `03-bypBPa4r_rs-notes.md` |

\* Views as reported by yt-dlp on 2026-12-24. Channel for all three: Hello Kitty and Friends.
Coverage: all three full-length (the "long" video is 3:43, not >10min, so no sampling was needed). Frames reviewed every 0.5s (Shorts) / 2s (long), plus rea-video decompose per video.

**Totals: 64 pose/expression/move entries · 17 background sets · ~98 rea shots (79 + 9 + 10) · contact sheets for all 3 (0.5s/1s Shorts, 2s/5s long) + rea storyboards for 01/02.**

## Top cross-video patterns

1. **Clasp-under-chin + closed arc eyes = delight/gratitude.** The single most reused pose; appears in all 3 videos (gift delight, plant placing, admiring photos). One pose, many contexts.
2. **Emotion lives in the eyes, not the mouth.** Mouths stay tiny (dot / small arc / small "o"); feelings swap via eye shape (dot → arc → sparkle/heart → slanted → "u"), cheek blush, and head tilt. Cheap to animate, reads at thumbnail size.
3. **Silhouette emotion.** Ears/head droop for sadness, sweat drop for nerves, blue-tinted face for shock, body dip for groove — readable even in back view or at small size.
4. **ECU scale jump = punctuation.** Characters normally sit small in a big set (20–60% of frame height); a sudden face-fills-frame close-up marks the joke (02 ending), the emotion (01 sparkle reactions), or the precious action (03 pinning photos).
5. **Background swap for emotion.** Reaction close-ups replace the set with sparkle/pattern/dark/blank backgrounds — state change without new character animation.
6. **Same set, new lighting = new scene.** Café spotlight vs. lights-up (02), shop day vs. house night (01); relighting a drawing is the cheapest scene change.
7. **Dollhouse staging.** Big readable sets, empty floor in the foreground, characters as caretakers/performers inside; foreground blockers (TV back, counter, door frame) add depth to flat art.
8. **Edge-cropping and peek watchers.** Characters half-cropped by doors/counters/frame edges imply a bigger world and create a silent third-party reaction.
9. **Prop beats: carry → place → admire.** Cushion, plant, photos (03); gift box, bracelet hero-insert (01); guitar vs. belly-tap (02). Props escalate from generic to personal.
10. **Entrance = personality.** Confident strut, bouncy hop, sleepy door-answer; a repeated insert (door bell) punctuates each arrival.
11. **Loops on the beat + one-frame expression swaps.** Strum/sway/tap cycles (~0.5–1s) stay alive via eye/mouth changes; hold the funny or cozy loop long, cut fast around it (02's 5.5s groove shot; 03's slow prop beats).
12. **Pair staging vocabulary.** Side-by-side stand, face-to-face talk, side-by-side browse walk, back-view walk, over-shoulder doorway, cheek-to-cheek nuzzle instead of a hug — affection and dialogue without complex arm animation.
13. **Chorus lineups.** Groups arranged in a row (hill cast, trio in shop) react as one; contrasting heights/silhouettes do the comedy.
14. **Portrait vs. landscape.** Portrait: vertical stack (props top, character middle, empty floor bottom), pans to reveal rooms, edge-crop comedy. Landscape: wide two/three-shots, left/right entrances, group lineups across the width, merchandise/set storytelling behind dialogue.

## Files

- `00-emotion-index.md` — lookup poses by emotion/action across all 3 videos

- `01-pRJ-Dai3oB0-notes.md` · `01-pRJ-Dai3oB0-contact-5s.jpg` · `01-pRJ-Dai3oB0-contact-2s-a/b/c.jpg`
- `02-qOuFF4vn1RM-notes.md` · `02-qOuFF4vn1RM-contact-1s.jpg` · `02-qOuFF4vn1RM-contact-0.5s.jpg` · `02-qOuFF4vn1RM-rea-storyboard.jpg`
- `03-bypBPa4r_rs-notes.md` · `03-bypBPa4r_rs-contact-1s.jpg` · `03-bypBPa4r_rs-contact-0.5s.jpg`
- rea-video shot counts: 01 = ~79 shots (37 + 42, decomposed in two halves at 640px, packaging off, after a background time-limit kill; storyboards `01-pRJ-Dai3oB0-rea-storyboard-a/b.jpg`) · 02 = 9 shots · 03 = 10 shots. rea's medium labels (code-render/3D/AI) are pixel-only mislabels for flat 2D animation — notes correct them visually.
