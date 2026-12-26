# 09-render-qa Render / QA (Muse)

Deliverable: your step's `done` in workflow.json (in the task packet).

Template: use `templates/<run's format>/` if it holds code (clip included). After the owner approves the final render, and before the run is finished, save the reusable code there.

Status card (cosmetic): **after** the owner has chosen a backend and the choice is recorded and verified, but before claiming/rendering, present `references/render-status-card.html` as a widget (present_now). Set its `data-render-backend` attribute to the recorded `internal` or `colab` value (clips: `internal` automatically). Do not present it while awaiting the choice. It retains the illustrative Waking → Connecting → Connected animation and identifies the selected backend; it is decoration, not actual connection or QA evidence. Never claim unverified hardware, and do not build a Space or live dashboard.

Delivery: do not push media to GitHub. Upload the final MP4 and thumbnail to Google Drive with the Composio Drive connector, share as "Anyone with the link: Viewer", register the Drive links as artifact `--location` and put them in your report.

## Where to render
Shorts and Videos: before presenting the status card, claiming or rendering, offer the owner a real choice (buttons or numbered options):
1. **Internal Hardware (Muse sandbox)**
2. **Google Colab**

Wait for an explicit selection; general approval, "check", silence, or an unavailable option is not a selection. Record and verify it before claim:

```sh
python3 scripts/workflow.py approve --run <run> --gate render --backend internal|colab --owner-authorized --quote "<exact owner words>" --expect-revision <reviewed-revision>
```

After verifying the recorded choice, present the card, then claim and render on the chosen backend only. Name the backend in the report. If switching backend is needed, release any claim and ask again; never silently fail over. After QC failure/rejection a new explicit selection is required. Clips always render internally without this gate.

Colab (after the owner picks it):
1. Commit `runs/<run>/music.txt` holding the approved connected-Drive URL of an original or owner-provided authorized music file (skip for no music). Never fetch protected tracks from external sources; preserve music credits.
2. Copy `notebooks/colab_render.ipynb`, set `RUN` to this run, `REVISION` to the verified claimed revision and `COMMIT` to its immutable commit, upload it with the Composio Drive connector as `render-<run>.ipynb`, and give the owner `https://colab.research.google.com/drive/<file id>`.
3. Owner opens it with the same Google account as the connector, chooses Runtime > Run all, allows Drive, then says done.
4. With the Drive connector, find `subhajit-workflow/<run>/` and download `final.mp4`, `thumbnail.png` and `evidence.txt` (written last; if missing or older than this request, the render did not finish). Check the MP4 SHA-256 against `evidence.txt`.
5. Share the MP4 and thumbnail, then do QA, register and report as usual.

Rules: AGENTS.md. Inputs, skills and dependencies: workflow.json (`workflow.py context`). End your report with `## Handoff` (3–5 bullets).


For v4, verify the exact local final video with the controller. FFprobe verifies decodable MP4 video/audio streams, export dimensions, frame rate and duration; FFmpeg measures integrated loudness and true peak. Shorts/videos must match verified narration duration (up to a short ending) and the target loudness range. Clips have no narration prerequisite. Do not claim the technical checks pass without reading the actual verified artifact QA; report failures honestly and fix them. Verify the thumbnail from its actual local source. No automated technical check replaces full audiovisual QC.

**New Shorts and Videos with a creative brief.** Verify the actual export so the registry receives decoded style measurements. Review reported drift against real scenes. Include important timestamps, caption readability, timing and any justified deviations in the handoff.
