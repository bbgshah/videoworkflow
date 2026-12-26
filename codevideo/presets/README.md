# Learning from a video

**Trigger** — The owner asks to analyze an authorized video **and save, learn or store** its motion, style or both for future projects. Any agent may do this standalone library task. It does not start a production run. For a reference tied to a live run, only the assigned 05 agent handles that branch. Read the live packet and preserve its gates. Analysis alone, a new topic or an installed CLI does not authorize a public commit.

## Agent procedure

1. Use a current checkout of `bbgshah/videoworkflow` on `main`. With Composio, fetch the [required files](../../docs/mcp.md) at a single revision, including the [index](index.json) and its records. Record that revision. Use only lawfully accessible local footage. If only a URL is supplied, first obtain the video where permitted. Never bypass restrictions. If unavailable, report the gap. Do not reconstruct missing motion from thumbnails.
2. Use a separate private workspace for each job. Keep all input media, full reports, OCR, model files and recordings outside the repository. Follow the existing temporary file cleanup policy. Never publish links, names, frame crops, words, private metadata or executable code from a reference.
3. Choose `--kind motion`, `--kind style` or `--kind both` from the request. Use the command below. The agent performs the commit and verification in the same task. Report the IDs, commit link or verified existing revision and any detection gaps. Do not call a local write or a prepared bundle a GitHub save.
4. For a run, record chosen IDs and the original art implications in the 05 handoff. In 06 check the supplied style against the approved design. Preserve any previous approvals. In 08 time actions to the real words. Selecting a preset for one project never changes the default for others.

## One command after setup

Use the Python environment that contains [Rea Video](../../references/rea-video.md), NumPy and OpenCV. Use the [shared Node and font setup](../README.md#setup) once per machine. Run from the repo root. A separate executable can be passed with `--cli`.

```sh
python -m codevideo.learn "$LOCAL_VIDEO" --kind both --publish
```

This runs the local Rea CLI in scratch, extracts controls, renders original tests and publishes via authenticated Git. It needs a configured Git identity and push access for the repository. It clones the current remote branch in a temporary directory, stages only the new presets and index, makes one non-forced push and verifies the resulting commit is on main. A concurrent advance triggers one refresh and recomputation. Refresh the working copy before using the new IDs. Do not paste credentials into commands or reports.

When an existing analysis is available, add `--report "$SCRATCH/analysis/breakdown.json"`. The adapter checks Rea's SHA-256 of up to the first 64 MiB against the supplied video. Use the original file throughout the study. The script can read an existing report without a second Rea run. With no output flag it only installs locally. `--dry-run` tests without writing.

## GitHub through Composio

For an agent with connector access instead of authenticated Git, substitute a bundle for the direct push.

```sh
python -m codevideo.learn "$LOCAL_VIDEO" --kind motion --bundle "$SCRATCH/patch.json"
```

The agent must finish the following steps through the GitHub connector. Use the freshly generated bundle only. Read `main` again and compare its commit with the base used for the checkout. Compare the SHA-256 of the current index bytes to `indexBefore`. If stale, refresh the checkout and rerun with a new bundle path. Avoid repeating analysis by supplying the matching report.

- With empty `files`, verify the IDs and records on main. No commit is needed.
- Accept only `codevideo/presets/index.json` and new `codevideo/{styles,motion}/learned/<id>.json` records. Confirm existing IDs are preserved. Never push the bundle itself.
- Use the GitHub Git data API to create a tree with the current base tree and the exact UTF-8 strings in `files`. Create one commit with that parent and advance `refs/heads/main` without force. On conflict, re-read and regenerate against fresh data. On unclear write status inspect the remote first.
- Verify the index and each ID on the remote. If access or verification fails, state the specific blocker. Do not edit run state as a substitute.

## What is learned

| Record | Measurements | How the shared renderer uses them |
|---|---|---|
| Motion | Median shot duration, transition counts, local motion ratio, pan direction and displacement, zoom, roll and a nine-point progress curve | The camera helper resamples movement on the new beat. Use transition counts and pace for planning. Never auto-insert flashes or stretch narration. |
| Style | Up to six representative colors and an optional estimate of caption baseline and glyph height | The stage adds a subtle gradient before branding, keeps captions in the safe lower band and limits size changes. Use the palette to draw new clothes and props. The font stays Open Sans ExtraBold. |

The extractor samples up to 720 scaled frames at up to 12 fps. Within each detected shot it bins pixel changes by phase and integrates the median energy. This is an easing approximation. It includes subject and camera motion. It cannot recover exact keyframes, actor rigs, typefaces or original artwork. Text detection looks for repeated rows of bright shapes, so scenery can fool it. Missing caption evidence is stored as null. Sparse, nearly static or mostly repeated samples can fail motion checks. Report limits and use a better excerpt where available.

Each ID identifies the exact normalized JSON controls. Identical controls reuse an ID and better sample coverage can raise the index count. Different controls get a separate ID so production references cannot silently drift. Inspect the [catalog](index.json) by camera and pace tags or palette. One push can add either or both types. The checks render seven instants in each of two original scenes, test determinism, motion, edge coverage and visible effect. They are library tests, separate from run QA and owner approvals.

## Reuse

For an explicitly selected look, add this optional field to the existing `art/plan.json`. Use either ID alone or combine them. These two records come from the owner's original motion benchmark. No story is embedded.

```json
{
  "presets": {
    "motion": "motion-0708975ed38fb9b0",
    "style": "style-8eac53b09642abad"
  }
}
```

Keep the plan's base `style` set to `pidailey-ink-v1`. The [checker](../check.mjs) verifies the IDs and file hashes. [scene](../motion/scene.mjs) applies the selected controls. Use `camera(shot, ...)` for each tracked layer. A custom painter can access `shot.presets.style?.palette` and `shot.presets.motion?.curve`. Omit `presets` for the original appearance. Reuse the timing of an effect only when it fits the new action.
