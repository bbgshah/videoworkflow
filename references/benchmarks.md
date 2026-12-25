# Benchmarks — Shorts test-batch diagnosis

Use these to score hooks (step 02) and for the owner's analytics review.
They are heuristics from creator data and skill research, not YouTube-published thresholds.
Treat as guides; niche and channel size shift them.

## How distribution works (the ~1.2k wall)

1. **Seed test:** ~1–2k impressions to a test audience chosen from channel history/topic signals.
   Rapid climb in 1–2h, then a hard stop, is the test ending — not a shadowban.
2. **Scoring vs competing Shorts:** viewed-vs-swiped, average % viewed (loops >100% count),
   engagement per view (likes/comments/shares/subs), session continuation.
3. **Decision:** beat the bar → bigger batch, re-tested. Miss → distribution stalls.
   Mixed-topic channels poison the test audience (wrong viewers swipe), so niche consistency matters.

## Metric guideposts

| Metric | Weak | Decent | Strong |
|---|---|---|---|
| Stayed to watch (viewed vs swiped) | <55% | 60–70% | 70–85% |
| Average % viewed | <50% | 60–85% | 90%+ (loops push >100%) |
| Avg view duration vs length | <0.5× | 0.6–0.85× | ≥0.9× |
| Likes per 1k views | <20 | 30–50 | 60+ |
| Comments per 1k views | <1 | 2–5 | 8+ |
| Shares per 1k views | <2 | 5–10 | 15+ |
| Subs per 1k views | <1 | 2–4 | 6+ |
| Average shot length | >3.5s (slideshow feel) | 2.4–3.5s | 1.7–2.4s |

Note: 60% stayed-to-watch with a 40s video ≈ 24s average view. A 28s video averaging 26s
(93% + loops) usually beats it in the test batch despite fewer total seconds.

## Hook scoring honesty

- Text hook scorers spot weak hooks reliably; predicting which good hook goes viral ≈ coin flip
  (AUC ≈ 0.5 measured on 360 niche Shorts in upstream research).
- Use scores to eliminate weakness (specificity, address, stakes, curiosity, brevity), never as a promise.
- First frame + first line = the real thumbnail/title in the Shorts feed.

## Fixes by diagnosis

- **High swipe, good retention after:** hook/first frame problem → stronger first 2s, motion in frame 1.
- **Good hold, low avg %:** too long or mid sag → cut beats, escalate earlier, loop ending.
- **Good watch, low engagement:** no comment/share trigger → question in caption + pinned comment, debatable claim.
- **Everything decent, still stuck:** wrong/muddy test audience → series in one niche, consistent format.
- **Cliff at a specific second:** read what was said/shown there (yt_retention); fix that beat type next time.

## Production specs (house)

- 1080×1920, 30fps default (24fps only when format/reference demands)
- Loudness ≈ −14 LUFS, voice on top, BGM ducked, gentle end pause/fade
- Captions: single line, lower frame, no background box, word-synced
- Logo: small transparent, top-right, no disc; nothing top-left
- Voice: Gemini TTS Charon, natural duration, 1–2 requests/Short (free tier ≈10/day/model)
