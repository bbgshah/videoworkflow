# 01-research — 2026-12-25-test-clip-generation

Format: `short` (vertical 9:16, 1080x1920, original generated)
Brief: horror stories (workflow test)
Agent: Gemini (`01-research`)

## Notes & Gaps
- Outlier ratios: `Hooked.so` shows one listed YouTube horror/scary breakout at **4.5x** (1.2M views vs. 57.5K channel baseline) and other trending videos at 71–93 viral scores; per-topic channel medians were not batch-scraped via `yt-dlp`, so topic-level outlier ratios are marked `N/A` rather than guessed.
- Note on length: the original run brief mentioned a 5-second test clip; for narrated horror stories, natural Charon pacing typically needs ~20–40 s (or ~5–8 s for a single two-sentence micro-horror twist). Do not time-stretch narration.
- Theories, folklore, and alleged paranormal encounters must be labeled as unverified/alleged, never stated as proven fact.

## Ranked Horror Topics (<=5)

| Rank | Topic / Angle | Evidence & Primary Links | Outlier Ratio | Risk Note |
|---|---|---|---|---|
| 1 | **The Abandoned Mary Celeste (Ghost Ship Mystery)** — 1872 British ship *Dei Gratia* found *Mary Celeste* adrift 400 miles east of the Azores, lifeboat missing, no signs of struggle, all 10 aboard vanished. | [Live Science: 20 Biggest Historical Mysteries](https://www.livescience.com/11361-history-overlooked-mysteries.html) | N/A (niche baseline: 4.5x breakout on [Hooked](https://www.hooked.so/trends/youtube/horror_scary)) | Low risk. Documented historical mystery; no gore/demonetization issues; strong visual hook (empty drifting ship). Label theories (alcohol vapor leak, waterspout) as theories. |
| 2 | **Troxler Effect Mirror Illusion (Why Your Face Distorts in a Dark Room)** — Real visual-perception phenomenon behind the Bloody Mary / dark-mirror urban legend: stare in dim light and facial features appear to warp. | [FlowShorts Horror Ideas](https://flowshorts.app/youtube-shorts-ideas/horror), [FluxNote Horror Guide](https://fluxnote.io/guides/horror-youtube-shorts-ideas) | N/A | Low risk. High comment-trigger ("Did you try it?") and interactive loop potential. Explain clearly as neuroscience/perception, not ghosts. |
| 3 | **Two-Sentence Original Micro-Horror (e.g., Baby Monitor / Midnight Knock)** — Ultra-short original twist built for a 5–10 s test render: eerie frame 1, single spoken twist, match-cut loop back to opening frame. | [Two Sentence Horror Shorts format](https://www.youtube.com/shorts/9Cllyy2mlRc), [Slushy Bros Retention Guide](https://slushybros.com/how-to-improve-youtube-shorts-retention/) | N/A | Low risk & fastest to render for a **5 s workflow test**. Must be 100% original (no copied Reddit/Twitter posts). |
| 4 | **The 1959 Dyatlov Pass / Hinterkaifeck Cold-Case Unsolved Format** — Atmospheric true-mystery hook focusing on one unexplained clue (footprints, missing gear, eerie timeline). | [FluxNote Horror Guide](https://fluxnote.io/guides/horror-youtube-shorts-ideas), [Medium: Historical Mysteries](https://medium.com/lessons-from-history/seven-terrifying-facts-from-history-those-actually-give-nightmares-5bdb75124e78) | N/A | Medium risk. Keep graphic details out to avoid YouTube ad-suitability limits; clearly distinguish facts from speculation. |
| 5 | **Midnight Surveillance / Trail-Cam Horror Story (Original Fiction)** — Night-shift guard or hiker checks camera frame 47 and notices one impossible detail moving closer between frames. | [FlowShorts Horror Ideas](https://flowshorts.app/youtube-shorts-ideas/horror), [FluxNote Horror Guide](https://fluxnote.io/guides/horror-youtube-shorts-ideas) | N/A | Medium risk. Must be clearly framed as original fiction (not presented as real news/911 audio) and visually eerie without jump-scare audio clipping. |

## Recommended Pick
- **For the 5-second workflow test:** **Rank 3 — Two-Sentence Original Micro-Horror** (fits ~5–8 s naturally with zero time-stretching, 1–2 visual beats, clean match-cut loop).
- **For a full 25–40 s story Short:** **Rank 1 — *Mary Celeste* Ghost Ship Mystery** (verified 1872 historical case, safe for monetization, strong atmospheric 2D visuals).

## Handoff
- Owner approval needed at gate `topic`: pick **Rank 1–5** (confirm target length if not 5–8 s micro-horror).
- Next step after `topic` approval: `02-hooks` by **ChatGPT** (<=5 hooks of different archetypes, heuristic scores, chosen hook, first-frame visual).
- Keep narration natural (do not time-stretch or compress pauses); export 1080x1920 (9:16), MP4 H.264/AAC, UI safe zone clear.
- Label any theories, urban legends, or fictional stories clearly; use 100% original writing and art.
