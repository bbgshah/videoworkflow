# Production reference

## Lanes
- Short (default, vertical): workflow.json; art via short.
- Video (landscape): `--format video [--minutes N]`, same steps as Short, max 20 min.
- Clip (any topic): `--format clip`, skill `clip`; original commentary as text over rights-cleared clips, 15–50 s, no voiceover. Never bypass sign-in, paywalls or DRM.

## Pipeline
Shorts follow the `short` skill: Node canvas animation · Whisper (word timestamps) · FFmpeg (mux, captions, audio) · ffprobe (verify). New original animations use [Pidailey Ink](../codevideo/README.md) for drawing, movement and caption styling. The existing single-line caption, logo, audio, role and QA rules remain in force. Preserve already approved legacy art. Use the verified Codevideo pair on every new production. Keep one style throughout.

## Export
1080×1920, 30 fps (24 only if the reference demands), duration = narration + gentle end, ≈ −14 LUFS, music ducked, end fade.

## Voice
Gemini TTS **Charon**. Direction format, quota, checks and trim: `roles/07-voice.md`. No heavy denoise; clean sentence ends. Gemini does not mux or burn captions.

## Reference learning
For each new Short or Video with an owner-supplied public YouTube reference, Muse completes [reference learning](../codevideo/presets/README.md) before research starts. Art waits for the approved storyline and completed or skipped reference step. Otherwise use the pinned creative brief. Follow live dependencies for earlier runs. Only original assets belong in the new work.

## Motion and art
Purposeful animation; no still pose held over narration; no morph/region-move passed off as character animation; no code shapes over painted plates.

## Quality gates
Before rendering Shorts or Videos, obtain and record the owner's Internal Hardware / Google Colab choice; clips always use internal rendering. Show the cosmetic render card only after the recorded backend choice, and before claim/render; clips show the internal card automatically. A rerender after QC failure or owner rejection resets steps 09–12, render/final approval and the registered timestamps/final_video only. Existing files and upstream artifacts are retained; packaging and QC must run again. A new choice is required.

Hook chosen from ≥5 · open gap + loop + comment trigger · match/gap stated · contact sheet viewed · captions word-synced · logo top-right only · title+thumbnail checked as a pair, first frame matches · ffprobe specs and loudness reported · honest gaps · nothing published before final approval.

## Failures
429/quota: stop, report reset time. Reference unmatchable: propose closest version, owner decides. Slow render: preview 10 s first. Any paid step: ask.

## Cleanup
After final approval and upload, `python3 scripts/workflow.py finish --run <run> --owner-authorized --expect-revision N` deletes the run folder. No archival upload or resurrection of removed runs. Bounded evidence checkpoints support recovery of active runs only; exact owner authorization and current artifact integrity are required.

## Learning
The owner reviews YouTube Studio. Research may use owner-authorized vidIQ or YouTube competitor/retention evidence if available; pass actual counts and provenance to the local Studio toolkit, otherwise state the gap. Optional: `python3 scripts/memory.py record ...` with real numbers.

The private Pidailey Studio analytics feedback tool exposes measured channel/video-level metrics for authorized agents. Read it privately before topic, hook, script and critic decisions if connected. Use meaningful sample sizes, distinguish editorial scores from observed retention, and avoid inferring causal creative lessons from aggregates without examining the relevant videos. Keep raw metrics, account IDs, private artifact links and private Site credentials out of this public repository. Owner-confirmed app recovery requests must still pass current state/claim/approval checks.

For console synchronization, see [Companion console synchronization](console-sync.md). Read-only refresh does not bypass workflow approval or publishing gates.
