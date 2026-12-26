# Local Studio toolkit

Use `scripts/studio_tools.py` to author and validate a production plan before
the existing agent workflow. This is a standard-library JSON CLI (FFmpeg
required only for media measurements) and does not create runs, contact
providers, mutate workflow state, consume API credits, upload or publish.
The existing controller and exact-revision owner gates remain authoritative.

Run `python scripts/studio_tools.py COMMAND --input input.json --root .`.
The default input is stdin; all file paths inside a payload are relative to
the explicitly designated local root. Standard output is JSON, exit 2 means
invalid input; render-check exits 1 on failed checks. Results can be stored
in a private run report or presented in a dashboard; do not commit personal
asset paths, account metrics, credentials or private production data.

## Authoring and planning

### Run templates

`templates` with an empty object lists the built-in presets in
`templates/studio-presets.json`. Select one using e.g.:

```json
{"id":"short-explainer","overrides":{"duration_s":30,"fps":60}}
```

Supported overrides: duration_s, width, height, fps, language, requires_audio.
Template selection is only a draft; create a real run through the normal
controller after owner approval.

### Ranked ideas and competitor-intelligence intake

`ideas` ranks supplied editorial ratings while keeping sourced ideas ahead of
unsupported ones. Supply research evidence and actual comparable view counts
from an authorized source, rather than scraping or estimating metrics.

```json
{"ideas":[
  {"id":"idea-1","topic":"Why an observable signal changes",
   "ratings":{"audience_fit":4,"novelty":3,"visual_potential":5,"feasibility":4},
   "evidence":[{"url":"https://example.org/source","note":"Replace with verified primary evidence"}],
   "risk":"Verify the claim and image rights",
   "observed_outlier":{"video_views":900,"comparable_median_views":300,"sample_size":8,
     "source":"https://example.org/report","checked_at":"2026-01-01T00:00:00Z"}}
]}
```

Example values above are illustrative, not analytics. Omit the optional
observed_outlier unless actual comparable counts and provenance are available.
A source link is not independent fact verification. The owner still picks
the topic.

### Content calendar

`calendar` accepts explicit timezone-bearing planned times, converts to UTC,
orders entries and flags same-platform collisions. All entries are drafts.

```json
{"items":[{"id":"slot-1","topic":"Planned short","platform":"youtube-shorts",
           "at":"2026-01-01T18:00:00+05:30"}]}
```

Supported platform IDs: youtube-shorts, youtube, instagram-reels, tiktok,
facebook-reels. Optional run_id refers to an existing real run.

### Asset library

`assets` inspects local authorized files; records byte size, SHA-256, rights
metadata and exact byte duplicates, without copying or sharing assets.
Choose only original or authorized inputs. Rights evidence is a declaration,
not an automatic grant or independent legal determination.

```json
{"assets":[{"id":"diagram","path":"assets/diagram.svg","kind":"art",
           "rights":"original","rights_evidence":"Created for this project"}]}
```

Rights types: original, user-provided-authorized, licensed, public-domain.
Licensed/public-domain items require an HTTPS evidence URL. For a public-domain
music score provide edition_year and score_identification for an identified
edition at least 95 years old. This utility does not generate/fetch music.

### Hook/script comparison

`compare` uses the repository's existing hookscore heuristic and shows
script length, target speech rate, first-frame and evidence flags. The
scorer is not a factual accuracy or performance predictor.

```json
{"duration_s":30,"audience":"science fans","variants":[
  {"id":"a","hook":"Why does the signal change?","script":"Why does the signal change? Investigate the observation.",
   "visual":"An original simplified schematic","evidence":["https://example.org/source"]},
  {"id":"b","hook":"Watch this signal.","script":"Watch this signal. Compare the two measurements.",
   "visual":"An original comparison graphic","evidence":["https://example.org/source"]}
]}
```

### Storyboard and optional visual research

`storyboard` validates shot timing, rejects overlaps, flags timeline gaps,
and returns percentages for a visual timeline preview. A reference link is
optional visual research, not reproduction permission or a mandatory gate.
Use Muse's reference findings only as high-level visual inspiration and
original asset requirements.

```json
{"duration_s":10,"shots":[
  {"id":"opening","start_s":0,"end_s":4,"visual":"Original icon","camera":"slow push",
   "narration":"Opening line","on_screen":"Opening","asset_requirements":["original vector icon"]},
  {"id":"payoff","start_s":4,"end_s":10,"visual":"Original diagram","camera":"wide shot"}
]}
```

## Quality and review

`render-check` measures actual streams, size, duration, dimensions, frame
rate, and artifact SHA-256 using local ffprobe. Optional codec, sample rate,
channels, integrated LUFS and true peak checks use actual media. It fails
closed if a required check cannot be measured. It does not replace visual,
editorial, accessibility or final owner review.

```json
{"path":"render/output.mp4","spec":{"duration_s":45,"duration_tolerance_s":0.5,
 "width":1080,"height":1920,"fps":30,"requires_audio":true,
 "video_codec":"h264","audio_codec":"aac","sample_rate":48000,
 "channels":2,"lufs_range":[-16,-12],"max_true_peak_db":-1}}
```

`review-player` prepares an offline, standalone HTML review player from
an authorized local video and timestamped issue/caption/QA markers. Save the
returned HTML in the same root passed to the CLI so the media path resolves.
The player never uploads the file or sends telemetry.

```json
{"path":"render/output.mp4","duration_s":45,"markers":[
  {"s":1.5,"kind":"caption","text":"Check synchronized caption"},
  {"s":22,"kind":"qa","text":"Review scene transition"}]}
```

For example, from the designated root:

```sh
python scripts/studio_tools.py review-player --input review.json --root . \
 | python -c 'import json,sys; print(json.load(sys.stdin)["html"])' > local-review.html
```

Save review inputs and generated files privately. The HTML escapes all
marker text and references only the local media path.

### Retention feedback

`retention-feedback` analyzes actual supplied measurements (the existing
retention analyzer), links observations to time intervals and creates
testable hypotheses without inferring causes. Input source, sample size
and timestamp are mandatory; the explicit observed flag must be true.

```json
{"observed":true,"source":"Authorized Studio export","checked_at":"2026-01-01T00:00:00Z",
 "duration_s":30,"sample_size":100,"viewed_pct":62,
 "points":[{"s":0,"pct":100},{"s":1,"pct":94},{"s":3,"pct":71},{"s":30,"pct":48}]}
```

The numbers above are schema examples only. Never record them as actual
analytics. For reuse across actual videos, the existing memory command
records supplied performance and calibration status.

## Packaging and publishing drafts

`packages` ranks supplied title/thumbnail pairs using the existing title
checker and primary-source evidence; unsupported claims are flagged. It
keeps descriptions, thumbnail briefs, and source links with each option.

```json
{"topic":"Observable signal","evidence":"Replace with verified evidence summary.",
 "sources":["https://example.org/source"],"candidates":[
  {"id":"a","title":"Why did the signal change?","thumbnail_text":"OBSERVATION",
   "thumbnail_brief":"Original two-panel diagram","description":"Draft explanation."}]}
```

`publish-draft` creates only a private draft payload with validated caption,
hashtags, platform and an optional local media checksum; no API execution.

```json
{"platform":"youtube-shorts","title":"Draft title","caption":"Draft caption",
 "hashtags":["#science"],"sources":["https://example.org/source"],
 "planned_at":"2026-01-01T12:00:00Z"}
```

Final upload or schedule still needs the exact owner gate; this does not send
anything.

## Provider and render planning

`providers` is a registry-backed selector; supply current verified status,
capabilities, free quota, cost, measurement time and provenance. Providers
without authorization, healthy status, fresh evidence, enough free
allocation or verified zero actual cost are excluded; no automatic fallback
to paid usage. This is a planning decision and does not call a provider.

```json
{"operation":"render","units":2,"as_of":"2026-01-01T00:00:00Z",
 "providers":[{"id":"internal","capabilities":["render"],"enabled":true,"authorized":true,
  "healthy":true,"actual_cost_per_unit_usd":0,"free_remaining_units":5,
  "quota_source":"Current verified status","checked_at":"2026-01-01T00:00:00Z","priority":0}]}
```

Never fabricate a quota or authorization; refresh actual status before
execution. A candidate with unknown or stale data is blocked.

`render-queue` sorts by priority and creation time, allocating only verified
free backend slots. For each job, the caller must supply the actual owner
approval for the same exact run revision and backend. The source of truth
remains the controller, so a plan is never itself approval or execution.

```json
{"backends":[{"id":"internal","healthy":true,"authorized":true,"cost_verified_zero":true,"free_slots":1}],
 "jobs":[{"id":"job-1","run_id":"existing-run","revision":4,"created":"2026-01-01T00:00:00Z",
  "priority":1,"backend":"internal","approval":{"owner_approved":true,"revision":4,"backend":"internal"}}]}
```

Pass only genuine, currently verified owner approvals; sample entries here
are illustrative schema examples, not approvals. Before rendering, re-check
actual run state/revision, assignment, selected backend and free capacity.

## Workflow blueprint proposals
Export the planning desk draft, then run `python scripts/blueprint.py --draft draft.json` from the repository root. It validates the graph, rejects cycles and removed safety prerequisites, keeps optional reference and script work parallel, preserves all gates and emits a candidate configuration for owner review only. It never writes the workflow or grants approval.
