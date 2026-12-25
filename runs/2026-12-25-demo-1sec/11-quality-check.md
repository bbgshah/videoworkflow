# 11-quality-check — 2026-12-25-demo-1sec
Agent: Claude.

## Verdict
PASS

## Checked by Claude (measurements)
- Final MP4 matches the registered checksum: 1.000 s, 30 frames, 1080x1920, H.264/AAC.
- Every frame changes; frame 29 vs 0 difference 0.84, within the normal frame-to-frame range.
- Loudness -12.8 LUFS (target about -14), true peak -1.0 dBFS, silent start and end.

## Checked by the owner
Claude did not see the picture or hear the audio. Asked to check look and sound of the video and thumbnail, the owner replied "pass".

## Not independently checked
Caption, logo, thumbnail match and voice clarity rest on the owner's reply.

## Handoff
- Video: the link in 10-render-qa.
- Loudness is slightly hot; accepted for this demo.
- Next: owner final approval, then 12-upload (Claude).
