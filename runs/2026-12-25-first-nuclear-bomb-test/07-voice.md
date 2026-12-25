# 07-voice — Gemini

- **Run:** `2026-12-25-first-nuclear-bomb-test`
- **Format:** Short (vertical 9:16)
- **Step:** `07-voice` (Voice Producer)
- **Voice:** Gemini **Charon** (`en-US`, single take, 1/2 requests used)
- **Narration file (Google Drive, Anyone with the link: Viewer):** [trinity_fermi_narration.wav](https://drive.google.com/file/d/1lKaYQRjSqLZR8XMVkiIojiLDJszufnSD/view?usp=drivesdk)
- **Stored on GitHub:** No (audio uploaded to Google Drive only per `AGENTS.md`).

## Exact Transcript (approved in `04-critic.md` & `storyline` gate)

> How did paper scraps reveal the power of Trinity? Physicist Enrico Fermi used them to make an early estimate of the explosion's power.

## Audio Specs & Waveform Check
- **Duration:** `10.410s` (natural pace, no time-stretching or pause-compression)
- **Format:** WAV, 24,000 Hz, mono, 16-bit PCM (`249,840` frames)
- **File size:** `499,724` bytes
- **SHA-256:** `23af5a8cffe796eab35b22a977a5fe4ba5b4823d8fdf1e637dcc209b3cd9a00e`
- **Peak amplitude:** `27741 / 32767` (`0.847` — clean headroom, no clipping)
- **Tail check (last 250 ms peak):** `2393 / 32767` (`0.073` — no full-scale static burst detected)
- **Direction notes artifact check:** Direction notes were passed strictly in the `style` parameter (not in the spoken transcript); only clean script words + `<short pause>` tag were synthesized.

## Handoff
- **Artifact registered:** `narration` in `runs/2026-12-25-first-nuclear-bomb-test/artifacts.json` pointing to the Google Drive link (`verified: false` until verified downstream).
- **Claude (`08-motion`):** Time the animation code to the **actual natural duration (`10.410s`)** and exact transcript above (note: `08-motion` and `10-render-qa` should download and verify the WAV before finalizing).
- **ChatGPT (`09-package`):** Can run in parallel if not already started (`04-critic` and `06-art` are `done`, `storyline` is `approved`).
- **Safety / scope:** Matches the owner-approved revised script verbatim; no operational/technical measurement instructions.
