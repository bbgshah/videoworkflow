# 01-research — 2026-12-25-test-clip-generation

Format: `short` (vertical 9:16, 1080x1920, original generated)
Brief: a 5 second test clip generation
Agent: Gemini (`01-research`)

## Notes & Gaps
- Goal is a pipeline smoke test (~5 s vertical Short), not a full monetized upload.
- Sub-15 s Shorts rarely clear absolute watch-time thresholds for wide distribution even at 100%+ retention; looping mechanics are the primary signal to validate here.
- Outlier ratios below are marked N/A (pipeline test, no competitor channel batch scraped). No fabricated stats or links used.

## Ranked Test Topics (<=5)

| Rank | Concept (5 s, 9:16) | Evidence & Spec Links | Outlier Ratio | Risk Note |
|---|---|---|---|---|
| 1 | **Seamless Loop Object Drop / Morph** — Single animated object falls into frame at 0.0 s, triggers a crisp visual snap at 2.5 s, and lands back in its exact opening pose at 5.0 s (zero intro, single lower caption line). | [YouTube Help: Three-minute Shorts](https://support.google.com/youtube/answer/15424877?hl=en), [PostFast Shorts Specs](https://postfa.st/sizes/youtube/shorts), [Slushy Bros Retention Guide](https://slushybros.com/how-to-improve-youtube-shorts-retention/) | N/A (pipeline test) | Low risk. Tests frame-1 motion, single-beat caption sync, seamless loop seam, and top-right logo safe zone. |
| 2 | **1-Beat Visual Paradox Reveal** — Start on a striking close-up visual anomaly (0-2 s), zoom out at 2-4 s to reveal the simple cause, end cleanly at 5 s. | [OpusClip Shorts Retention Guide](https://www.opus.pro/blog/ideal-youtube-shorts-length-format-retention), [Exemplary AI Safe Zone](https://exemplary.ai/youtube-shorts-size) | N/A (pipeline test) | Low risk. Checks safe-zone cropping (top 380 px, bottom 380 px, right 120 px clear). |
| 3 | **Single-Line Micro-Fact Pulse** — One punchy spoken sentence (~10-12 words, natural Charon pace) paired with one animated card switching on the emphasized word at ~2.5 s. | [PostFast Shorts Specs](https://postfa.st/sizes/youtube/shorts), [Sprout Social 2026 Video Specs](https://sproutsocial.com/insights/social-media-video-specs-guide/) | N/A (pipeline test) | Medium risk. Natural narration can slightly exceed 5.0 s; do not time-stretch. |
| 4 | **Kinetic Typography Beat Sync Test** — Pure motion-graphics text pulse synced to 1 royalty-free SFX hit and 1 caption line (no complex scene art). | [YouTube Help: Three-minute Shorts](https://support.google.com/youtube/answer/15424877?hl=en) | N/A (pipeline test) | Low risk, minimal visual validation (does not stress art/style consistency pass). |
| 5 | **Before/After Split-Frame Wipe** — Vertical wipe transition across a single static illustration showing line-art pass vs. final shaded pass in 5 s. | [Exemplary AI Safe Zone](https://exemplary.ai/youtube-shorts-size) | N/A (pipeline test) | Medium risk. Requires two matched assets for a 5 s smoke test, adding extra gen overhead. |

## Recommended Pick
**Rank 1 — Seamless Loop Object Drop / Morph.**
Exercises the full 5-second vertical Shorts contract in one clean pass: frame-1 motion (0-1 s), single visual beat change (~2.5 s), single lower no-box caption line, small top-right transparent logo inside the 900x1160 safe zone, and a match-cut loop seam at 5.0 s.

## Handoff
- Owner approval needed at gate `topic` (select Rank 1-5 or specify another 5 s concept).
- Next step after `topic` approval: `02-hooks` by **ChatGPT** (deliver <=5 hooks + first-frame visual for the chosen 5 s test clip).
- Keep narration natural (do not time-stretch to force 5.00 s if the spoken line runs ~4-6 s).
- Ensure final export is 1080x1920 (9:16), MP4 (H.264/AAC), with UI margins clear (top 380 px, bottom 380 px, right 120 px).
