# Workflow Studio coordinated release (historical)

This is the original release inventory, not the current Console navigation or
workflow specification. Refer to [the live workflow definition](../workflow.json)
and [Console guidance](../console/README.md) for current behavior.

This release combined workflow/controller changes, console source, and local
production utilities. GitHub remains authoritative for run state. The owner
approval, exact revision, assigned-agent, rights, private-account, and zero
unapproved-spend rules in AGENTS.md still apply. No tool or dashboard action may
authorize itself.

## Integration and activation

* The workflow controller and role cards define production state transitions.
* The console reads real authenticated source data and distinguishes cached
  snapshots, failures, observed metrics, and private local drafts.
* Production utilities operate on explicitly supplied inputs or files; they
  do not autonomously contact a service, publish, claim a workflow step, or
  create a run. External providers must already be configured by the owner
  against the intended account; an unconfigured provider is unavailable.
* Reference analysis is optional for Shorts/Videos. Muse may analyze an
  owner-provided existing YouTube reference for visual characteristics and
  inspiration. The initial release allowed parallel script work; new runs now
  complete or skip reference learning before Gemini begins research. It is not a license to
  copy protected material, footage, characters, music, hooks, or assets.
  Without a reference the branch is skipped; original assets are produced
  according to the approved creative brief.
* Compute/provider setup, review of actual rendered output, publishing, and
  any approval gates still require real inputs and appropriate authorization.

## Verification

Run the workflow tests and controller validation, the console's isolated
database, authentication, provider, queue and UI tests, and the production
utility tests. Synthetic test fixtures must never be used as actual workflow
runs or private analytics. Review the deployment checklist and use real
configured provider health checks before claiming external integrations are
available. Preserve the last verified snapshot and rollback version on error.

## Release inventory

The numbered items mirror the owner-approved list. External integrations still
need an active authorized account and usable quota. Local-only proposals do
not represent completed production runs.

| Improvement | Implementation |
| --- | --- |
| 1. Reliable synchronization | Immutable HEAD observations, stale/deleted generation guards |
| 2. Event-driven updates | Verified signed GitHub add/change/delete webhook |
| 3. Automatic error recovery | Bounded provider retry, Retry-After, terminal failure classification |
| 4. Drive reconciliation | Exact private root, run-folder identity, duplicate and partial-read guards |
| 5. Authentication | Scoped sessions, revoke and owner-confirmed key replacement |
| 6. Account isolation | Owner vs Drive authorization and verified profile inventory |
| 7. Handoffs | Ready/stalled lane detection with assigned agents and generation history |
| 8. Approval reliability | Exact revision and digest-bound approval evidence, explicit final action |
| 9. Version/recovery | Bounded revision journal, verified checkpoint restore for active runs |
| 10. Render QA | Real FFprobe/FFmpeg technical validation |
| 11. Script scoring | Score/pace/evidence comparison and honest heuristic labels |
| 12. Artifact validation | File identity, checksums, accessible artifact and media checks |
| 13. Efficiency | Adaptive polling, native freshness guards and bounded source reads |
| 14. Provider resilience | Scoped retries, retained snapshots, fallback on failure |
| 15. Mobile UX | Responsive control center, planner and run/graph navigation |
| 16. Notification dedupe | Event-generation isolation, persisted event IDs and retry guards |
| 17. Freshness | Per-source timestamp and failure state in console |
| 18. Backup/recovery | Owner-only integrity-checked private snapshot export and active-run checkpoints |
| 19. Regression tests | Workflow, console, local media, onboarding, key rotation and CI |
| 20. Documentation | Role/card consistency, explicit legacy compatibility and consolidated rules |

| Addition | Entry point |
| --- | --- |
| 1. Agent control center | Console lane and handoff view |
| 2. Workflow builder | Local graph proposal + `scripts/blueprint.py --draft draft.json` |
| 3. Templates | Planning desk and toolkit `templates` |
| 4. Provider routing | Owner-reviewed zero-cost route proposals |
| 5. Dead-letter queue | Authenticated reliability view and bounded native re-read |
| 6. Quota dashboard | Observed provider counters and labelled reference limits |
| 7. Cost guardrail | No unapproved spend, provider plan validation, request quota guard |
| 8. Idea pipeline | Sourced topic ranking |
| 9. Competitor evidence | Authorized source metrics intake; no invented data |
| 10. Calendar | Private planned slots, timezone and collision checks |
| 11. Assets | Private metadata and original/authorized rights declarations |
| 12. Script comparison | Hook, pace, visual and evidence comparison |
| 13. Storyboard | Draft shots and timed timeline |
| 14. Render queue | Current run lane plus owner-backend/revision-aware queue proposal |
| 15. Review player | Owner local video/VTT review, timecoded notes, export |
| 16. Packaging | Title/thumbnail pair and editorial scoring |
| 17. Publishing planner | Private platform drafts, not autonomous upload |
| 18. Feedback loop | Measured retention evidence and labelled hypotheses |
| 19. Audit | Historical/active events, revision journal and job summaries |
| 20. Provider registry | Owner-authorized source status and planned primary/fallback routing |

**41. Optional Rea Video visual research:** completed-or-skipped dependency in
v4, initially parallel with script development. New runs now follow the
pre-research creative flow; older runs retain their recorded graph. Clear
scope, no copied footage/assets.

## Cleanup
Retained pinned upstream skills, their license copies, generated agent cards
and their generator, role documents, original brand source, and legacy
compatibility. Compacted repeated first-party policy guidance without dropping
the fresh-state, exact-SHA, approval, rights, media, account or role rules.
Removed hardcoded obsolete demo notebook run and legacy output path; notebook
requires verified run, revision and immutable commit. Excluded generated
console Pages duplicates, Python caches, and local deployment data. The audit
found no active run directory or obsolete vendored media safe to delete.
