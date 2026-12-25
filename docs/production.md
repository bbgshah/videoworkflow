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
Gemini TTS **Charon**. Direction format, quota, checks and trim: `roles/07-voice.md`. No heavy denoise; clean sentence ends. Gemini does not mux or burn captions.

## Motion and art
Purposeful animation; no still pose held over narration; no morph/region-move passed off as character animation; no code shapes over painted plates.

## Quality gates
Before rendering Shorts or Videos, obtain and record the owner's Internal Hardware / Google Colab choice; clips always use internal rendering. Show the cosmetic render card only after the recorded backend choice, and before claim/render; clips show the internal card automatically. A rerender after QC failure or owner rejection resets steps 09–12, render/final approval and the registered timestamps/final_video only. Existing files and upstream artifacts are retained; packaging and QC must run again. A new choice is required.

Hook chosen from ≥5 · open gap + loop + comment trigger · match/gap stated · contact sheet viewed · captions word-synced · logo top-right only · title+thumbnail checked as a pair, first frame matches · ffprobe specs and loudness reported · honest gaps · nothing published before final approval.

## Failures
429/quota: stop, report reset time. Reference unmatchable: propose closest version, owner decides. Slow render: preview 10 s first. Any paid step: ask.

## Cleanup
After final approval and upload, `python3 scripts/workflow.py finish --run <run> --owner-authorized` deletes the run folder. No archive.

## Learning
The owner reviews YouTube Studio. Optional: `python3 scripts/memory.py record ...` with real numbers.
