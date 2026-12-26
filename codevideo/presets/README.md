# Learning from a video

“Analyze this video” starts the entire process. Every reference study goes through Rea Video, extraction, test renders, duplicate checks and verified storage in [the shared catalog](index.json) on GitHub. The owner does not need to say “save”. Installation alone starts nothing.

## Agent procedure

1. Any of the four agents handles a standalone study without starting a production run. If this is a production reference, the assigned 05 agent works before 01 on new productions. Preserve the existing run gates.
2. Use an up-to-date `pidailey/videoworkflow` checkout from main and an authorized local video. Obtain supplied links only where permitted. If access fails, report the blocker. Never reconstruct motion from thumbnails. Keep footage, audio, raw reports, OCR, names and source metadata in private scratch outside the checkout. Clean up temporary files under the reference policy.
3. Run the command below. It tests motion and style together by default. A narrower standalone request can use `--kind motion` or `--kind style` through the same process. Production 05 always requires both. Review the real frames and summarize limitations using the [visual research guide](../README.md#visual-research).
4. Return the IDs and verified GitHub revision. If a tool, render, catalog or publication check fails, report exactly what is missing. Do not label a pending bundle or unverified write as saved. In production follow the existing blocker or owner waiver procedure.

## One command after setup

Use the Python environment containing [Rea Video](../../references/rea-video.md), NumPy and OpenCV. Complete [Node, font and FFmpeg setup](../README.md#setup) on the same machine.

```sh
python -m codevideo.learn "$LOCAL_VIDEO"
```

With authenticated Git and a configured identity, this command publishes directly to main. It runs Rea in private scratch, checks both original scenes and uses a clean temporary checkout. Only anonymous controls and index changes are staged. A single non-forced push is followed by remote verification. On a concurrent change it refreshes once. Identical controls with no new evidence reuse the current revision. Refresh your local catalog and records from GitHub before continuing. Do not include credentials in commands or reports.

To reuse a matching Rea breakdown add `--report "$SCRATCH/analysis/breakdown.json"`. The adapter checks Rea's SHA-256 of up to the first 64 MiB of the video. The new command returns a numerical summary alongside the IDs.

## GitHub through Composio

For agents that write via the connector, the same command prepares the publication in private scratch. Fetch the [required files](../../docs/mcp.md) at a single current main revision and record that SHA.

```sh
python -m codevideo.learn "$LOCAL_VIDEO" --bundle "$SCRATCH/patch.json"
```

The agent must finish publication and verification in the same task. The result remains pending until then. Confirm that main still matches the fetched revision and the current index bytes match `indexBefore` by SHA-256. If stale, refresh and regenerate with a fresh bundle path.

- For empty `files`, check the requested records against main. Reuse the existing revision without a commit.
- Otherwise allow only `codevideo/presets/index.json` and new `codevideo/{styles,motion}/learned/<id>.json` entries. Preserve existing IDs and the default pair. Never upload the bundle.
- Create a Git tree from the current main tree and the exact UTF-8 strings in `files`, create a commit with that parent and update `refs/heads/main` without force. On conflict refresh and regenerate. Inspect the remote before retrying uncertain writes.
- Re-fetch the index and records from main, verify paths and content hashes against `presets` and refresh the local checkout. Report the verified revision. Do not edit run state to stand in for a failed save.

## Production handoff

Under the final `## Handoff` section of the 05 report include the exact `handoff` line from the successful command. Connector agents use this same format after reading the verified files on main. Substitute the full 40-character commit SHA and both complete IDs.

```text
- Codevideo <commit> <motion-id> <style-id>
```

The publishing agent verifies the remote. The offline controller checks receipt format, the fetched catalog and the record hashes. It rejects incomplete handoffs. Document observed principles, uncertainties and original assets separately. A waiver before research falls back to pinned defaults. Record the reason and exact owner words.

## What is learned

| Record | Measurements | How the shared renderer uses them |
|---|---|---|
| Motion | Median shot duration, transition counts, local motion ratio, pan direction and displacement, zoom, roll and a nine-point progress curve | The camera helper resamples movement on the new beat. Use transition counts and pace for planning. Never auto-insert flashes or stretch narration. |
| Style | Up to six representative colors and an optional estimate of caption baseline and glyph height | The stage adds a subtle gradient before branding, keeps captions in the safe lower band and limits size changes. Use the palette to draw new clothes and props. The font stays Open Sans ExtraBold. |

The extractor samples up to 720 scaled frames at up to 12 fps. Within each detected shot it bins pixel changes by phase and integrates the median energy. This is an easing approximation. It includes subject and camera motion. It cannot recover exact keyframes, actor rigs, typefaces or original artwork. Text detection looks for repeated rows of bright shapes, so scenery can fool it. Missing caption evidence is stored as null. Sparse, nearly static or mostly repeated samples can fail motion checks. Report limits and use a better excerpt where available.

Each ID identifies the exact normalized JSON controls. Identical controls reuse an ID and better sample coverage can raise the index count. Different controls get a separate ID so production references cannot silently drift. Inspect the [catalog](index.json) by camera and pace tags or palette. One push can add either or both types. The checks render seven instants in each of two original scenes, test determinism, motion, edge coverage and visible effect. They are library tests, separate from run QA and owner approvals.

## Reuse

Step 06 pins both IDs from the live task packet in `art/plan.json`. Steps 08 and 09 require the same IDs and format. With a reference, use the verified pair for that run. Otherwise use the pinned selection. Legacy skipped runs use the catalog defaults below. These derive from the owner’s original motion study. New additions never overwrite the defaults or change another project’s style.

```json
{
  "presets": {
    "motion": "motion-0708975ed38fb9b0",
    "style": "style-8eac53b09642abad"
  }
}
```

Keep the plan's base `style` set to `pidailey-ink-v1`. The [checker](../check.mjs) verifies the IDs and file hashes. [scene](../motion/scene.mjs) applies the selected controls. Use `camera(shot, ...)` for each tracked layer. A custom painter can access `shot.presets.style?.palette` and `shot.presets.motion?.curve`. The loader fills missing controls from the defaults for standalone use. Production plans must name both IDs. Reuse the timing of an effect only when it fits the new action.

## Style library

Gemini asks once before research. For a public link use `--reference URL`. Muse needs an authorized local copy for the procedure above. For other choices use `--direction saved --selection selection.json`, `--direction original` or `--direction default`. Original starts with a distinct palette and brand captions. Supply an optional selection to customize it. Preserve the graph on earlier runs.

- **Add** by studying an authorized source with the command above. This extracts reusable parameters without fine-tuning model weights. New studies also estimate median brightness, contrast, saturation, edge density and edge center. Inspect real frames for subject identity, composition and type. Never infer those from edge measurements alone.
- **Mix** under Video review in the owner console or Styles in the private desk. Pick visual and motion records separately, choose brand captions or another style’s estimated geometry, then check the original animated preview. The preview approximates camera and type. Production applies brand safety limits. For newer catalog entries load the JSON output of `python3 -m codevideo.library list` from an updated checkout.
- **Keep** a named version and save privately. Edit its name or controls and add a new version to keep both. A favorite preselects a private recipe when that library loads. Owner confirmation still determines each run. Hosted drafts and the private journal are separate. Export the selection to move only the render controls. The controller verifies every ID and strips private metadata.
- **Retire** a private version by clearing its default, archiving it and saving. Restore it anytime before confirmed removal. This removes it from the active collection. Earlier private journal revisions and run evidence remain intact.
- **Shared records** use `python3 -m codevideo.library archive ID --confirm ID` in a fresh checkout. Substitute `restore` to reverse it. Existing runs retain their pins. For permanent removal from the current tree, first publish the archive, check private recipes, then explicitly authorize `delete` in a clean complete checkout at live main. Defaults and retained run or example references are protected. Review the local diff and publish the catalog and record change together against the same head. Historical commits remain.
- **Measure** with `python3 -m pidailey record --kind publication --run RUN --input FILE` after an actual upload. Supply the private video identifier in `video` and timezone-aware `published`. Match them to the uploaded video. The runner reads the completed run’s controls. Use `learn` with authorized analytics and `report` for distinct upload counts and measured percentages per combination, metric and window. Small samples are descriptive. A result never changes defaults automatically.

Keep `- Decision: choice | Reason: rationale` and `- Gap: unresolved issue` inside Handoff. State carries bounded summaries from completed steps. New packets use the current revision, latest decisions and outstanding gaps alongside the required source inputs. The plan pins independent controls. Review measures up to 96 downscaled frames across the export for palette distance, brightness, contrast and changes. Large-change spacing is a rough diagnostic only when sampling is dense enough. Step 11 still requires watching and listening.
