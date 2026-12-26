# Running without a persistent checkout (Composio MCP)

**Fresh state:** use the Composio MCP GitHub tools. On every reply that depends on or changes run state, including approvals and "check again", re-fetch `runs/<run>/state.json`; at the start of a step, also fetch the context packet. Reuse cached static files unless their SHA changed.

**v4 state and approvals:** Use the controller in a code sandbox (including the Composio execution environment) for all mutations. Never handcraft the evidence-bound approval, checkpoint or artifact fields; use the exact fresh `--expect-revision N` on owner-authorized steps. If code execution is unavailable, stop and ask for a supported execution environment. The manual procedure below applies only to legacy v2/v3 runs.

## Step packets

The [live runner](production-tools.md#live-work) automates packet assembly when configured. It supports Composio batch reads. Continue using the SHA-checked connector procedure below for Composio writes.

1. In a clean sandbox for one snapshot, start with `workflow.json`, `scripts/workflow.py` and the fresh run state. Keep repository paths. Pin reads to one commit and reuse identical blobs. Use the connector to sync files into the sandbox without echoing raw JSON, base64, script bodies or revision logs into chat.
2. Run `python3 scripts/workflow.py context --run R --step S --files-only`. This JSON plan resolves formats and assignments from state. It does not authorize work or check readiness.
3. Fetch the listed files at that snapshot. Read your policy and card, then use the packet for role text and report inputs. Keep full reports on disk. The packet includes full inputs where required and handoffs elsewhere, falling back to the report if needed. Open only the relevant skill sections. Include the optional lessons file when present.
4. Keep `live`, `verify_only` and all files in any listed `evidence_trees` available to the controller. If `presets` is listed, fetch that catalog and the pinned style, motion and any independent caption donor from state. For learning, fetch both incoming receipt IDs after verified publication. Only older skipped runs use unpinned defaults. For production execution also load the tools, media, templates and assets required by your role. For original animation follow your row in `codevideo/README.md`, preserving the runtime layout and restoring the font when required.
5. Run `python3 scripts/workflow.py context --run R --step S` for the actual packet. If the complete policy is already in this conversation, append `--known-policy <previous-full-blob-SHA>`. A mismatch prints the full current policy. Never substitute the newly fetched hash for one you have read. Resolve missing evidence and blockers before claiming.
6. This plan covers one packet. For approvals, mutations, recovery and next-step checks, sync all files required by that operation, including the full current run in the sandbox when needed for complete evidence or handoff checks. Keep the registry current. Never treat a partial snapshot as proof of missing evidence. Re-fetch live state before writes, re-plan on changes and verify the committed diff. Never push the sandbox wholesale.

## Run operations

**Starting a run:** only the step 01 agent (Gemini; Muse for clips). Set `"started_by"` to that agent in `state.json`. Every claimed or done step records its `"agent"`; CI fails on a wrong one.

**Run-specific cover:** Only the owner may authorize assigning pending 06-art to Muse or pending 12-upload to ChatGPT, using the controller reassign command. Motion defaults to Muse; an owner may temporarily reassign it to Claude if needed, then restore Muse. The persisted agent_overrides in state.json take precedence over default workflow.json for those steps, including claim, completion and artifact ownership. Never change another run or approval gate.

**Render gate (Short/Video):** after motion and before claiming 09-render-qa, ask the owner to select Internal Hardware (Muse sandbox) or Google Colab. Run `workflow.py approve --run R --gate render --backend internal|colab --owner-authorized --quote "<exact words>" --expect-revision N`. Persist the updated state with its fetched SHA and verify the diff (only the intended `approvals.render`, `render_backend`, appended evidence-bound approval_log entry, revision and the v4 bounded `revision_log` may change). v4 requires controller-generated evidence and revision, not a manual edit. Only legacy v2/v3 without executable code may record those fields after explicit owner choice. General consent does not count. Only after the choice is verified, present the render status card configured for the recorded backend before claim/render. Clips bypass this gate and show the internal card. Do not infer a choice for an already-completed legacy render.

**Claim safely:** v4 executes the controller to produce the exact state change. For all versions fetch `runs/<run>/state.json` fresh, verify only your assigned step entry and revision plus the v4 controller-generated `revision_log` changed, and write it with the single-file "create or update file" call, passing the fetched blob `sha`. Never claim with a multi-file commit tool that auto-rebases.

**Then verify (required, also covers write tools that retry on conflict):** open the diff of your commit. It must change only your assigned step entry, the v4 controller-generated bounded `revision_log`, and `revision` (exactly one higher); legacy v2/v3 changes only the step and revision. Then you hold the claim. If it changed or removed anything else, restore those entries from the parent commit (same method), verify again, and tell the owner. A tool that retries is not a reason to block; on conflicts re-fetch, revalidate assignment and exact revision before retrying, not blindly overwrite.

**Legacy v2/v3 without code execution:** read `workflow.json`, `state.json` and your inputs. Claim only if every dependency is `done`, the gate is approved, needed artifacts are `verified` and your step is `pending`. Set `{"state":"claimed","agent":"...","claimed_at":"<ISO UTC+00:00>"}`, increment `revision`, write with sha and verify as above. To finish: commit your report, then set `done` the same way. Never set `verified` by hand. `STATUS.md` may lag; `state.json` wins. CI validates.

**Legacy v2/v3 approvals without code execution:** only after the owner says yes, set `approvals.<gate>` to `approved`, append `{"gate","quote","at"}` to `approval_log` with their exact words, and increment `revision`.

**Legacy v2/v3 cleanup without code execution:** after final approval and step 12 (upload) is done, delete `runs/<run>/` in one commit.

**Commit references:** `git log -- runs/<run>/` (a commit never stores its own SHA).

**v4 reference learning.** For new runs ask for direction at intake. Muse learns a selected reference before 01. On older runs follow the live graph. Verify both presets on main, refresh the files and include the [receipt](../codevideo/presets/README.md#production-handoff) under `## Handoff`. For other choices load the catalog and selected records at init. Waiving a supplied reference requires the current revision and exact owner quote. Never mark skipped manually.

**Artifacts:** `workflow.py artifact add --run R --id X --agent A --type narration --file voice.wav --location <url>`, then whoever holds the file runs `artifact verify --run R --id X --agent A --path voice.wav`. Gating types: `narration`, `timestamps` (Whisper JSON), `thumbnail`, `final_video`.

## Managed Drive folder convention

Use the exact connected Drive account's `subhajit-workflow/<run-id>/` folder for all new media and other workflow-generated files. Resolve the private root and run subfolder by IDs; create the run subfolder inside the root if absent. Do not use loose My Drive uploads. Only individual media artifacts may be shared as required by the workflow. The single managed root `auth.subhajitkey` belongs to that Drive account's sign-in; it is not a workflow artifact and must remain private. Previously downloaded legacy `key.subhajitkey` copies may still authenticate, but are not another managed Drive key. When a run is deleted, the coordinator trashes only its verified managed subfolder (recoverable); never touch the private root/key or unrelated legacy folders.

## Codevideo reference learning
Any agent handles standalone studies without a run claim. For every study follow [the connector procedure](../codevideo/presets/README.md#github-through-composio) through publication and verification. Fetch `codevideo/`, `skills/short/` and `assets/Pidailey-logo.png.b64` at one main SHA. The controller needs the refreshed catalog and matching records in their original paths, plus the run’s art plan once created. Commit catalog updates separately from run writes. Normal production ownership and approvals still apply.
