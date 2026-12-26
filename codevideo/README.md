# Codevideo · Pidailey Ink v1

Use this kit for new original Shorts and Videos in the shared cartoon style. Carry forward the ink, face proportions, acting and camera language. Invent the cast, world, props, sound design and sequence for the current idea. A silent greenhouse and a diver finding a luminous shell are **practice scenes**. Neither belongs in a new run.

Start with the live packet, your card and [agent policy](../AGENTS.md). Read your row below and the files it needs. The owner’s explicit style choice and already approved art take precedence. Clips keep their separate workflow. This kit neither mutates state nor authorizes work, renders or publication.

## Save or reuse a reference

On an explicit learning request use the [ingestion procedure](presets/README.md). Any agent can handle a standalone study. In a production run, the assigned 05 agent handles the reference. The [catalog](presets/index.json) lists the available IDs. Selection is per plan. Raw Rea analyses remain local.

## Handoffs

Keep one stable ID per beat, e.g. `rupture`. Preserve it through review, art, alignment, motion and QA. Use the existing reports and their final `## Handoff` sections. Do not create extra approval steps. Defaults below follow [workflow.json](../workflow.json). Follow a recorded cover assignment when present.

| Step | Owner by default | Produce for the next agent |
|---|---|---|
| 01 research | Gemini | For each sourced topic name the visible cause, consequence and what would require a hypothetical label. Hand the owner the topic choices. |
| 02 hooks | ChatGPT | For each candidate give the moving object in frame one, what changes, and a question the ending can answer. Pass the owner's selected opening to 03. |
| 03 script | Gemini | Per beat give the ID, exact line, action word, visible change and reaction. Anticipate camera distance. Leave seconds unset until narration exists. |
| 04 critic | ChatGPT | Verify that the first action earns the payoff. Check for repeated poses, unfilmable claims and ambiguous pronouns. Carry corrected beat IDs and exact words next to the final script for storyline approval. |
| 05 reference | Muse | Only if active. Work alongside 02–04 after topic approval. Use [visual research](#visual-research), then hand 06 the observed principles, confidence limits and original asset needs. |
| 06 art | Claude | After approved storyline and completed or skipped 05, author new SVG layers, thumbnail and `art/plan.json`. Record composition, silhouettes, pivots, protected caption area and thumbnail path. Give 07 the speaking beats. |
| 07 voice | Gemini | Follow [voice instructions](../roles/07-voice.md). Preserve approved words. Deliver verified narration and exact transcript, natural pauses and any deviations by ID. Never stretch audio to fit drawings. |
| 08 motion | Muse | Bind approved layers to measured words, check the plan, write the run's `motion/motion.mjs`, and hand off cue times, contact frames, paths and gaps. Leave unseen frames marked NOT CHECKED. |
| 09 render and QA | Muse | Obtain and verify backend choice, show its card, claim, then preview and render per [09](../roles/09-render-qa.md). Return the opening frame, thumbnail, sync evidence, exact export and technical checks. |
| 10 packaging | ChatGPT | Read 09's handoff. Pair title and thumbnail against what the viewer actually sees in frame one, then check the video delivers the promise. Keep music credits. |
| 11 quality | Muse | Use 08’s sync table plus 09 and 10. Watch with sound, inspect contacts and seams, record timestamped defects. Apply the existing block or verdict procedure. |
| 12 upload | Claude | Use the approved artifact and packaging only. Follow [the uploader procedure](../roles/12-upload.md) including the owner's final authorization. |

The branch number 05 does not sequence it after 04. When no link was supplied, respect the controller’s skip and use the shared style directly. Do not ask for a reference to unlock this kit.

## Setup

Reading the [style sheet](styles/README.md), analysis and handoff examples requires no install. For art and motion use the existing [production setup](../docs/setup.md) in the same checkout. Keep Node 22.19+, npm 10+, Python 3.10+ and FFmpeg available. From the repo root the minimal kit checks are

```sh
npm ci --prefix skills/short
python3 codevideo/assets/font.py
node codevideo/check.mjs codevideo/examples/plan.json codevideo/examples/alignment.json
node --test codevideo/tests/*.test.mjs
```

The font restorer uses HTTPS and `dpkg-deb`, verifies both the package and the font and extracts locally without root. Offline, supply the hash-matched Open Sans ExtraBold and its copyright file in `codevideo/assets/.local/`. See [pins](assets/font.py). The renderer loads the existing repo logo. Do the same setup on the chosen backend.

For kit development outside a production run, inspect both formats with a fresh scratch path. This writes editable sample SVGs, synthetic cues, SRT and two frame sheets. It never creates a workflow run.

```sh
node codevideo/examples/proof.mjs /tmp/ink-proof
```

## Visual research

The optional branch uses the [separate Rea Video installation](../references/rea-video.md). Use a permitted local file from the owner-supplied source. No server, key or paid VLM is required. The installed tool can fetch its own model files. Keep working media and raw outputs outside Git.

```sh
# Run once in fresh scratch space. Add --cli /absolute/path/to/rea-video if needed.
python3 codevideo/analysis/rea.py "$LOCAL_VIDEO" --analyze "$SCRATCH/analysis"
# Or summarize an existing local analysis without running Rea again.
python3 codevideo/analysis/rea.py "$SCRATCH/analysis/breakdown.json"
```

On an explicit save request, pass the matching breakdown to [preset learning](presets/README.md) before temporary inputs are removed. The first command disables VLM, transcription, stem separation, OCR, packaging, moments and survey. The adapter reads `rea_video.breakdown.v1` and emits a numerical summary. Inspect the shortest and longest candidates, the opening, important reveals and the ending against the actual recording. Review lettering, audio and synchronization manually. Record unchecked items. The [reference notes](analysis/README.md) show why cut counts and inferred media labels need review.

In the existing 05 report separate **observed at time**, **confidence or gap**, **adaptation for this topic**, and **original layers needed**. Use descriptions, never borrowed imagery, script, distinctive sound or characters. Follow the existing failure and waiver path if the source is unavailable. Remove temporary reference media per the reference policy.

## Building a new episode

**06** starts from the structure of [plan.json](examples/plan.json). Create fresh SVGs in `runs/<run>/art/`. Asset paths are relative to that folder. Use only trusted, self-contained art. Give each layer a normalized pivot, with [0,0] top left and [0.5,1] bottom center. Planes are far, subject, prop, near and fx. List all required layers per beat. Add the composition, action and reaction. Keep filenames simple. Export the thumbnail separately under existing rules. [Worlds](examples/worlds.mjs) shows how to draw new layers with [SVG helpers](assets/layers.mjs).

**08** builds a local [alignment](examples/alignment.json) from actual timestamps. Times are seconds. `lead` is the recording offset in the film, applied once. `duration` includes any gentle ending. Supply first and action words exactly. For repeats set a zero-based `occurrence` in the full take. For each caption phrase use one beat. Multiple beats may share a shot and continuous animation. The first picture begins at zero, the first caption at speech onset.

```sh
node codevideo/check.mjs "$RUN_DIR/art/plan.json"
node codevideo/check.mjs "$RUN_DIR/art/plan.json" "$LOCAL_ALIGNMENT"
```

The first check validates the plan and layer declarations. The second also checks timing, word ambiguity and action placement. The [scene loader](motion/scene.mjs) reads the SVGs at execution and rejects undeclared sprite use. Confirm the actual art, transcript and filenames yourself. Checks are local aids, not approval evidence.

The following imports work from `runs/<run>/motion/motion.mjs`. Define the local painter for the episode. See [the working demonstration](examples/demo.mjs) for gestures, separate layers, wardrobe, wrist attachments and camera movement. Use the run's own art and real timing.

```js
import { scene } from '../../../codevideo/motion/scene.mjs'
import { renderCodeAnimation } from '../../../skills/short/scripts/b-code-motion-kit.mjs'

// During authorized 09 execution, with the actual run inputs
const film = await scene(planPath, alignment, paintEpisode)
await renderCodeAnimation({ ...film.render, audioSpec, outputMp4Path })
```

`paintEpisode(ctx, shot, sprite, beat)` is synchronous. It draws every visible layer in order, including the full background. Call `sprite(layerId,x,y,width,height)` at its declared pivot. Use `shot.t` for continuous motion, `shot.u` for local seconds, `shot.p` for normalized progress, and `shot.cue` for local contact time. Use `film.cues` for the sync table and `film.subtitles` for SRT. The stage already draws one caption and the logo. Supply the selected backend's existing audio and output contract. Do not burn captions twice.

**09 and 11** check the opening at 0, 0.5, 1, 2 and 4 seconds where available. Inspect a frame before, on and after every critical contact. Check joints, gaze, props, caption fit, corners, audio and the last frame. Use the [production checks](../docs/production.md) and [skill](../skills/short/SKILL.md). A pixel difference alone cannot tell whether a character is acting. Keep real outputs in the managed Drive folder and only authorized preview JPEGs in Git.
