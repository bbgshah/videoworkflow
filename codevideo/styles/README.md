# Pidailey Ink v1 · art and motion

[ink.json](ink.json) is the shared palette and geometry. The invariant is an expressive, round ivory face with dark ink contours, a compact articulated body and clear staging against a detailed world. Start each topic with its own premise and silhouette.

| Keep consistent | Redesign for each topic |
|---|---|
| Shape proportions, ink weight, eyebrow and pupil language | Hair, hats, uniforms, body accents and cast count |
| A readable focal action and a visible consequence | Location, local materials, time of day, props, effects and camera path |
| Gaze leads reach, contact lands on speech, reaction follows | What moves, why it moves, its speed, mass and follow-through |
| Lower single-line captions and small top-right brand mark | Natural phrasing, accents, cue times, music and sound |

## Draw at half size, render at full size

Design in 540 × 960 for vertical or 960 × 540 for landscape. Render at 2× and 30 fps. Recompose for the format. Keep important detail clear of the outer edges, the logo and the caption baseline at 76.7% height. Use high contrast near the face, reduced contrast at depth and one warm or cool light motivated by the setting. Use clean gradients, rim accents and grounded shadows. Put foreground detail near the edges. Reserve the brightest highlights for the object of attention.

Use 5-unit silhouettes, 4-unit expressions and 2-unit small details. Core colors are ink #221627, ivory #FFF9EA and gold #FFCF4F. Vary the wardrobe and environment hues to keep silhouettes separate. The caption renderer uses Open Sans ExtraBold, a dark outline and a restrained entrance. Split long phrases on real words. Keep the text clear of eyes, hands and key props.

## Act the line

[actor](../assets/actor.mjs) takes a canvas context, seconds, cast and pose. Give the cast a coat, shade and a distinct numeric time offset in seconds. Supply custom hair and costume callbacks. The hair origin is head center. Keep it above the brows. The torso spans approximately y 52–174. Use pose x and floor to plant the character. The head rests 225 units above the floor before scale. The wrist callback receives a local origin at the grip.

- Start with an intention. Choose neutral, flat, smug, joy, shock, worry, panic, angry or talk. Animate pupils with lookX and lookY from −1 to 1. Move the head a fraction later using tilt in degrees and nod in units. Blink on a turn, keep eyes readable through a reveal.
- Use [gesture](../motion/curves.mjs) with local time and contact. It anticipates with gaze, reaches in 0.32 s, holds for 0.18 s and releases over 0.44 s by default. Change these values for the object. Share one cue between finger pressure, object state and the sound cue. A jump needs takeoff, apex, compression and recovery. Use gravity for free objects.
- Set side to +1 or −1 for the holding arm. Change gaze independently. Supply hand [x,y] or lift and wrist angle. The other arm uses arm from 0 to 1. The elbow bends to meet the grip. Keep the handle under the fingers and check both extremes for face collisions.
- For walking, give the actor signed distance traveled divided by scale, plus walk amplitude from 0 to 1. One cycle covers 76 units. A planted foot moves against the hip for half a cycle. Use depth near 1 for steps toward camera. Do not keep cycling when stopped.
- Use mouth with normalized mono PCM, actual sample rate and recording-relative time for jaw opening during a speaking shot. This is amplitude-driven and has no phoneme recognition. Keep a listener's mouth closed during narration unless reacting.
- Start on a visible change. For a reveal try a medium action, detail insert, then reaction. Follow a continuous gesture through a cut. Use a motivated push, pan or brief impact accent. Typical camera scale goes from 1.03 to 1.094 before edge protection. Try far 0.42, actor 1 and foreground 1.4 for parallax. Do not let camera drift, dust or caption movement substitute for acting.

The [measured benchmark](../analysis/README.md) is a comparison tool. A long explanation can breathe. A physical impact may take only a few frames. Let the voice and event determine timing.
