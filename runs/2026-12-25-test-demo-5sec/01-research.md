# 01-research — 2026-12-25-test-demo-5sec

Format: `short` (vertical 9:16, 1080x1920, original generated)
Brief: test demo 5sec
Agent: Gemini (`01-research`)

## Notes & Gaps
- Goal is a 5-second pipeline smoke test demo (vertical 9:16 Short), not a full monetized upload.
- Sub-15 s Shorts rarely clear absolute watch-time thresholds for wide distribution even at 100%+ retention; looping mechanics and clean technical specs are the primary targets.
- Outlier ratios are marked `N/A (pipeline test — no competitor channel batch scraped)`. No fabricated metrics or links used.

## Ranked Test Demo Concepts (<=5)

| Rank | Concept (5 s, 9:16) | Evidence & Spec Links | Outlier Ratio | Risk Note |
|---|---|---|---|---|
| 1 | **Seamless Loop Object Drop / Morph** — Single object drops in at 0.0 s, snaps into a clean transform at 2.5 s, and lands back in its exact opening pose at 5.0 s (zero intro, single lower caption line). | [YouTube Help: Three-minute Shorts](https://support.google.com/youtube/answer/15424877?hl=en), [PostFast Shorts Specs](https://postfa.st/sizes/youtube/shorts), [Slushy Bros Retention Guide](https://slushybros.com/how-to-improve-youtube-shorts-retention/) | N/A (pipeline test) | Low risk. Tests frame-1 motion, caption sync, loop seam, and top-right logo safe zone. |
| 2 | **1-Beat Visual Paradox Reveal** — Close-up visual anomaly (0-2 s), crisp zoom-out reveal (2-4 s), clean settle at 5.0 s. | [OpusClip Shorts Retention Guide](https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention), [Exemplary AI Safe Zone](https://exemplary.ai/youtube-shorts-size) | N/A (pipeline test) | Low risk. Validates 900x1160 safe zone (top 380 px, bottom 380 px, right 120 px clear). |
| 3 | **Single-Line Micro-Fact Pulse** — One short spoken line (~10-12 words, natural Charon pace) with one visual card swap at ~2.5 s. | [PostFast Shorts Specs](https://postfa.st/sizes/youtube/shorts), [Sprout Social 2026 Video Specs](https://sproutsocial.com/insights/social-media-video-specs-guide/) | N/A (pipeline test) | Medium risk. Natural narration may slightly exceed 5.0 s; do not time-stretch. |
| 4 | **Kinetic Typography Beat Sync** — Clean animated caption pulse synced to 1 royalty-free SFX hit (no scene art). | [YouTube Help: Three-minute Shorts](https://support.google.com/youtube/answer/15424877?hl=en) | N/A (pipeline test) | Low risk, minimal visual validation (skips art style consistency check). |
| 5 | **Before/After Split-Frame Wipe** — Vertical wipe across one static illustration comparing line-art vs. final shaded pass in 5 s. | [Exemplary AI Safe Zone](https://exemplary.ai/youtube-shorts-size) | N/A (pipeline test) | Medium risk. Requires two matched assets for a 5 s demo. |

## Recommended Pick
**Rank 1 — Seamless Loop Object Drop / Morph.**
Fastest end-to-end test that still exercises frame-1 motion, single visual beat change (~2.5 s), single lower no-box caption line, small top-right transparent logo, and match-cut loop seam.

## Handoff
- Owner approval needed at gate `topic` (pick Rank 1-5 or specify another 5 s concept).
- Next step after `topic` approval: `02-hooks` by **ChatGPT** (<=5 hooks + first-frame visual).
- Keep narration natural (no time-stretching to force 5.00 s).
- Export 1080x1920 (9:16), MP4 H.264/AAC, UI safe margins clear.
