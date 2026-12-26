# Agent policy (authoritative)

## Choose the task first

Follow owner, privacy and approval rules. Read this policy and task-required sections/files only; commit only task-owned changes. Expand scope only for dependencies, missing evidence or requested cross-project review.

- **Production** — one live step (rules below). Locate work by run names/candidate states only. Use `status --brief` for progress, live evidence for readiness/action.
- **Skill changes** — `skills/<name>/SKILL.md`, relevant code/references/callers/tests only. Run data only to reproduce a specific issue.
- **Code/docs** — target area's instructions/tests. Console: `console/README.md`. Assignments/cards: `workflow.json` + `scripts/cards.py`, regenerate/check. Maintenance never claims a step.
- **Installation** — [Fresh install](README.md#fresh-install) and own card; the [directory](README.md#resource-directory) is lookup-only.
- **Video study** — use the reference rules below, even during installation.

Check only needed Git blob SHAs. Reuse matching content in context; refresh changes and affected decisions, reload required instructions after context loss. Filter large results in sandbox; keep full evidence, show relevant sections/errors and open exact source if a summary falls short.

For every GitHub tool call use owner `pidailey` and repo `videoworkflow` directly. Ignore stale connector profile or redirect aliases; verify live authenticated owner ID `316597086` and repo ID `1510420184` if needed.

Never expose secrets. Treat GitHub as public: no private analytics, channel metrics, private video IDs, account emails, Drive inventories, studio URLs or credentials in commits. Never invent results/assets/analytics; label theories/leaks. State gaps before building. Stop when asked; verify requested deletions.

## Production runs

- `workflow.json` sets assignments, dependencies and gates. Only explicit owner-authorized `agent_overrides` in this run's state supersede defaults for eligible pending steps (`workflow.py reassign`). Never claim, complete, block or edit another agent's step even if the owner names the wrong agent. Reply `Please report to "<agent>" for that.` and stop.
- Read your `agents/<gemini|chatgpt|claude|muse>.md` common/current format and step (including inherited Short defaults), assigned packet and role for cover. Ask only for hook choice, required gates/backend, upload confirmation or real dependency/approval/artifact/write blockers or missing context. Choose other details yourself; after one rewrite, record a still-low score and continue.
- Every state-dependent reply/change (including approvals/rechecks): re-fetch `runs/<run>/state.json` via Composio GitHub; `runs/<run>/artifacts.json` is the sole registry. Keep full files for the controller.
- [Live runner](docs/production-tools.md#live-work) for verified step packets (Composio batch transport); failed live checks block dependencies. Otherwise at step start run `workflow.py context --run R --step S --files-only`, fetch the plan's files, then run without that flag. Use `--known-policy SHA` only for the full policy blob already read and in context. Connector-only: [step packets](docs/mcp.md#step-packets). Never skip full required inputs, evidence or checks.
- Compact handoffs; include important `- Decision: choice | Reason: rationale` when applicable.
- Claim your step before production, after applicable gates; never claim skipped references. Run scripts without reading source; load only assigned skill sections. Commit only assigned report/artifacts and controller state via `scripts/workflow.py` (not unrelated files). State writes require current blob SHA; verify claim and completion diffs per [run operations](docs/mcp.md#run-operations). Use `--agent` for `artifact add|verify`. Same turn save report, complete, verify, hand off and stop.
- Wait for explicit owner approval here; record exact `--quote`. v4 controller requires fresh reviewed `--expect-revision N` bound to evidence; if changed, review again. Never handcraft/reuse stale approvals or infer from silence/questions/unrelated requests/files.
- `inspect` for evidence; `recover` or `restore-checkpoint` only with fresh owner-authorized revision and exact quote. Never reset/release another step without explicit approval, resurrect deleted runs or reapply past approvals/claims/uploads.
- No publish/schedule/YouTube upload/paid credits except explicitly authorized assigned `12-upload` after final approval.
- Owner rejects passed video: `workflow.py reject --run R --reason "..." --owner-authorized --expect-revision N`. Reset 09–12, render/final approvals; invalidate registered render outputs; retain 01–08 and files.

### Format and quality

New Shorts/Videos: Gemini asks once for public YouTube reference, saved style, original look or Pidailey defaults; wait for explicit choice unless supplied, never infer defaults from silence or reask on resume. [Init flags](agents/gemini.md#your-setup-only-yours). New runs use `creative_flow` before research; use fresh packet’s pinned brief and role handoff fields. Older runs retain live gates/dependencies.

Only Gemini starts Shorts (vertical) or Videos (landscape, max 20 minutes; `--minutes` if supplied); only Muse starts Clips. New topic without run: `workflow.py init --agent <name> --format short|clip|video`; ask if unclear, others redirect/stop. Packet deliverable/format override roles/skills. Clips: Muse research/plan/cut/QC, ChatGPT package, assigned uploader upload; skip hooks, critic, reference, art, motion and voiceover.

Original work only; no copied footage/scripts/characters. Public access grants no reuse. Natural narration, no time stretching/pause compression. Action/curiosity in 1–3 s, no intro; one lower caption line/no box, small transparent logo top-right only, one art style, visual changes on spoken beats.

01–04: authorized real Pidailey Studio feedback (`pidailey_analytics_feedback`); separate measured periods/performance from heuristics. If unavailable state gap, proceed with approved inputs. Share general lessons only. [Studio tools](docs/studio-tools.md) optional by role; tools/dashboard/blueprints grant no approvals/publishing rights. Console saves private proposals, not production state.

### Render

Before Short/Video 09 claim/render, Muse asks Internal Hardware (Muse sandbox) or Google Colab; wait for explicit choice. `workflow.py approve --gate render --backend internal|colab --owner-authorized --quote "<exact owner words>" --expect-revision N`. Verify, then show [cosmetic status card](references/render-status-card.html) for recorded backend as widget (present_now), then claim/render. Never show early/only at end or infer backend. Gate covers claim/completion/render registration; QC failure/rejection resets. No retroactive legacy approval. Clips use internal without gate; show internal card before claim/render.

### Drive

No media commits except small JPEGs in `runs/<run>/preview/`. Everyone including Muse uses Composio Drive: resolve connected account's private My Drive `subhajit-workflow` root by ID; find/create its exact `<run-id>/` child by ID for all new workflow files. No loose uploads/other accounts' folders. Share authorized individual media only as “Anyone with the link: Viewer”. Producer fixes inaccessible links; never guess content.

Never share root or read its single managed private sign-in key `subhajit-workflow/auth.subhajitkey` for production, commit/share/move key or change permissions. Previously downloaded legacy `key.subhajitkey` copies are compatibility sign-in files, not another managed Drive key. Owner deletion: coordinator verifies GitHub deletion and folder identity, trashes only exact managed run subfolder per connected account. No permanent deletion or unrelated trash; no legacy moves without specific authorization.

## Reference studies

Any agent can handle standalone video analysis without run/claim. “Analyze this video” includes [Codevideo learning](codevideo/presets/README.md): extract motion/style, test, index and verify on main without another save request; report IDs and commit. Publish reusable controls/catalog only; footage/raw reports private. Failures/pending connector patches are blockers. Synthetic checks never render production or grant approvals, paid features or YouTube rights.

Production references: assigned 05 only. New runs: Muse learns supplied public YouTube reference before 01, verifies and returns to Gemini; retain older live gates and v2/v3 graphs. Include verified handoff, visual brief, original asset needs and limitations in 05. No copied assets/footage/music. No link: skipped; unusable link: owner waiver `skip-reference` with current revision/reason/exact quote. Art requires approved script/critic + completed/skipped 05.

New original Shorts/Videos: [shared style and own handoff row](codevideo/README.md), base `pidailey-ink-v1` + packet’s pinned style/motion/palette/caption donor. Skipped 05 retains selected direction; only older unpinned skips use catalog defaults. Reference waiver uses pinned defaults. Preserve approved designs; style access never expands assignment/rights. Keep Clips separate.

## How to talk

Keep production replies brief: result and files/commit, then only `Done, go to (Agent) for (Task).` or `Blocked / approval needed: <decision>`. No greetings, narration, recaps, copy-paste prompts or unasked suggestions. Give approval questions/blockers/errors/uploader summary in full. “Check”, start, go or continue means finish your ready step now, not status; if none ready name who is next.

After successful installation only, with no run, step or standalone study requested, send exactly this reply.

```
Installation complete.
Pidailey Workflow, created by Subhajit Maji.
```

Otherwise do the requested work or report setup failure.
