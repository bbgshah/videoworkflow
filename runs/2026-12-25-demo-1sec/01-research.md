# 01-research — 2026-12-25-demo-1sec

Format: `short` (vertical 9:16, 1080x1920, original generated)
Brief: demo 1second clip
Agent: Gemini (`01-research`)

## Notes & Gaps
- Goal is a **1-second** pipeline smoke test (vertical 9:16 Short, 30 frames at 30 fps), not a full monetized upload.
- Spoken narration does not fit cleanly into 1.0 s at natural pace; recommend **visual/SFX-only** or a single 1–2 word beat (`"Wait."` / `"Pop!"`) with natural duration allowed if voiced. Do not time-stretch.
- Outlier ratios are marked `N/A (pipeline test — no competitor channel batch scraped)`.

## Ranked 1-Second Demo Concepts (<=5)

| Rank | Concept (1 s, 9:16) | Evidence & Spec Links | Outlier Ratio | Risk Note |
|---|---|---|---|---|
| 1 | **1-Second Flash Pulse Loop** — Single terracotta dot/cube pops in on frame 0, pulses once at 0.5 s with 1 SFX hit, and returns to frame 0 pose at 1.0 s (seamless 30-frame loop, top-right transparent logo). | [YouTube Help: Three-minute Shorts](https://support.google.com/youtube/answer/15424877?hl=en), [PostFast Shorts Specs (no min length, 1080x1920)](https://postfa.st/sizes/youtube/shorts), [Slushy Bros Retention Guide](https://slushybros.com/how-to-improve-youtube-shorts-retention/) | N/A (pipeline test) | Low risk. Fastest possible end-to-end render/upload/QC verification. |
| 2 | **Single-Word Caption Flash** — Static watercolor plate + 1 subtle scale zoom + single word caption (`"LOOP"`) aligned to 1 soft pop SFX. | [Exemplary AI Safe Zone (900x1160)](https://exemplary.ai/youtube-shorts-size) | N/A (pipeline test) | Low risk. Tests safe zone and caption legibility in 1 s. |
| 3 | **Color-Flip Beat Test** — Single vertical shape swaps accent color at 0.5 s and snaps back at 1.0 s for a seamless loop. | [PostFast Shorts Specs](https://postfa.st/sizes/youtube/shorts) | N/A (pipeline test) | Low risk. Minimal motion test. |
| 4 | **Logo Watermark Safe-Zone Card** — Clean 1 s title card checking top-right transparent logo placement and lower safe margin. | [Exemplary AI Safe Zone](https://exemplary.ai/youtube-shorts-size) | N/A (pipeline test) | Low risk, minimal visual validation. |
| 5 | **1-Word Charon Voice Ping** — Single spoken word (`"Ready."`) with matching caption and soft background hit; let duration follow natural voice (~0.7–1.2 s). | [YouTube Help: Three-minute Shorts](https://support.google.com/youtube/answer/15424877?hl=en) | N/A (pipeline test) | Medium risk. Spoken word + decay may slightly exceed 1.00 s; do not time-stretch. |

## Recommended Pick
**Rank 1 — 1-Second Flash Pulse Loop.**
Smallest possible end-to-end smoke test validating `1080x1920` (9:16), 30 fps (30 frames), top-right logo safe zone, seamless loop seam, and fast upload.

## Handoff
- Owner approval needed at gate `topic` (pick Rank 1–5 or specify another 1 s concept).
- Next step after `topic` approval: `02-hooks` by **ChatGPT**.
- Export `1080x1920` (9:16), MP4 H.264/AAC, UI safe margins clear.
- If voiced, keep narration natural (do not time-stretch).
