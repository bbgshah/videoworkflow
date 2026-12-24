# Expressions — Eye / Mouth / Icon / Blush / Sweat / Blue-Face System

Standalone reference for the `character_shorts` skill. Original characters only: this is
an abstract expression grammar distilled from a 12-video, 209-entry reference library.
Do not copy any reference character's design, costume, logo, or artwork.

## 1. Core principle

**Library unit = pose × eye-state × mouth-state × icon.**

Most "new expressions" in the reference library are a held pose with **one feature
swapped** — eyes become hearts, eyes close into arcs, one eye peeks, mouth alone opens,
pupils become spirals. The head/body rarely moves for emotion. One feature changes, held
~1s, and it reads muted, at thumbnail size, and in a single frame.

Consequences for building:

- Generate **sprite sheets / rig layers** (pose set × eye set × mouth set × icon set),
  not whole new bodies per emotion.
- Storyboard each beat as a tuple, e.g. `pose=clasp-under-chin, eyes=arc, mouth=small-arc,
  icon=sparkles, wash=pink`. A beat is "new" if at least one tuple element changes; a
  strong beat changes two (pose + icon, or eyes + background wash).
- **Eyes carry emotion, mouths stay tiny.** Mouth vocabulary is deliberately small:
  dot / small arc / small "o" / flat line / w-shape / open smile. Never rely on mouth
  acting or lip-sync for the joke.
- **Silhouette is the third channel:** ear/head droop, body dip/sink, head tilt, shoulder
  drop. Emotion must read in back view and at 10–15% frame height before facial detail
  is added.
- **Colour is the fourth channel:** blush, blue-grey shock tint, grey shiver palette,
  background wash (see `scenes-backgrounds.md` §9).

## 2. Eye-state catalog

| Code | Eye-state | Reads as | Typical pairing | Source examples (video ID + time) |
|---|---|---|---|---|
| E01 | Dot eyes (neutral) | Baseline, attentive, listening | Tiny/no mouth; emotion from tilt/body/context | ZDiMmRcxYZs throughout; qOuFF4vn1RM 7.5s still listener |
| E02 | Closed arcs (∩ ∩) | Delight, gratitude, bliss, savouring | Clasp-under-chin, strum/sway loop, nuzzle | pRJ-Dai3oB0 0:52; bypBPa4r_rs 16.5s; ZwXjTCNYZVo 24.2s (^ ^ variant) |
| E03 | "u" content arcs | Unbothered contentment, punchline calm | ECU hold, head still | qOuFF4vn1RM 16.0s |
| E04 | Heart eyes | Love, desire, delight-at-food/object | Clasp, tongue-out smile, background brightens | pRJ-Dai3oB0 0:50; ZwXjTCNYZVo 12.2s |
| E05 | Sparkle/star eyes | Excitement, awe, idea-adjacent joy | Open smile, head tilt, sparkle icons | ZwXjTCNYZVo 1.8s; gWMOBlvrW5M 0:30 |
| E06 | Slanted / angled eyes | Determined, smug, annoyed (by brow angle) | Smirk (smug) or flat frown (annoyed) | qOuFF4vn1RM 1.5s smirk, 13.0s annoyed; pRJ-Dai3oB0 1:04 |
| E07 | Half-lid / heavy lids | Deadpan, weary, unimpressed, sleepy | Flat mouth, freeze; contrast character | ZDiMmRcxYZs 64.2s; ZwXjTCNYZVo 6.2s; s3BNZTX_vSw 15.2s side-eye |
| E08 | One-eye peek | Pretending to sleep, mischief, checking | Other eye shut, small smirk; head does not lift | s3BNZTX_vSw 12.2s |
| E09 | One-eye wink | Confidence, modelling, concentration effort | Smirk (confidence) or effort sparks (focus) | gWMOBlvrW5M 0:28, 0:38; XzvsHLn-Ijg 0:06; -xPViZnfowo 0:07 |
| E10 | Squeezed `><` eyes | Joy peak, tantrum, strain, love | Big grin (joy) or trembling pout (tantrum) — mouth decides | gWMOBlvrW5M 0:40 grin; XzvsHLn-Ijg 0:18 pout; -xPViZnfowo 0:10 |
| E11 | Round / wide blank eyes | Surprise, shock, realisation | Small "o" mouth, freeze, slight lean back | ZwXjTCNYZVo 13.8s; XzvsHLn-Ijg 0:04.5; -xPViZnfowo 0:16.5 |
| E12 | Ring eyes (white-ring pupils) | Strong shock, stunned | Open mouth, tool/prop stopped mid-action | ayX-SP384Sk 21s, 32s |
| E13 | Spiral pupils | Dizzy, exhaustion, overload, shiver | Wobble; climax face; iris-out subject | ZDiMmRcxYZs 196.2s; Yq1CREzlxg0 19–20s |
| E14 | Huge side-eye (one giant white eye) | Judgement, suspicion | Profile/¾ head; eye size does the acting | ZwXjTCNYZVo 9.2s |
| E15 | Drooping / dot-sunk eyes | Deflated, disappointed | Head sinks ~10% frame height, small open frown | ZwXjTCNYZVo 7.8s |
| E16 | Eyes shifted / gaze direction only | Worried, thinking, wanting | Head cocked; no brow needed | ZDiMmRcxYZs 72.2s worried tilt; pRJ-Dai3oB0 0:28 side-glance |
| E17 | Closed flat / bowed eyes | Resignation, dismissal, sigh, defeat | Head bowed or judge-head dismissal | gWMOBlvrW5M 0:05, 0:15; XzvsHLn-Ijg 0:20 |
| E18 | Angled-brow glare | Jealousy, judging, anger peak | Fists to cheeks / chin low; ECU | XzvsHLn-Ijg 0:17; gWMOBlvrW5M 0:12 |
| E19 | Squint / one-eye squint-wink | Angry pout, effort, suspicion | Puffed cheeks, ECU, wash heats | ayX-SP384Sk 14–16s |
| E20 | Blink cycle (dot → shut → dot) | Idle alive, waiting, ECU blink joke | Slow blink = waiting; dart/blink in ECU = punchline | XzvsHLn-Ijg 0:00; qOuFF4vn1RM 14.5s |

Eye escalation ladders (use in order, one rung per beat):

- **Delight:** dot → arc (E02) → sparkle (E05) → heart (E04) → squeezed `><` (E10).
- **Annoyance:** side-glance (E16) → slanted (E06) → angled glare (E18) → squeezed
  tantrum (E10 + pout) → closed dismissal (E17) or defeated closed (E17 + stillness).
- **Shock:** dot → round (E11) → ring (E12) → spiral (E13, if overload/exhaustion).
- **Sleep → mischief:** closed arcs → one-eye peek (E08) → peek + grin (mouth swap only).
- **Fatigue:** dot → half-lid (E07) → closed working (E02/E17) → spiral (E13).

## 3. Mouth-state catalog

Mouths stay tiny. If a beat needs a bigger read, change eyes/icon/wash/scale — not mouth
size.

| Code | Mouth-state | Reads as | Notes / source |
|---|---|---|---|
| M00 | No mouth / absent | Neutral-cute baseline | Barista-type lead, ZDiMmRcxYZs most shots; emotion fully in eyes/tilt |
| M01 | Tiny dot / small arc smile | Content, polite | Default pairing with E01/E02 |
| M02 | Small "o" | Surprise, singing beat, `?` freeze | pRJ-Dai3oB0 2:58; qOuFF4vn1RM 3.0s cycling smile→o→smile on beat; ayX-SP384Sk 6s |
| M03 | Open smile (small) | Delight, singing, idea | gWMOBlvrW5M 0:29–0:31; ayX-SP384Sk 36s |
| M04 | Tongue-out smile | Food joy, excited grin | ZwXjTCNYZVo 1.8s, 12.2s |
| M05 | w-shaped mouth | Savouring, cute chewing | ZwXjTCNYZVo 24.2s with ^ ^ eyes |
| M06 | Flat line / flat frown | Annoyed, deadpan, puzzled | qOuFF4vn1RM 13.0s; pRJ-Dai3oB0 2:50; s3BNZTX_vSw 15.2s |
| M07 | Small open frown / downturned | Deflated, exhausted, defeated | ZwXjTCNYZVo 7.8s; ayX-SP384Sk 22s; XzvsHLn-Ijg 0:20 |
| M08 | Pout (puffed cheeks) | Judging, angry-cute, worried | gWMOBlvrW5M 0:04; ayX-SP384Sk 14s; Yq1CREzlxg0 7s |
| M09 | Trembling / wobbling pout | Tantrum peak | XzvsHLn-Ijg 0:18 with `><` eyes |
| M10 | Wobbly mouth | Nervous | pRJ-Dai3oB0 2:36 with sweat drop |
| M11 | Smirk (asymmetric) | Smug, mischievous, cool | pRJ-Dai3oB0 1:04; ZDiMmRcxYZs 184.2s; gWMOBlvrW5M 0:38 |
| M12 | Tiny open smile in sleep | Contented sleep | s3BNZTX_vSw 2.2s; mouth-only change at 11.2s |
| M13 | Grin (peek + grin) | Mischief escalation | s3BNZTX_vSw 13.2s, head still |
| M14 | Forced smile | Heat/endurance, politeness under strain | Yq1CREzlxg0 27–28s with sweat drops |

Mouth-only beats that work (pose + eyes held): sleep smile opens (M12), peek grin (M13),
singing cycle (M01↔M02 on beat), watcher worried arc appearing inside a background peek
(qOuFF4vn1RM ~10.5s). Mouth-only beats that do **not** work: carrying a joke, dialogue,
or an emotion turn without eye/icon support.

## 4. Icon layer

Silent storytelling, placed in the empty upper frame / negative space beside the head.
Icons pop; they do not fade in slowly (see `effects.md`).

| Code | Icon | Meaning | Placement / timing | Source |
|---|---|---|---|---|
| I01 | `?` question mark | Confusion, blank-page block | Above head, pop on freeze; hold with blank stare 1–2s | ayX-SP384Sk 6s |
| I02 | Lightbulb | Idea | Beside head; pose held from thinking, wash flips | gWMOBlvrW5M 0:09.5; ayX-SP384Sk 36s |
| I03 | Thought puff / thought cloud | Thinking, pacing-think | Beside/above head | gWMOBlvrW5M 0:07; ayX-SP384Sk 33–35s; Yq1CREzlxg0 32s |
| I04 | Scribble cloud | Overwhelm, frustration mass | Overhead, tiny-wide so cloud dominates | ayX-SP384Sk 23s |
| I05 | Hearts (floating) | Love, pride, affection | Beside head / round held object | ZDiMmRcxYZs 44.2s; -xPViZnfowo 0:10; ayX-SP384Sk 37s |
| I06 | Sparkles / star marks | Delight, precious action, presenting | Round head or object; ECU placing focus | pRJ-Dai3oB0 0:52; bypBPa4r_rs 22.5s; gWMOBlvrW5M 0:11 |
| I07 | Sweat drop(s) | Nervous, disappointment, heat | Beside head (nervous) or sliding (heat) | pRJ-Dai3oB0 1:22, 2:36; Yq1CREzlxg0 27s |
| I08 | Emphasis / shake lines, wedges | Startle, judgement punctuation | Two plain wedges beside reactor head; shake lines on body | s3BNZTX_vSw 15.2s; Yq1CREzlxg0 13s, 19s |
| I09 | `Zzz` marks | Sleep, waiting-time gag | Beside dropped head | ZDiMmRcxYZs 132.2s |
| I10 | Music notes | Groove, performing, wake-by-music | Round head/instrument; on beat | Performance loops qOuFF4vn1RM; demo beat grid |
| I11 | Effort spark marks | Concentration at hands/tool | At hands, not head | -xPViZnfowo 0:07 |
| I12 | Radiating tick marks | Hero object, expectation | Round centred insert object | ZwXjTCNYZVo 3.2s menu insert |
| I13 | Thought bubble (goal image) | Aspiration, plan | Bubble containing finished-object pose; shrinks away | -xPViZnfowo 0:00–4.0s |
| I14 | SPLAT / bold text card | Impact punctuation | Full-frame card, ~0.5–1.5s | ayX-SP384Sk 30s; -xPViZnfowo 32.5s |
| I15 | Heat-wave lines | Overheating ground/air | Texture insert over ground | Yq1CREzlxg0 25–29s |

Icon rules:

- One icon family per beat. `?` → lightbulb is a two-beat sequence, not both at once.
- Icon appears in the same frame as the freeze/pose change it punctuates, or one frame
  after; never before the character "has" the feeling.
- Keep icons inside UI-safe area: below top ~25% headroom in portrait unless the icon
  *is* the top-lane gag; never under platform caption/title zones (see
  `camera-zoom.md` §8).
- Icons are flat graphic shapes with the same outline weight as the character; no
  photoreal or emoji rendering.

## 5. Blush, sweat, blue-face, and palette states

| State | Visual | Reads as | Rules | Source |
|---|---|---|---|---|
| Blush (pink cheeks) | Two pink cheek patches / blush marks | Desire, shy, joy peak, nested content | Pair with heart eyes (desire), clasp + look-up (shy), `><` grin (peak); fade in with eye swap, not alone | pRJ-Dai3oB0 0:50, 1:30; gWMOBlvrW5M 0:40; -xPViZnfowo 0:40 |
| Sweat drop (single) | One drop beside head | Nervous, disappointed | Silhouette channel; works at small size/back view | pRJ-Dai3oB0 1:22 droop, 2:36 nervous hold |
| Sweat drops (sliding, multiple) | Big drops slide down face | Heat, endurance | Close-up only; forced smile M14 | Yq1CREzlxg0 27–28s |
| Blue-grey face tint | Whole face tinted blue-grey, pose frozen | Shock | Colour-change emotion, no pose change; hold 0.8–1.5s then release to droop or delight | pRJ-Dai3oB0 0:56 |
| Grey palette character | Character desaturated grey + shake lines | Cold, shivering | Whole-character grade, not just face; spiral eyes optional | Yq1CREzlxg0 19–20s |
| Cream/mess blobs on cheeks | Pale blobs / goo dots on head/hands | Bliss ritual, slapstick mess | Prop-caused; keep blobs still relative to face while head moves | Yq1CREzlxg0 1s; 5oUZffml3X4 ~13s |
| Dark/sparkle/pattern reaction background | Set replaced by sparkle, pattern, dark void, flat colour | Dreamy, desire, emotion peak | Background swap instead of new animation; ECU only | pRJ-Dai3oB0 0:50–1:38; XzvsHLn-Ijg 17.2s void |

## 6. Pose × eye × mouth matrix (build sheet)

Build these poses once; every cell is a usable beat. `●` = observed in library,
`○` = safe extrapolation (same grammar, not directly observed — flag in QA as new).

| Pose | Dot E01 | Arc E02 | Heart E04 | Slanted E06 | Half-lid E07 | Round E11 | Squeezed E10 | Spiral E13 |
|---|---|---|---|---|---|---|---|---|
| Clasp-under-chin | ○ | ● delight | ● desire | ○ | ○ | ○ | ● joy peak* | — |
| Hands to cheeks | ○ | ● squeal | ○ | — | — | ○ | ● tantrum (fists) | — |
| Fist/finger to chin (think) | ● | ○ | — | ○ | ○ | ● `?` freeze | — | — |
| Arms crossed / prop lowered | ○ | — | — | ● annoyed | ● deadpan | ○ | ○ | — |
| Seated behind stage line | ● baseline | ● gratitude/savour | ● heart-eyes | ○ | ● weary | ● surprise | ○ | ○ |
| Standing full-body idle | ● | ○ | ○ | ● confront | ● anchor | ● shock lean | ● strain | ● stunned/wilt |
| Side-lying / prone sleep | — | ● sleep | — | — | ● one-eye peek | — | — | — |
| Back view | ● (no face) | ● (no face) | — | — | — | — | — | — |
| Recline (chair/bed) | ○ | ● bliss | ○ | ● smug (shades) | ○ | ● startle sit-up | ○ | ● shiver |
| Hold-up / presenting | ○ | ● proud | ● love | ○ | — | ○ | ○ | — |
| Work loop (hands at chest/desk) | ● focused | ● meditative | ● love of craft | ● determined | ○ | ● realisation freeze | ● pushing through | ● exhaustion |

\* Squeezed-eyes joy peak observed leaning into mirror/camera rather than literal clasp;
treat clasp+`><` as extrapolation.

Mouth pairing defaults: E01→M00/M01, E02→M01/M03, E04→M04/M03, E06→M11 (smug) or
M06/M08 (annoyed), E07→M06, E08→M13, E10→M03 (joy) or M09 (tantrum), E11/E12→M02,
E13→M07/M02, E17→M07, E18→M08/M06.

## 7. Swap rules

1. **One feature at a time** for held-pose beats: eyes *or* mouth *or* icon *or* wash.
   Changing two at once is reserved for peaks (idea: lightbulb + wash flip; shock: ring
   eyes + freeze + wash flip; delight peak: `><` + blush + lean).
2. **Swap on the beat / on the cut.** Expression swaps land on musical beats (~0.5s apart
   in ECU singing; ~1s apart in sleep/stillness) or exactly on a cut to a reaction single.
   Never drift an eye-state mid-hold without a beat reason.
3. **Hold after swap.** A swapped feature is held long enough to read: minimum ~0.4s
   (one beat at 150 BPM) for loop punctuation, 0.8–2s for a story beat, 2–4s for
   long-form reactions. See §8.
4. **Freeze = punctuation.** Surprise/shock/judgement beats stop body motion for the swap
   (spoon frozen mid-air, tool stopped mid-stroke, stunned mid-step). Resume motion only
   on the next beat.
5. **Deadpan contrast:** when the lead swaps rapidly, the partner freezes (E07/M06).
   When the lead holds still (sleep, blank stare), the partner supplies the reaction
   insert. Never have both characters swap on the same frame unless it is a chorus beat.
6. **Silhouette before face:** droop/dip/tilt lands with or one frame before the eye
   swap, so the emotion reads even if the face is small or turned away.
7. **Background swap is an expression swap.** Sparkle/pattern/dark/void/flat-colour
   reaction backgrounds and wash changes count as the beat's one feature change; keep
   pose/eyes held when the background changes (dreamy clasp, heart-eyes brightening).
8. **No morphing between eye-states** except blink (E20) and breathing micro-motion.
   Eye-states cut/pop in one frame. Morph rules for whole-body changes: `effects.md` §9.
9. **Return to baseline between peaks.** After a peak (`><`, ring, spiral, blue face),
   pass through dot/arc/half-lid before the next peak, or peaks stop reading as peaks.
10. **Unique tuple per beat.** Audit the storyboard: no two consecutive beats share the
    full pose×eyes×mouth×icon×wash tuple; no cycle repeats back-to-back.

## 8. Hold durations

| Beat type | Hold | Evidence |
|---|---|---|
| Loop punctuation swap (groove dip, bliss eyes inside loop) | 1 frame–0.5s, on beat | qOuFF4vn1RM 9.5s dip; ECU swaps ~0.5s apart |
| Proof-clip expression (trailer/montage) | 0.3–1.0s | 5oUZffml3X4 proof clips |
| Standard Shorts reaction single | 0.8–2s | ZwXjTCNYZVo singles 1.5–3s; XzvsHLn-Ijg close-up steps 1–2s |
| Deadpan blank-stare hold | 1–2s | ayX-SP384Sk 7–8s; ZwXjTCNYZVo 16.8–18.2s blank stare |
| Thinking pose before idea | ~1.5s, then icon+wash flip | gWMOBlvrW5M 0:07–0:09.5 |
| Sleep/stillness facial steps | ~1s apart, held; total stillness up to ~7–13s | s3BNZTX_vSw roll/peek chain; breathing hold ~4s |
| Delight/cozy loop hold | 2–7.3s (longest holds in library) | gWMOBlvrW5M mirror delight 7.3s; qOuFF4vn1RM groove 5.5s |
| Long-form reaction | 2–4s | ZDiMmRcxYZs café reactions; pRJ-Dai3oB0 reaction ECUs 1–2s inside two-shots |
| Final emotion hold (no gag resolution) | 1–3s to end / end card | XzvsHLn-Ijg defeated hold; -xPViZnfowo nested content ~3s |

## 9. Sprite-sheet / rig specification

- **Poses:** minimum viable set per lead character — clasp-under-chin, hands-to-cheeks,
  think (fist/finger to chin), arms-crossed/prop-lowered, seated-behind-line, standing
  idle, recline, hold-up/presenting, work loop (2–4 frames), carry, place, back view,
  side profile, sleep side-lying, sleep prone, peek-over-line (heads only).
- **Eyes:** E01–E20 as separate transparent layers registered to head anchor; heart/
  sparkle/spiral/ring replace the whole eye, they are not pupils inside a white.
- **Mouths:** M00–M14 as separate layers; keep mouth width ≤ ~15% of head width except
  open smile/grin peaks.
- **Icons:** I01–I15 as separate transparent sprites, consistent outline weight, sized
  ~20–35% of head width (`?`/lightbulb/hearts), sparkles in clusters of 3–5.
- **Secondary motion:** ear/tail/arm lag, 1–2px breathing scale, slight rotation/bob/
  squash on held poses. This is pose-flip limited animation — honest gap: no hand-drawn
  in-betweens or separate limb articulation unless built (see `qa-checklist.md`).
- **Naming:** `pose_<name>__eyes-<code>__mouth-<code>__icon-<code>.png`, e.g.
  `pose_clasp__eyes-E02__mouth-M01__icon-I06.png`. Storyboard tuples use the same codes.
- **Registration:** all variants share one canvas, one ground/stage-line anchor, one head
  centre; swapping a layer must not shift the silhouette by even 1px (except deliberate
  dip/droop beats).
