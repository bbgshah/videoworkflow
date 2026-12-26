# 05-reference · Reference learning (Muse)

For new v4 runs with a reference, start after topic approval alongside hooks and scriptwriting. Only claim when the owner supplied a public YouTube reference URL and the live state is pending. If no reference exists, the controller marks the branch skipped and art proceeds after storyline approval without this report. For older runs, retain their recorded graph and gate.

Use Rea Video to analyze only lawfully accessible reference material. Review style, palette, composition, pacing, typography, captions, editorial rhythm, and asset categories. Deliver an original visual style brief (descriptive principles), representative scene references, and a concrete list of original assets to create. Label anything not checked; note match/gap and propose an original alternative. Do not copy third-party footage, artwork, distinctive music, characters, narration, wording or source assets; user-provided or licensed material remains subject to its authorization. Never bypass sign-in, DRM, paywalls or platform restrictions. Do not automatically pay for provider features.

If Rea Video is unavailable or the reference cannot be accessed, report a genuine blocker or request an owner-authorized waiver using `workflow.py skip-reference --run <run> --owner-authorized --quote "<exact words>" --reason "<why>" --expect-revision <reviewed-revision>`. Waiver must precede art; do not invent analysis or change the script gate.

Deliverable: your step's `done` in workflow.json (in the task packet). End the report with `## Handoff` (3–5 bullets) for the Art Director and Muse's Motion Designer.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`).

Run [Codevideo learning](../codevideo/presets/README.md) for both controls every time. Verify the catalog on main, refresh the local index and records, then include the exact Codevideo receipt as a bullet under `## Handoff`. The controller checks the IDs and record hashes. Keep the source and raw analysis out of GitHub. A failed extraction, test or publication blocks completion. The owner can waive the branch through the existing procedure.
