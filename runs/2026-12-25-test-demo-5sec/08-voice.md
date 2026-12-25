# 08-voice — 2026-12-25-test-demo-5sec

Agent: Gemini (`08-voice`)
Voice: Charon (Gemini TTS, `en-US`, natural pace, no time-stretching)
File: `narration_2026_12_25_test_demo_5sec.wav` (24 kHz mono WAV, 107084 bytes)
Duration: **2.23 s** (natural)
SHA-256: `42674ae8f51ae8f4298bc302ba703b8e126d09b89cb7772740b3ca34c0e63ce4`
Google Drive (Anyone with the link: Viewer): https://drive.google.com/file/d/1iuGdCSB6FklLYf7kz0eVkxo5ZcsOBp1v/view?usp=drivesdk

## Exact Transcript
"Can you spot the loop before five seconds?"

## Notes
- Single request, no 429 rate limits encountered.
- Audio uploaded to Google Drive only (not committed to GitHub) and shared as Anyone with the link: Viewer.
- Registered in `artifacts.json` as `id: "narration"`, `type: "narration"` (`verified: false` pending verification by Muse before `07-motion`).

## Handoff
- Download narration WAV from the Google Drive link above.
- Run `workflow.py artifact verify --run 2026-12-25-test-demo-5sec --id narration --agent Muse --path narration_2026_12_25_test_demo_5sec.wav`.
- Next step: `07-motion` by **Muse/Subhajit** (needs verified `narration`, plus `06-art` which is already `done`).
- Natural narration is 2.23 s; fit visual/caption timing cleanly to real word timestamps without time-stretching.
