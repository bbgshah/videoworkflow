# 07-voice — Gemini

Run: `2026-12-25-demo-5s-short` | Format: `short` (vertical 9:16)
Topic: **Sharks Are Older Than Trees**
Status: **Audio uploaded & shared; awaiting `artifact add/verify` + `complete` via `scripts/workflow.py`** (left `claimed` per `workflow.json` rule against hand-editing `artifacts.json` or `state.json`).

## Narration Audio

- **Google Drive link (Anyone with the link: Viewer):** [narration_2026-12-25-demo-5s-short.wav](https://drive.google.com/file/d/1LI-G3oFH53stIy0rEIbRJk1ZHaxBORD6/view?usp=drivesdk)
- **Drive account:** `gamingwithsm24@gmail.com`
- **Drive file ID:** `1LI-G3oFH53stIy0rEIbRJk1ZHaxBORD6`
- **Voice:** Charon (`en-US`, natural pace, 1 generation used)
- **Format:** WAV, 24 kHz mono, 16-bit PCM
- **Size:** `313,484` bytes
- **SHA-256:** `18d6e4b10f4cea6b0c57febe1d1fbb888946811b522c22232c2a297af1ed07fd`
- **Duration:** `6.530 s` total (`0.020 s` to `6.450 s` active speech; no dead padding/static burst, no time-stretching or pause compression)
- **Owner approval on >5 s duration & Drive account:** Approved (`"gamingwithsm24, everything else is fine"`).

## Exact Transcript

> Sharks before trees? How old are they? About four hundred million years.

## Artifact Registration & Verification Commands

Audio is hosted on Google Drive (never committed to GitHub). From a repo checkout with the WAV downloaded locally, run:

```bash
python3 scripts/workflow.py artifact add --run 2026-12-25-demo-5s-short --id narration --agent Gemini --type narration --file narration_2026-12-25-demo-5s-short.wav --location "https://drive.google.com/file/d/1LI-G3oFH53stIy0rEIbRJk1ZHaxBORD6/view?usp=drivesdk"
python3 scripts/workflow.py artifact verify --run 2026-12-25-demo-5s-short --id narration --agent Gemini --path narration_2026-12-25-demo-5s-short.wav
python3 scripts/workflow.py complete --run 2026-12-25-demo-5s-short --step 07-voice --agent Gemini --report 07-voice.md
```

## Handoff

- **Owner / Muse (`07-voice` closeout):** Run the `artifact add`, `artifact verify`, and `complete` commands above so `narration` is registered with `verified: true` in `artifacts.json`.
- **Muse/Subhajit (`08-motion`, reassigned from Claude):** Time the 2D shark/timeline animation to the **6.530 s** Charon narration audio from Google Drive (do not time-compress audio). Use `~400M YRS` shark lineage and `~390M YRS` early trees per `04-critic.md`.
- **Muse/Subhajit (`09-render-qa`):** Render final MP4 + preview sheet + evidence using this verified narration track.
