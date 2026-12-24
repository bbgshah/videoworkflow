---
name: yt-package
description: Score YouTube Shorts titles and thumbnail pairings with context-aware editorial scoring and separate technical lint.
---

# yt-package

Generate ten titles, rank them, and recommend the top three with reasons. Treat the title, thumbnail and first frame as one promise. Never invent facts or publish without owner approval.

## Usage

```bash
python3 title.py titles.txt --thumb "6EQUJ5" --topic "Wow signal" --evidence "1977 Wow signal 72 seconds 6EQUJ5 radio astronomy hydrogen natural flash" --json
python3 title.py --title "Your title" --thumb "Thumbnail text"
```

Supply topic keywords and evidence from the approved script and research. Without both, only technical lint is available (editorial score is null). Use the creator voice profile if available; otherwise disclose the assumed tone.

## Editorial scoring (100 points)

Curiosity 25, specificity 20, thumbnail pairing 15, clarity 15, topic relevance 15, claim caution 10. Scores are deterministic keyword heuristics, not CTR predictions or factual verification. Review flags identify potentially unsupported claim words, not proof of falsehood. Inspect semantic relevance, thumbnail imagery and first-frame payoff manually. Do not treat a high score as permission to publish.

## Technical lint

Separate lint score and issues: 100-character hard limit, approximate 40-character mobile and 60-character desktop cutoffs, excessive capitals, vague words, concrete figures, front-loading, title/thumbnail duplication and maximum three thumbnail words. A perfect lint score is not perfect editorial quality.

## Output

Provide ten scored titles, top three with reasons, selected title and thumbnail path/text, first-frame alignment, description, pinned comment, lint results and honest gaps. Follow the role's approval and handoff protocol. Ship it, or change it?
