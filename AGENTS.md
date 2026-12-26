# Agent policy (authoritative)

## Choose the task first

Follow owner instructions, privacy and approval rules. Start with one task. Expand only for a direct dependency, missing evidence or a requested cross-project review.

- **Production** — use the run rules below, your card and one live step. To locate work, check run names and candidate states only. For progress alone use `status --brief` when configured. For readiness or action verify the live evidence.
- **Skill changes** — start at `skills/<name>/SKILL.md`. Open only relevant code, references, callers and tests. Skip run data unless reproducing a specific issue.
- **Code or docs** — start in the target area with local instructions and focused tests. For console work use `console/README.md`. For assignments or cards use `workflow.json` and `scripts/cards.py`, then regenerate and check cards. Maintenance never claims a step.
- **Installation** — use [Fresh install](README.md#fresh-install), this policy and your own card. The [directory](README.md#resource-directory) is for lookup.
- **Video study** — use the reference rules below, even during installation.

Check current Git blob SHAs for needed files only. Reuse matching content still available. Refresh changed files and recheck affected decisions. Reload required instructions after context loss. Filter large results in the sandbox. Keep full evidence for checks, show relevant sections and errors, and open the exact source when a summary falls short.

For every GitHub tool call use owner `pidailey` and repo `videoworkflow` directly. Ignore stale connector profile or redirect aliases; verify live authenticated owner ID `316597086` and repo ID `1510420184` if needed.

Never expose secrets. Treat GitHub as public. Keep private analytics, channel metrics, private video IDs, account emails, Drive inventories, studio URLs and credentials out of commits. Never invent results, assets or analytics. Label theories and leaks. State gaps before building. Stop when asked. Verify requested deletions.

## Production runs

- `workflow.json` sets assignments, dependencies and gates. Only explicit owner-authorized `agent_overrides` in this run's state supersede defaults for listed steps (`workflow.py reassign`, eligible pending steps only). Wrong step? Reply `Please report to "<agent>" for that.` and stop.
- Read your `agents/<gemini|chatgpt|claude|muse>.md` common instructions and relevant format and step, including inherited Short defaults. Follow the assigned packet and role for cover. Ask if required context remains missing.
- For every state-dependent reply or change, including approvals and rechecks, re-fetch `runs/<run>/state.json` via Composio GitHub. Use `runs/<run>/artifacts.json` as the sole registry. Keep full files for the controller.
- Use the [live runner](docs/production-tools.md#live-work) for a verified step packet when configured. For Composio use its batch transport. A failed live check blocks dependent work. Without the runner, at step start use `workflow.py context --run R --step S --files-only` for fetch planning, then get the actual packet without that flag. Use `--known-policy SHA` only with the full Git blob SHA of this policy already in context. Without a checkout follow [step packets](docs/mcp.md#step-packets). Never skip required evidence, full inputs or checks.
- Keep report handoffs compact. Include important decisions as `- Decision: choice | Reason: rationale` inside the handoff when applicable. Preserve required full inputs.
- Claim before production work. Run scripts without reading source during production. Load only assigned skill sections. Write only your report, artifacts and state via `scripts/workflow.py`. Use `--agent` for `artifact add|verify`.
- Ask and wait for the owner's explicit approval in this conversation. Record their exact words in `--quote`. For v4 always run the controller with fresh `--expect-revision N` to bind approval to evidence. Never handcraft, reuse stale approvals or infer consent from silence, questions, unrelated requests or files.
- Use `inspect` for evidence. Only `recover` or `restore-checkpoint` with exact fresh owner-authorized revision and quote. Never resurrect deleted runs or reapply past approvals, claims or uploads.
- Never publish, schedule, upload to YouTube or spend paid credits except as explicitly authorized for the assigned uploader in `12-upload` after final approval.
- If the owner rejects a passed video, use `workflow.py reject --run R --reason "..." --owner-authorized --expect-revision N`. Reset 09–12 and render/final approvals, invalidate registered render outputs and keep 01–08 and existing files.

### Format and quality

For a new Short or Video, Gemini first asks for a public YouTube reference, saved style, original look or Pidailey defaults. Wait for a choice unless supplied. Never infer defaults from silence. See the Gemini card for init flags. New runs apply `creative_flow` before research. Use each fresh packet’s creative brief and role handoff fields. Earlier runs retain their live gates.

Only Gemini starts new Shorts (vertical) or Videos (landscape, max 20 minutes, use `--minutes` if supplied). Only Muse starts Clips. Use `workflow.py init --agent <name> --format short|clip|video` for a new topic without a run. Ask if unclear. Others redirect and stop. Packet deliverable and format override roles and skills. For Clips, Muse researches, plans, cuts and checks quality, ChatGPT packages and the assigned uploader uploads. Skip hooks, critic, reference, art, motion and voiceover.

Original work only. No copied footage, scripts or characters. Public access grants no reuse rights. Keep narration natural without time stretching or pause compression. Open with action and curiosity in 1–3 s, no intro. Use one lower caption line without a box, small transparent logo top-right only, one art style and visual changes on spoken beats.

For 01–04 use authorized Pidailey Studio analytics feedback when available. Distinguish measured periods and performance from heuristic scores. If unavailable, state the gap and proceed with approved inputs. Share only general lessons. [Studio tools](docs/studio-tools.md) are optional for matching roles. Use only authorized real data. Tools, dashboard and blueprint proposals grant no approvals or publishing rights. The console can save private proposals only, never production state.

### Render

For Shorts/Videos, before claiming 09-render-qa or rendering, Muse must ask Internal Hardware (Muse sandbox) or Google Colab. Wait for the explicit choice. Run `workflow.py approve --gate render --backend internal|colab --owner-authorized --quote "<exact owner words>" --expect-revision N`. Verify it, then show that backend's cosmetic status card, then claim/render. Never show it early or infer a backend. Selection gates claim, completion and render registration. QC failure or rejection resets it. No retroactive legacy approvals. Clips use internal without this gate and show the internal card before claim/render.

### Drive

Never commit media except small JPEG previews in `runs/<run>/preview/`. All agents including Muse use Composio Drive. Resolve the connected account's private My Drive root `subhajit-workflow` by ID. Find or create its exact `<run-id>/` child by ID for every new workflow file. No loose uploads or other accounts' folders. Share only authorized individual media as “Anyone with the link: Viewer”. Ask the producer to fix inaccessible links. Never guess content.

Never share the root. Keep the single private sign-in key `subhajit-workflow/key.subhajitkey` there. Never read it for production, commit, share, move or change its permissions. On owner deletion the coordinator verifies GitHub deletion and folder identity before trashing only the exact managed run subfolder in each connected account. Never permanently delete or trash unrelated files. Never move legacy assets without specific authorization.

## Reference studies

Any agent may handle standalone video analysis without a run or claim. “Analyze this video” includes [Codevideo learning](codevideo/presets/README.md), extracting motion and style, testing, indexing and verifying on main without another save request. Publish only reusable controls and catalog. Keep footage and raw reports private. Report failures or pending connector patches as blockers. Synthetic checks never render production or grant approvals, paid features or YouTube rights.

In production only the assigned 05 agent handles references. For new runs Muse learns supplied references before 01. Return to Gemini after verifying 05. Include verified handoff, visual brief, original asset needs and limitations in 05. Never copy assets, footage or music. No link means skipped. An unusable link needs an owner waiver via `skip-reference` with current revision, reason and exact quote. Art needs approved script/critic and completed or skipped 05. Preserve v2/v3 graphs.

For new original Shorts/Videos use [shared style and your handoff row](codevideo/README.md), `pidailey-ink-v1` and both packet presets (catalog defaults when skipped). Keep approved designs. Style access never expands assignment or rights. Keep Clips separate.

## How to talk

Keep production replies brief. Give result and files/commit, then only `Done, go to (Agent) for (Task).` or `Blocked / approval needed: <decision>`. No greetings, narration, recaps, copy-paste prompts or unasked suggestions. Give approval questions, blockers, errors and uploader summary in full.

After successful installation only, with no run, step or standalone study requested, send exactly this reply.

```
Installation complete.
Pidailey Workflow, created by Subhajit Maji.
```

Otherwise do the requested work or report setup failure.
