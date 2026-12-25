# B2 · Colorful Hand-Drawn / 彩色手绘风

Pass `assets/b2/approved-style-board.jpg` as the image reference for every generated asset. Matte warm paper `#EFE9DC`/`#F4EFE4`, fine irregular ink `#2B2622`, flat muted sage/terracotta/slate. Generate person-free plates; animate the stickman (`drawB2Stickman`), camera, headings, arrows and captions in code with `scripts/b-code-motion-kit.mjs`. Never bake the character into a plate.

References: `assets/b2/public-showcases/` and `assets/b2/portrait-approved-2026-11-13.mp4`. Match their quality, not their plot or compositions.

## Resolved defaults

- Warm paper, irregular fine ink contours, muted but varied colored props and recognizable hand-drawn environments. Keep spatial depth simple and graphic, with useful negative space. Avoid a sterile dashboard, glossy 3D or a black-and-white grid.
- Ordinary round-headed stickmen, sparse dot eyes and a short line mouth. Let pose, gaze, expression and story context provide identity; do not impose one costume, mascot or exaggerated anatomical recipe. Other simplified illustrated figures and person-free prop/diagram shots are welcome where the meaning needs them. Maintain the approved cast within a film, not across every unrelated story.
- Handwritten scene headings; readable sans-serif captions (`700 39px Poppins` in `#38382f`, matching [the approved B2 showcase](../assets/b2/public-showcases/b2-colorful-phone-weather.mp4)) on a compact ivory paper label (`drawB2CaptionPill` in `scripts/b-code-motion-kit.mjs`). Preserve **72 for portrait** (see Portrait). Use short semantic phrases aligned to the actual recording’s word timestamps, not mechanical slicing. No karaoke, flashing all-caps or keyword coloring unless requested. Keep headings and labels out of the caption safe area.
- Voice: follow `SKILL.md`. Preserve accepted audio at native rate.
- Original restrained action SFX below the narration and suitable restrained background music by default. Preserve the warm story mood and intelligible voice; explicit user omissions and motivated silence are fine. No creator watermark by default. Do not embed a personal handle into the workflow.

## Scene and motion decisions

Plan from the complete voice recording and actual pauses. Favor specific everyday action, amusing visual contradictions, explanatory object diagrams and a concrete payoff.  This style suits habits, attention, everyday psychology and relatable explainers; these are examples, not required subject matter. Avoid unsupported psychology labels or medical claims.

Keep the drawing language consistent, not the set. For a new unrelated story, choose its setting, spatial layout, character staging and camera viewpoints from the script rather than defaulting to the approved room/door/clock and a front-facing standing figure. When recent films are available, compare their opening and dominant compositions before authoring: a new topic or different props in the same room is not sufficient visual variety. Story-relevant workplaces, transit, shops, outdoors, object closeups and illustrative diagrams are options, not a location quota. A naturally indoor story may remain indoors, but design its own space and vary meaningful viewpoints. Do not add arbitrary location changes or excessive character motion to disguise a repeated set.

Before drawing a new story, record a short scene map in its shot ledger: narrative purpose, location/layout, viewpoint, character staging (or person-free subject), and the recent composition it deliberately differs from. Compare both the opening and the dominant body/ending composition. If the new story still reads as the same room and standing presenter with substituted props, redesign that staging before rendering. A new heading, recolor, mirrored background or tighter crop of the same presenter is not a new environment. Reusing a setting within one story for a motivated search, return or payoff is valid; preserve its spatial and prop continuity. Include this comparison in sample QA, not just the written plan.

Characters need not walk, wave or articulate constantly. Use stable readable poses with intentional gaze and small reactions; excessive limb movement is not polish. Voice leads at continuous `1×` speed (verified word timings): bind every diagram node, slip, arrow, checkmark, or note reveal directly to `relWordAt(words, shotStart, ...)` so elements land on the exact spoken word rather than front-loaded `0.2s/0.5s` machine-gun bursts, while favoring progressive in-scene updates (like writing onto a standing notepad phrase-by-phrase) with **at most `1` primary subject + `1` clean prop/card (`>= 55%` `#F4EFE4` breathing room, ZERO unspoken wall callout boxes, ZERO duplicate mugs/progress bars over tabletop plates)**. Keep the main picture progressing at least every 2.5 seconds without introducing irrelevant fidgeting or merely changing subtitles.

Maintain physical contact and object ownership through every cut. A hand holding a phone/key must actually touch it; do not animate an item through fingers or a tabletop. Avoid isolated thin-line arms as a shortcut for closeups. Choose a person-free object shot or a contextual composition when anatomy adds no information. A changed viewpoint is valid; an object mysteriously teleporting is not.

Author new story-specific layered PNGs from editable drawing code or an available image tool when appropriate. Do not paste the same presenter/phone composition under unrelated speech. Retain source artwork, semantic-event ledger and layer coordinates so local fixes do not force whole-film regeneration. A flat bitmap is not an automatically articulated character.

## Portrait (9:16)

- Design plane 1280 wide, height `1280 × outputHeight / outputWidth`; compose natively, don't shrink a landscape scene.
- Safe area: left .06, right .12, top .08, bottom .18. Keep faces, props and contact inside it, above the caption band.
- Watch the encoded video at 1× on a phone-size viewport; check captions, actions and platform overlap.
