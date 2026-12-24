# Batch C / 02 — XzvsHLn-Ijg (analysis only)

- **Title:** Kuromi has met her match..another Kuromi! 👯‍♀️💜 #Kuromi #Sanrio
- **Channel:** Hello Kitty and Friends
- **URL:** https://youtube.com/shorts/XzvsHLn-Ijg
- **Duration / format:** 21.71s, 360×640 analysed copy, 24fps, 9:16
- **Views / likes (at download, 2026-12-24):** 84,305 views, 680 likes
- **Upload date (metadata):** 2026-10-17
- **Contact sheet:** `02-XzvsHLn-Ijg-contact.jpg` (1 frame/sec, timestamped) · **Storyboard:** `02-XzvsHLn-Ijg-storyboard.jpg`
- **Method:** yt-dlp analysis-only download → `rea-video decompose --no-vlm --no-stems --no-asr --no-packaging --no-ocr --workers 1` (lean flags after a full run OOM-killed) + visual review of contact/detail tiles by the agent. No VLM, no paid calls. Detector labels (AI/3D/code-render) are pixel-statistic guesses and are **wrong here**: visually this is flat 2D character animation. Downloaded reference deleted after analysis.
- **IP note:** Pose/expression/background *patterns* only, described generically for an original character. Do not copy character designs, costumes, logos or artwork.

## Shots (rea-video, 11 shots)

| # | Time | Staging / action |
|---|---|---|
| 1 | 0.0–2.9 | Pale room, costumed side character left-of-centre, arms out; blink / eye-close cycle; mirror, poster, side table, oval rug |
| 2 | 2.9–4.6 | Whip-pan into saturated purple party room; lead character centre, annoyed stance → squeezed-eye strain → round-eye shock as a small grey companion edges in right |
| 3 | 4.6–6.3 | Second, larger version of lead flies in upper-right on a broom, side-saddle, eyes closed, serene |
| 4 | 6.3–9.4 | Broom rider close-up fills frame; smirk → surprised O-mouth → determined grip, background scrolls past |
| 5 | 9.4–12.5 | Wide room: small lead + grey companion anchored bottom-centre/right, flyer crosses top of frame; costumed side character joins right |
| 6 | 12.5–13.7 | Slide/pan follow: flyer loops overhead (back view), ground trio watches |
| 7 | 13.7–15.0 | Pan continues; flyer dives/exits left, ground pair left in frame |
| 8 | 15.0–17.2 | Static wide hold: ground pair deadpan, flyer gone; room dressing carries the beat |
| 9 | 17.2–19.2 | Extreme close-up face fills frame: angry glare, fists pressed to cheeks |
| 10 | 19.2–20.2 | Same close-up: squeezed `><` eyes, wobbling pout (tantrum peak) |
| 11 | 20.2–21.7 | Same close-up: eyes closed, small downturned mouth — deflated/resigned hold to end |

## Unique poses / expressions / moves (by emotion/action)

**Annoyance / rivalry (the spine)**
1. `0:03` Front stance, feet planted, arms low, angled brows, flat mouth — confrontational idle.
2. `0:04` Eyes squeezed shut, head dipped — straining/shouting effort face.
3. `0:09–0:16` Duplicate-self deadpan: small front-facing figure, fists at sides, unblinking stare while chaos happens above/behind. Reused as reaction anchor.
4. `0:17` Extreme close-up glare, brows sharply angled, fists balled against cheeks — jealousy close-up.
5. `0:18–0:19` `><` squeezed eyes + trembling pout — tantrum.
6. `0:20–0:21` Eyes closed, tiny frown, stillness — defeated acceptance; end on the emotion, no resolution gag.

**Surprise**
7. `0:04.5` Round blank eyes, small O mouth, slight backward lean — shock at the double.
8. `0:08` Broom-rider O-mouth, head turn — mid-flight surprise.

**Smug / show-off (the double)**
9. `0:05` Broom side-saddle, eyes closed, chin up — effortless superiority.
10. `0:06–0:07` One-eye wink/smirk while gripping broom, body angled to camera.
11. `0:11–0:14` Overhead loop: back view, broom horizontal, crosses full frame width above the watchers; dive and exit.
12. `0:15` (implied exit) Flyer leaves frame entirely; joke is the empty upper frame + deadpan below.

**Supporting**
13. `0:00–0:02` Costumed side character, arms half-raised, slow blink cycle — "waiting" idle loop.
14. `0:10–0:16` Small grey companion, front-facing, ears up, neutral stare — second reaction anchor; slight head tilts only.
15. `0:11–0:14` Costumed character re-enters right edge, shuffles into lineup — group-of-three bottom row.

Count: **15 unique poses/moves** (6 annoyance/rivalry, 2 surprise, 4 smug/flight, 3 supporting).

## Background library

- **BG-A Pale entry room (0–2.9s):** light lavender wall, diamond wallpaper hint, bat-shaped mirror left, framed poster top-right, small side table, pink oval rug on yellow floor. Sparse; one character, lots of headroom.
- **BG-B Saturated purple party room (2.9–17.2s):** deep purple/pink palette; sofa with oversized witch hat centre-left, arched night window with cobweb top-right, pumpkins + candles bottom-right, bat garlands and hanging ornaments top edge, framed pictures, pink floor. Room is wider than the portrait frame — revealed by pans/slides, characters enter/exit at edges.
- **BG-C Flat dark-purple void (17.2–21.7s):** background drops out completely for the face close-up; only a banner shape at top. Emotion beat = remove the room.
- **Interactions:** broom flight path uses the top third as a "stage lane" above furniture; ground characters never move from bottom row, so motion contrast does the comedy; props (hat on sofa, pumpkins) stay static and frame the action; hanging ornaments mark the top boundary the flyer weaves under.

## Portrait staging

- Three horizontal lanes: top = flight/entrances, middle = furniture/props, bottom = reaction lineup. Almost no vertical camera move; pans are horizontal reveals.
- Scale contrast is the gag: huge flyer close-up (shot 4) vs tiny ground duplicate (shots 5–8) vs face-filling close-up (shots 9–11).
- Characters frequently cropped by frame edges (entering/exiting), making the room feel bigger than 9:16.
- Bottom ~15% kept as floor/rug — safe zone, no faces there.

## Timing / rhythm

- 11 shots / 21.7s ≈ 2.0s per shot; fastest cutting in the middle (shots 6–7 ≈1.3s, pan-follows), slowest at start (2.9s idle) and end (4.5s total close-up across 3 expression beats).
- Structure: idle → rival enters → show-off flight (longest movement) → deadpan hold → emotional close-up escalation in 3 steps (glare → tantrum → resignation), each ~1–2s.
- rea-video audio estimate: music ≈114.8 BPM, voice + possible SFX (unconfirmed, no stems/ASR run).
- Reusable pattern: *static reaction anchor below + mobile show-off above + background removal for final emotion.*
