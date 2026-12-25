# 02-hooks — 2026-12-25-demo-1sec
Agent: ChatGPT. Owner accepted demo smoke test. Select research rank 1: one-second pulse loop, not a distribution experiment.

## Candidates
Visual-first; no full spoken sentence. Scores below are manual demo-fit heuristics, not hookscore.py verbal scores (one-second visual hooks are outside its intended use). Rubric: first-frame clarity 30, one-second readability 25, loop compatibility 25, pipeline coverage 20.

| Archetype | On-screen hook | First frame / payoff | Score (parts) |
|---|---|---|---|
| Demonstration | POP | Terracotta dot visible immediately; single smooth scale pulse and return | 96 (30/25/25/16) |
| Question | AGAIN? | Dot visible; pulse returns to opening pose | 92 (28/24/24/16) |
| Warning | WAIT | Dot visible; brief anticipation then pulse | 88 (27/25/20/16) |
| Contrast | BIG / SMALL | Dot scales up and down; two caption states | 80 (27/17/20/16) |
| Mystery | LOOP | Dot visible; seamless pulse with no cut | 94 (29/25/24/16) |

## Selected
POP — 96/100 manual demo-fit. First frame: centered terracotta dot on clean contrasting background, already visible. Single word caption POP remains readable throughout the second; no strobe or abrupt full-screen flash. One soft pop at midpoint, optional single naturally timed Charon "Pop" if required for narration artifact. Do not time-stretch; if natural voice exceeds one second, flag conflict for owner rather than fake timing or skip required artifact. No CTA. Keep top-right logo safe zone. Target 30 frames at 30 fps, 1080x1920, H.264/AAC. Pulse peaks at frame 15; use periodic motion so virtual frame 30 equals frame 0, without duplicating endpoint. Actual render and audio unverified.

## Handoff
- Claude: write one-second beat sheet, single-word optional voice, exact caption POP.
- Critic: check duration, natural voice and required narration artifact compatibility.
- Preserve periodic scale pulse, visible first frame, safe margins and one soft SFX.
- Demo only; no performance or upload eligibility claims.
