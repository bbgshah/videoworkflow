# Character Library — Batch D (Sanrio references, analysis only)

Analysis only: poses/expressions/backgrounds abstracted generically. No character designs copied, no video generated, no paid calls. Reference videos downloaded temporarily for analysis and deleted after; only notes + contact sheets kept.

| # | Video | Title | Channel | Dur. | Views | Notes | Contact + Storyboard |
|---|---|---|---|---|---|---|---|
| D1 | ayX-SP384Sk | Color with Kuromi! 💜 #Kuromi #Sanrio #Shorts | Hello Kitty and Friends | 45s | 1,229,663 | ayX-SP384Sk-notes.md | ayX-SP384Sk-contact.jpg |
| D2 | 5oUZffml3X4 | Kuromi is here with her very own show! 🖤✨ #Sanrio #Kuromi | Hello Kitty and Friends | 20s | 38,789 | 5oUZffml3X4-notes.md | 5oUZffml3X4-contact.jpg |
| D3 | Yq1CREzlxg0 | Finally summer weather...or is it? #MyMelody #Sanrio #Shorts | Hello Kitty and Friends | 45s | 419,617 | Yq1CREzlxg0-notes.md | Yq1CREzlxg0-contact.jpg |

## Counts
- Unique pose/expression entries: D1 = 17, D2 = 7, D3 = 14 → **38 total** (some generic equivalents across videos: eyes-closed bliss, angry pout, worried pout, stunned/startle).
- Background systems: D1 desk-strip colour-swap stage + inserts + graphic card; D2 cloud text-cards + spooky house + bedroom + poster; D3 minimal horizon + sun/cloud/rain-shaft + colour-grade weather.
- rea-video decompose (isolated venv, light flags --no-vlm/--no-asr/--no-ocr/--no-stems/--no-moments/--no-packaging; poses from agent visual review of 1fps contact sheets): **D1 = 29 shots, D2 = 17 shots, D3 = 33 shots (79 total)**. Storyboards saved per video alongside contacts. Note: a runtime restart wiped the first /tmp download/decompose attempt; videos were re-downloaded analysis-only, decomposed, then deleted.

## Top patterns (cross-video)
1. **Colour is the emotion/temperature dial.** Same empty stage, background wash swaps pink→yellow→orange→red (anger/heat) or pink→blue-grey→yellow→red→sunset (weather). Cheapest possible escalation — no new set.
2. **Huge negative space, character low/small.** Desk strip or horizon in lower third, top 60–70% empty wash/sky for icons (`?`, lightbulb, thought/scribble clouds, hearts), weather props, and platform UI.
3. **Tiny-wide ↔ extreme-close alternation.** Wide = gag geography (character 10–15% of frame, obstacle visible); close = expression (face fills/crops frame). Medium is the home base.
4. **Prop-first / prop-insert beats.** Notebook, crayon cup, sunscreen, juice box get their own centred insert shots; the goal object is established before the reaction.
5. **Silent storytelling via icon pops + deadpan holds.** `?`, emphasis marks, sweat drops, shake lines, SPLAT card; 1–2s blank-stare holds for comedy. No dialogue needed.
6. **Escalation by repetition + cut-rate.** Same action repeated 3× bigger (relocate chair; retry drawing), cuts accelerate from ~3s to ~1s, then a punctuation card/peak, a quiet think/acceptance breath, warm resolution, ~2s end card.
7. **Antagonist is a thing, not a character.** Blank page / single rain cloud. Resolution is reframe/acceptance (sign the splat; sit in the shade), not defeating it.
8. **Trailer exception (D2):** text-card palette flip (cute day vs spooky night) + sub-second proof clips + poster hold. Good card system, poor pose source (7 entries vs 14–17 for story shorts).
9. **End-card consistency:** D1/D3 share script series title on pink watercolor ~43–45s; D2 poster card with date. Brand beat is always last ~2–3s, never interrupting the gag.

## Reusable library takeaways (generic)
- Pose sets worth building: desk-think/confused/angry-ladder/pacing-idea/proud-hold-up (D1); recline/startle/drag-prop/shiver/wilt/sip-relief (D3); serene-close/peek-over/back-view-world (D2).
- Backgrounds worth building: one-prop desk strip, minimal horizon with sky antagonist, cloud text-card pair (day/night palette flip), solid graphic punctuation card, insert void (plain wash + centred object).
