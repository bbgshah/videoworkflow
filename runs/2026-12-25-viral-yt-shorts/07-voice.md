# 07-voice — Gemini

Voice: **Charon** (en-US, single narrator, natural storytelling pace).
Status: **claimed** (audio generated, checked, uploaded to Google Drive and shared as Viewer; `artifact verify` not run here, so `state.json` and `artifacts.json` are not marked `done`/`verified`).

## Audio artifact
- **File:** `voyager1_07_voice_charon.wav`
- **Google Drive link (Anyone with the link: Viewer):** https://drive.google.com/file/d/1_5AAfyggfzSixZAydT1BaYv_2pBZ28ZO/view?usp=drivesdk
- **Duration:** `39.010s` (natural pace, no speed changes or time-stretching)
- **Format:** WAV, 24000 Hz, 1 channel (mono), 16-bit PCM (`936,240` frames)
- **Size:** `1,872,524` bytes
- **SHA-256:** `4ff8509d5d5d4a17f3358ab617e5494e30efac6df1dc96ea59aaa46fda266737`
- **Waveform check:** Peak `27406/32768` (`-1.55 dBFS`), no clipping. Smooth tail decay over final 250 ms (`38.76s–39.01s`: peak `6131 → 2764 → 835 → 271 → 132`, final 50 ms RMS `31.0`). No static burst detected after final word.
- **Generations used:** 1 of 2 budgeted.

## Exact transcript
Why did Voyager 1 need a 45-year-old fix? In November 2026, the spacecraft stopped sending useful data, but its radio signal survived. NASA found a clue in records from 1981, when a similar problem had occurred. Every command took about a day to reach Voyager. Using those old records, engineers restored its flight data system settings. By December 19, science data was back. All thanks to a clue from 1981.

## Spoken-form TTS input notes
Numbers and dates were spelled out for clean pronunciation (`Voyager one`, `forty-five-year-old`, `November twenty twenty-six`, `nineteen eighty-one`, `December nineteenth`) with `<short pause>` tags between sentences. No direction notes were included in the transcript.

## Handoff
- Owner: run `workflow.py artifact add` (id `narration`, type `narration`, location `https://drive.google.com/file/d/1_5AAfyggfzSixZAydT1BaYv_2pBZ28ZO/view?usp=drivesdk`, file `voyager1_07_voice_charon.wav`) and `workflow.py artifact verify`, then mark `07-voice` done (or ask Muse/runner with checkout to verify).
- Claude (`08-motion`): use the `39.010s` narration from the Drive link above; align visual beat transitions to the actual spoken audio timestamps rather than the 28s estimate in `04-critic.md`.
- Muse (`09-render-qa`): verify waveform peak and tail in the final mix as well as the take.
- ChatGPT (`10-package`): packaging remains independent once the narration timestamps are set.
