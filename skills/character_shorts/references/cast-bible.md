# Cast Bible — Character Shorts (original characters, no licensed IP)

All characters: flat pastel 2D, thick dark outline, tiny mouth, eyes carry emotion,
silhouette-readable at 15% frame height and in back view. Sprite sheets are 4×3 grids
on solid green, keyed to transparent PNGs in `assets/sprites/<name>/pose-00..11.png`.
Pose order on every sheet (keep this order when generating new sheets):
00 idle · 01 delight clasp arc-eyes · 02 sleepy · 03 annoyed crossed-arms ·
04 surprised · 05 thinking · 06 wave · 07 kick/dance · 08 yawn · 09 shy blush ·
10 proud hold-up · 11 acceptance smile.
(Lulu/Miso sheets predate this order; their pose map is in the demo timeline below.)

## 1. Lulu — lead (lavender bunny-ear hood girl)
- Look: lavender hood with long bunny ears, gold star pin, mint pajamas, pink crescent
  forehead mark, cream skin, rosy cheeks. Ears are the secondary-motion organ: droop =
  sad/sleepy, perk = alert, one-ear flop = curious.
- Personality: expressive lead. Sleepy → annoyed → delighted arc is her home story.
  Signature: clasp-under-chin + closed arc eyes (delight), eye-rub wake, blanket kick.
- Pose map (demo-proven): 00 asleep · 01 wake · 02 eye-rub · 03 yawn · 04 curious tilt ·
  05 grumpy crossed arms · 06 kick · 07 paw tap · 08 head tilt hearts · 09 clasp delight ·
  10 startle · 11 acceptance wave.
- Scale: hero 430–660px tall in 1080×1920 (22–34% frame), ECU punch-in to 660+.

## 2. Miso — deadpan reactor (grey cat)
- Look: grey loaf cat, half-lid eyes default, tiny frown, pink inner ears, striped tail.
  Tail flick = only emotion leak; freeze is the punctuation.
- Personality: never matches Lulu's energy. Side-eye, deadpan freeze, reluctant paw raise,
  puff startle (only big move), content loaf resolution.
- Pose map: 00 asleep loaf · 01 deadpan awake · 02 side-eye · 03 paw raise ·
  04 puff startle · 05 content loaf.
- Scale: 330–470px, always lower/foreground vs lead, on rug/floor stage line.

## 3. Piko — sleepy deadpan (round teal baby bird)
- Look: round teal body, cream belly, tiny orange beak, one head feather (droops when
  sleepy, springs when surprised), stub wings.
- Personality: stillness comedy. Front-on round body, dot eyes vs partner energy,
  body-percussion belly tap when joining in, unbothered ECU blink → "u" content eyes.
- Best paired with: Rocco (energy contrast) or Nana (chaos vs calm).

## 4. Rocco — smug/confident (orange fox cub)
- Look: orange fox, cream muzzle/chest, green scarf (never green-screen green — keying!),
  sly half-smile default, angled eyes.
- Personality: strut entrance, mirror pose, show-off flight/kick, rivalry ladder
  (slanted eyes → crossed arms → foot tap → pacing → scribble cloud).
- Antagonist energy without being villain; resolution = humbled acceptance.

## 5. Nana — joyful chaos (cream bear cub)
- Look: cream bear, round ears, pink overalls, big blush, open smile default.
- Personality: squeal joy hands-to-cheeks, cheek-to-cheek nuzzle (not hug), prop
  carry→place→admire, escalating enthusiasm, sparkle background follows her.
- Best paired with: Professor Bramble (joy vs logic) or Miso (joy vs deadpan).

## 6. Professor Bramble — thinking/deadpan (brown mole)
- Look: small brown mole, round glasses, mustard sweater, pink nose, tiny claws.
- Personality: desk-think, chin tap, ? pop → lightbulb, pacing-idea, proud hold-up,
  weary half-lid judgement. Prop inserts (book, invention, menu) replace his face
  for judgement beats.
- Scale: smallest cast member; ECU glasses-fill is his punctuation shot.

## Pairing rules
- Every Short: one expressive lead + one flat reactor (Miso/Piko/Bramble).
- Contrast heights/silhouettes in lineups; chorus = contrasting expressions, same pose family.
- Cheek nuzzle > hug; back-view walk pair; edge-crop peek watcher for third character.
- Never two characters doing the same move in the same beat (except chorus lineups).

## Generating new poses (keep quality)
Prompt pattern: "flat pastel 2D cartoon character pose sprite sheet, thick dark outlines,
[character description verbatim from above], 12 poses in 4x3 grid on solid pure green
background, poses: idle, delight clasp arc eyes, sleepy, annoyed crossed arms, surprised,
thinking, wave, kick dance, yawn, shy blush, proud hold-up, acceptance smile, consistent
character design, no text, no other characters". Character must contain NO green
(scarf/eyes check) or keying eats it. Key with `scripts/key_sheet.py`, QA halos on
dark + light plates before use.
