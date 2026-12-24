---
name: yt-package
description: Score YouTube Shorts titles and validate title-thumbnail pairings.
---

# yt-package

Generate ten titles, rank by editorial score, recommend the top three with reasons. Treat title, thumbnail and first frame as one promise. Never invent facts or publish without owner approval.

## Usage

```bash
python3 title.py titles.txt --thumb "6EQUJ5" --topic "Wow signal" --evidence "1977 Wow signal 72 seconds 6EQUJ5 radio astronomy hydrogen natural flash" --json
python3 title.py --title "Your title" --thumb "Thumbnail text"
```

Supply topic and evidence from approved research and script. Without both, editorial score is null. Use the creator voice profile if available; otherwise disclose assumed tone.

## Editorial scoring

Curiosity 25, specificity 20, thumbnail pairing 15, clarity 15, topic relevance 15, claim caution 10. This is a keyword heuristic, not a CTR predictor or factual verification. Manually inspect semantic relevance, thumbnail imagery and first-frame payoff.

## Validation (no numerical lint score)

Green `OK`. Yellow: `TOO LONG` (over 40), `TOO SHORT`, `EXCESSIVE CAPS`, `REPEATED TEXT`, `THUMBNAIL TOO LONG`. Red: `EMPTY TITLE`, over 100 characters, `CLAIM REVIEW`. Red exits 1. The editorial score is a heuristic; claim checks are keyword matching, not fact checking.

## Output

Ten scored titles, top three with reasons, selected title and thumbnail path/text, first-frame alignment, description, pinned comment, validation statuses and honest gaps. Follow role approval and handoff protocol. Ship it, or change it?
