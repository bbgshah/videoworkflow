# Production reference

## Lanes
- Short (default, vertical): workflow.json; art via short.
- Video (landscape): `--format video [--minutes N]`, same steps as Short, max 20 min.
- Clip (any topic): `--format clip`, skill `clip`; original commentary as text over rights-cleared clips, 15–50 s, no voiceover. Never bypass sign-in, paywalls or DRM.

## Pipeline
Shorts follow the `short` skill: Node canvas animation · Whisper (word timestamps) · FFmpeg (mux, captions, audio) · ffprobe (verify). Its caption and logo style applies.

## Export
1080×1920, 30 fps (24 only if the reference demands), duration = narration + gentle end, ≈ −14 LUFS, music ducked, end fade.

## Voice
Gemini TTS **Charon**, generated in the Gemini app; no API or key. Direction: `# AUDIO PROFILE / ## THE SCENE / ### DIRECTOR'S NOTES / #### TRANSCRIPT`. Free tier ≈10 requests/day: budget 1–2 per Short, never retry-loop on 429. Trim static tail, clean sentence ends, no heavy denoise. Gemini does not mux or burn captions.

## Motion and art
Purposeful animation; no still pose held over narration; no morph/region-move passed off as character animation; no code shapes over painted plates.

## Quality gates
Hook chosen from ≥5 · open gap + loop + comment trigger · match/gap stated · contact sheet viewed · captions word-synced · logo top-right only · title+thumbnail checked as a pair, first frame matches · ffprobe specs and loudness reported · honest gaps · nothing published before final approval.

## Failures
429/quota: stop, report reset time. Reference unmatchable: propose closest version, owner decides. Slow render: preview 10 s first. Any paid step: ask.

## Cleanup
After final approval and upload, `python3 scripts/workflow.py finish --run <run> --owner-authorized` deletes the run folder. No archive.

## Learning
The owner reviews YouTube Studio. Optional: `python3 scripts/memory.py record ...` with real numbers.
