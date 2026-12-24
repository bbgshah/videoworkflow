# Camera & Zoom — Shot Scales, Punch-Ins, Pans, UI-Safe Framing

Standalone reference for the `character_shorts` skill. Original characters/sets only;
camera grammar distilled from a 12-video reference library (2 landscape, 10 portrait)
plus one 21.2s portrait shot breakdown. Default output: **1080×1920, 9:16 portrait**.

## 1. Shot-scale vocabulary

Medium is home base. Tiny-wide and ECU are punctuation at opposite ends; the alternation
between them *is* the rhythm. Do not live at either extreme.

| Scale | Character size | Job | Examples |
|---|---|---|---|
| Tiny-wide | 10–15% of frame height | Gag geography: obstacle/antagonist visible, overwhelm, aftermath, acceptance | Weather wide (Yq1CREzlxg0); overwhelm desk (ayX-SP384Sk 23s); yarn-pile wide (-xPViZnfowo 34s, ~10%) |
| Dollhouse wide | 20–30% height, middle band, huge floor below + wall above | Room is subject, characters are caretakers; establishing, decorating, queue/diorama | bypBPa4r_rs living room; ZDiMmRcxYZs café diorama (4–8 characters landscape) |
| Wide | 30–45% height | Entrances, two-shots in tall room, spotlight pool (~⅓ height), group lineup | qOuFF4vn1RM street/café; pRJ-Dai3oB0 hill lineup (tiny), shop two-shots 40–60% landscape |
| Medium (home base) | 30–60% height; head+desk/table middle-lower frame | Acting, dialogue two-shot, work loop, prop beats | Desk strip (ayX-SP384Sk); counter (ZDiMmRcxYZs); doorway (pRJ-Dai3oB0) |
| Close single | Head 55–80% of frame width; table/desk edge cuts lower third | Reaction singles, judgement, savouring | ZwXjTCNYZVo singles; s3BNZTX_vSw head ~55% width in sleep close-up, subject 70–100% width |
| ECU | Face fills width / cropped by all frame edges; ears/hood cropped | Joke, emotion peak, precious action, final feeling | qOuFF4vn1RM 14.5s blink, 3.0s singing; bypBPa4r_rs 22.5s placing; XzvsHLn-Ijg 17.2s glare; ayX-SP384Sk 14s angry pout |
| Insert | Object fills frame width / centred on flat field; no face | Goal object, judgement, scale gag, entrance punctuation | Menu/plate (ZwXjTCNYZVo); bell/bracelet (pRJ-Dai3oB0); notebook (ayX-SP384Sk) |
| Two-scale | Giant cropped head one corner + tiny mini opposite corner | Judging options, scale contrast diagonal eye-path | gWMOBlvrW5M 12.5–20.5s giant judge + sticker minis |

Scale rules:

- **Scale jump = punctuation.** A sudden ECU after medium/wide marks joke, emotion, or
  precious action. A sudden tiny-wide after close marks overwhelm, geography, or
  acceptance. Both need a held beat after landing (0.8–2s minimum; ECU punchline holds
  up to 3s, qOuFF4vn1RM 14.5–17.5s).
- **Alternate, don't drift.** Tiny-wide ↔ ECU alternation every ~5–8s keeps a static-room
  story moving (gWMOBlvrW5M). Medium bridges them; direct tiny→ECU is allowed for
  shock/joke, ECU→tiny for deflation/acceptance.
- **Centre-frame is special:** presentation/offering, iris-out, insert object, text card.
  Otherwise offset subject, leave look-space / icon space. Landscape close-ups favour
  one side (face right, prop left).
- **Edge-cropping is intentional:** door frame, counter watcher, ECU head, entering/
  exiting figures cropped by frame edges imply a bigger world. Ears/hood tips may touch
  frame edges in close-up; faces must not be accidentally clipped in medium shots.
- **Horizontal body in vertical frame:** rotate sleeper 90° / prone front pose so a
  landscape sleeping pose fills 9:16 diagonally; verticality from ears/hood points and
  stacked background rows (s3BNZTX_vSw).

## 2. Zoom in / push-in rules

Camera is mostly locked in the reference library; movement comes from character loops,
cuts, and background swaps. Zooms are slow, small, and motivated.

| Move | Spec | Use | Evidence |
|---|---|---|---|
| Slow push-in | Wide → medium over ~8s; or gentle drift in spotlight shot | Intimacy, craft loop, entering a groove | -xPViZnfowo 4–12s knitting push; qOuFF4vn1RM 5.2–7.5s spotlight drift |
| Push/zoom to ECU | Medium/full → face ECU in one shot, then hold singing/reaction | Hook escalation inside first 5s | qOuFF4vn1RM 2.8–5.2s zoom to singing ECU |
| Fast push/pan hook | Sub-0.5s push into room, looming foreground figure | Hook = threat/entrance, no title card | s3BNZTX_vSw 0.00–0.33s |
| Pull/zoom across wide | Slow pull revealing full room + tiny character | Aftermath scale reveal | -xPViZnfowo 34–37.4s grey room |
| Micro drift | Very slow drift/parallax during stillness hold | Keeps breathing hold alive without limb motion | s3BNZTX_vSw 1.88–9.04s sleep close-up |

Rules:

- One zoom direction per shot; never zoom in and out in the same shot.
- Zoom ends on a held framing; the expression swap lands *after* arrival or exactly on
  arrival beat, not mid-zoom (except singing ECU cycle).
- Do not zoom to compensate for a weak beat. If nothing changes in pose/eyes/icon/wash,
  a zoom only makes stillness bigger — use a cut to reaction single or insert instead.
- Digital zoom on a flat plate must not move background regions relative to character
  (region-move artifact). Scale the whole composited frame or re-render at new scale;
  keep stage line anchored.

## 3. Punch-in (cut to closer scale)

The library's main "zoom" is actually a **cut**: wide → insert → reaction single →
reaction single (reaction-single editing, §6).

- Punch-in to ECU always pairs with a background decision: sparkle/pattern/dark/void/
  flat colour replaces the set, so the cut reads as emotion, not just magnification
  (pRJ-Dai3oB0 reaction ECUs; XzvsHLn-Ijg void close-up).
- Punch-in steps: wide/medium → close single (judgement) → ECU (peak). Skipping the
  close single is for jokes/shock (medium annoyed → ECU blink, qOuFF4vn1RM 13–14.5s).
- After ECU peak, cut back to medium/wide for consequence or acceptance; do not chain
  three ECUs unless it is an expression-step escalation in one framing (glare → tantrum
  → resignation, XzvsHLn-Ijg 17.2–21.7s, each 1–2s).
- Insert punch-in: object centred, flat field, shortest shots in the edit
  (sub-0.5s bookends/inserts vs 2–7s holds). Return to the face that judges it.

## 4. Zoom out / reveal rules

- Zoom/pull out reveals geography or consequence: giant prop dwarfing characters,
  queue growth, trail length, tiny acceptance sit in the same wide as the problem.
- Reveal by **character/prop entering frame** is preferred to camera zoom-out in
  portrait: sauce mass drops from top, flyer crosses top lane, giant ball waddles in.
  Vertical frame is a drop-in gag machine.
- Bookend framing: return to the exact opening wide/medium composition with wash or
  posture changed (armchair start/end; problem wide → acceptance wide; kitchen
  before/after). Same framing + changed state = resolution read instantly.

## 5. Pans — portrait vs landscape

| | Portrait 9:16 | Landscape 16:9 |
|---|---|---|
| Default pan | Horizontal reveal of room wider than frame (sofa→window→kitchen; trail zones; party room), or slide between stage/audience | Horizontal pans across rooms; entrances left/right along floor |
| Vertical pan | Up/down for vertical gags: falling, growing trail, stacked tiers, drop-in prop; follow rain shaft diagonal | Rare; valance caps top, headroom minimal |
| Follow pan | Follow prop trail, not character (prop-only travelling shot ~6s); pan-follow flyer overhead (fastest cutting, ~1.3s shots) | Follow queue/counter crossing at 3 depths |
| Whip-pan | Into saturated new room = rival/energy entrance (XzvsHLn-Ijg 2.9s) | Not observed as default; cuts + bell insert punctuate entrances |
| Slide transition | Slide/pan between stage and audience (qOuFF4vn1RM 7.5s, 13.0s); slide 0.58s into travelling dance (13th reference 9.125–9.708s) | Foreground head pass as wipe/transition |

Pan rules:

- Pan speed: slow continuous for cozy/decorating (walks and pans replace editing,
  bypBPa4r_rs 10 shots/30s); fast only for whip entrance or flyer follow.
- Keep stage line at constant height through the pan; parallax layers move at different
  speeds (cloud rows, table depths, mist foreground).
- A pan must reveal new story information (room zone, trail length, queue growth,
  watcher). Panning across empty wash with no reveal is dead air — cut instead.
- Locked camera + subject travelling across frame is preferred for dance/groove
  (13th reference shot 4: static camera, subject moves, 5.0s). It keeps the plate
  still and avoids region-move risk.

## 6. Reaction-single editing

Default coverage pattern for jokes and judgement:

```
wide two-shot → object insert → reaction single A → reaction single B → (wide reset)
```

- Jokes are scale (tiny vs giant), stillness (13s sleeping hold split by micro-cuts), or
  repetition (drink-remake loop, chair relocation) — all mute-readable.
- Singles: head 60–80% frame width, table/desk edge lower third, chair backs frame
  singles like thrones. Expression change is a single-feature swap on a held pose.
- Wide resets every ~20–30s in long-form; in Shorts, wide reset after each gag cycle
  (relocation wide → close reaction, ×3).
- Dialogue coverage alternative (landscape): face-to-face two-shot with alternating
  eye/mouth changes in one locked framing; shot/reverse-shot across counter; inserts
  break up coverage. Do not use dialogue coverage for a mute gag.
- Deadpan contrast single: freeze partner (half-lid) while lead emotes; reaction insert
  can be smaller scale bottom-right with eyeline geometry toward subject
  (s3BNZTX_vSw 15.2s).

## 7. Scale punctuation cheat sheet

| Pattern | Sequence | Effect |
|---|---|---|
| Joke ECU | Medium reaction → ECU blink → "u" content → self-pat | Unbothered punchline (qOuFF4vn1RM 13–17.5s) |
| Precious ECU | Dollhouse wide → ECU placing (face barely visible, object + sparkles focus) | Emotional importance (bypBPa4r_rs 21–26.5s) |
| Judge two-scale | Giant head bottom-right + tiny options top-left cycling | Diagonal eye-path, instant read (gWMOBlvrW5M) |
| Overwhelm tiny | Medium work → tiny-wide + scribble cloud | Emotion visualised by shrinkage (ayX-SP384Sk 23s) |
| Scale drop-in | Blank stare wide hold ~2s → giant prop from top | Payoff after comic pause (ZwXjTCNYZVo 16.8–19.8s) |
| Absence wide | Mobile show-off exits → empty upper frame + deadpan below, hold | Joke is absence (XzvsHLn-Ijg 15–17.2s) |
| Acceptance wide | Same tiny-wide as problem, calm posture, sunset wash | Resolution by posture/scale alone (Yq1CREzlxg0 41s) |
| Trailer breather | Sub-second ECUs → one tiny-wide world shot mid-montage → cards | Scale breather (5oUZffml3X4 ~8s) |

## 8. UI-safe framing (portrait Shorts/Reels)

Platform UI overlays top (title/search), bottom (caption, channel, progress), and right
rail (like/comment/share). Frame so story survives all three.

- **Top ~25% headroom minimum** in portrait medium/wide shots: wall/window/sky only.
  Icon pops live below this or deliberately in top lane as the gag (flight lane,
  weather antagonist) — never half-under UI.
- **Bottom ~15%** floor/rug safe zone: no faces, no goal object, no caption-critical
  action. Captions are single lower line, no background (see `audio-voice.md` §7);
  keep character faces and stage-line action above caption zone.
- **Right rail:** keep faces, icons, and insert objects out of the right ~15% column in
  close/ECU shots unless edge-crop comedy is intentional and the face centre is safe.
- **Character scale check:** dollhouse 20–30% height is style-correct but verify at
  phone size with UI overlay mock; scale up ~15% if expression/icon does not read.
  ECU and close singles (head 55–100% width) are inherently UI-safe for emotion.
- **Text cards:** centre text at ~40% height with clouds/pattern top and bottom;
  poster card title top-third, date bottom — both inside safe area, never at edges.
- **Logo:** small transparent logo top-right, no disc/circle, no top-left corner text
  (house rule, `audio-voice.md` §7). Keep it clear of icon pops and flight lane.
- Test every storyboard frame with a UI overlay at 1080×1920 before render; a beat that
  only reads full-screen clean is not finished.

## 9. Camera decision checklist (per beat)

1. What scale? (tiny / dollhouse / wide / medium / close / ECU / insert / two-scale)
2. Cut, punch-in, slow push, pan, or locked? Default locked + cut.
3. Background: full set, relight, wash variant, reaction field, void, or insert field?
4. Stage line height locked to previous shot? Foreground blocker present?
5. Icon/negative-space zone clear of UI? Face clear of caption/rail zones?
6. Hold after landing long enough to read (see `timing-rhythm.md`)?
7. Does this scale change punctuate something, or is it drift? If drift, stay at medium.
