# 04-critic Critic — 2026-12-25-outlier-topics

- Agent: Claude (same agent wrote step 03, so this is a self-review)
- Date: 2026-12-24T20:22:23Z
- Input read: 03-script.md
- Skills used: yt_retention, yt_script; references/benchmarks.md

## Result
**Verdict: FIX** (line edits, structure holds).

Ranked issues:
1. All beats: 175 words is about 70s, but beat times end at 57s.
2. 12–21s: "Those six characters" never names 6EQUJ5, so it is unclear by ear.
3. 37–50s: longest, densest beat; likely sag. "This month" will date quickly.
4. 50–57s: the close is wordy and does not flow back into the hook.
5. 0–4s: "you saw ... for 72 seconds" is loose (it was noticed days later). Keep as a hypothetical; 23–30s corrects it. Line needs about 6s.

Suggested lines (134 words, about 54s at 150 wpm):

| Time | Spoken |
|---|---|
| 0–6s | What if you saw the 1977 Wow! signal for 72 seconds, but you never found out why it appeared? |
| 6–15s | In 1977, Ohio State's Big Ear telescope caught a strange radio signal. Days later, Jerry Ehman circled it and wrote: Wow! |
| 15–23s | That code, 6EQUJ5, isn't a message. It's the signal rising and falling, peaking around thirty times the background noise. |
| 23–30s | And 72 seconds? That's just how long the telescope could watch that spot. The signal may have lasted longer. |
| 30–37s | It sat near hydrogen's natural frequency, where scientists thought aliens might call. It was never caught again. |
| 37–49s | Now a new study points to nature: a dead star's radiation may have hit a cold hydrogen cloud and made it flash. It's a strong idea, not proof. |
| 49–54s | So, nature or someone calling? Pick one. But first, ask yourself... |

On-screen text and visuals stay as in 03; show "6EQUJ5" large at 15–23s.

## Evidence / files
- hookscore.py: current hook 77; alternatives tested 65, 62, 49. Keep current hook.
- Heuristic score only; no retention data exists yet.

## Risks / honest gaps
- Newest study still unchecked against the paper itself.
- Historical details not checked against primary sources.

## Handoff
- Use the suggested lines if the owner approves them.
- Owner storyline approval needed before step 05.
- Verify the study and printout image rights before release.
