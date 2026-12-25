# B2 · Colorful Hand-Drawn / 彩色手绘风

Pass `assets/b2/approved-style-board.jpg` as the image reference for every generated asset. Matte warm paper `#EFE9DC`/`#F4EFE4`, fine irregular ink `#2B2622`, flat muted sage/terracotta/slate. Generate person-free plates; animate the stickman (`drawB2Stickman`), camera, headings, arrows and captions in code with `scripts/b-code-motion-kit.mjs`. Never bake the character into a plate.

References: `assets/b2/public-showcases/` and `assets/b2/portrait-approved-2026-11-13.mp4`. Match their quality, not their plot or compositions.

## Resolved defaults

- Warm paper, irregular fine ink contours, muted but varied colored props and recognizable hand-drawn environments. Keep spatial depth simple and graphic, with useful negative space. Avoid a sterile dashboard, glossy 3D or a black-and-white grid.
- Ordinary round-headed stickmen, sparse dot eyes and a short line mouth. Let pose, gaze, expression and story context provide identity; do not impose one costume, mascot or exaggerated anatomical recipe. Other simplified illustrated figures and person-free prop/diagram shots are welcome where the meaning needs them. Maintain the approved cast within a film, not across every unrelated story.
- Handwritten scene headings, kept out of the caption area.
- Captions, watermark and voice: follow `SKILL.md` (single caption, no label or box). No karaoke, flashing all-caps or keyword coloring unless requested.
- Restrained action SFX and background music below the narration by default; explicit user omissions and motivated silence are fine. No personal handles.

## Scene and motion decisions

Plan from the complete voice recording and actual pauses. Favor specific everyday action, amusing visual contradictions, explanatory object diagrams and a concrete payoff.  This style suits habits, attention, everyday psychology and relatable explainers; these are examples, not required subject matter. Avoid unsupported psychology labels or medical claims.

Keep the drawing language consistent, not the set. For each new story choose setting, layout, staging and viewpoints from the script; don't default to the approved room/door/clock with a front-facing figure. Before drawing, record a scene map in the shot ledger (purpose, location, viewpoint, staging or person-free subject, and the recent composition it differs from), and compare opening and dominant compositions with recent films, on paper and in sample QA. New props, heading, color, mirroring or crop is not a new environment. Indoors is fine if the space is its own; reuse within one story is fine with spatial and prop continuity. No location quota, arbitrary location changes or extra motion to disguise a repeat.

Characters need not walk, wave or articulate constantly. Use stable readable poses with intentional gaze and small reactions; excessive limb movement is not polish. Voice leads at continuous `1×` speed (verified word timings): bind every diagram node, slip, arrow, checkmark, or note reveal directly to `relWordAt(words, shotStart, ...)` so elements land on the exact spoken word rather than front-loaded `0.2s/0.5s` machine-gun bursts, while favoring progressive in-scene updates (like writing onto a standing notepad phrase-by-phrase) with **at most `1` primary subject + `1` clean prop/card (`>= 55%` `#F4EFE4` breathing room, ZERO unspoken wall callout boxes, ZERO duplicate mugs/progress bars over tabletop plates)**. Keep the main picture progressing at least every 2.5 seconds without introducing irrelevant fidgeting or merely changing subtitles.

Maintain physical contact and object ownership through every cut. A hand holding a phone/key must actually touch it; do not animate an item through fingers or a tabletop. Avoid isolated thin-line arms as a shortcut for closeups. Choose a person-free object shot or a contextual composition when anatomy adds no information. A changed viewpoint is valid; an object mysteriously teleporting is not.

Author new story-specific layered PNGs from editable drawing code or an available image tool when appropriate. Do not paste the same presenter/phone composition under unrelated speech. Retain source artwork, semantic-event ledger and layer coordinates so local fixes do not force whole-film regeneration. A flat bitmap is not an automatically articulated character.

## Portrait (9:16)

- Design plane 1280 wide, height `1280 × outputHeight / outputWidth`; compose natively, don't shrink a landscape scene.
- Safe area: left .06, right .12, top .08, bottom .18. Keep faces, props and contact inside it, above the caption band.
- Watch the encoded video at 1× on a phone-size viewport; check captions, actions and platform overlap.
