# OWNER.md — Owner guide: running the multi-agent flow

## ⚠️ AGENT LOCK — READ FIRST
Gemini=01 Researcher,08 Voice,11 Analyst | ChatGPT=02 Hook,09 Package | Claude=03 Script,04 Critic | Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA | Owner=approvals/upload.
Wrong agent asked → reply exactly: `Please report to "Agent name" for that.` Finished → `Done, go to (Agent Name) for (Task).`


You are the owner/director. Agents do one step each, report to a file in GitHub,
and **tell you exactly which agent to go to next**. You only: start the run,
approve 3 gates, copy-paste prompts, upload the final video yourself.

Repo: `bbgshah/videoworkflow` (private). Every agent must be connected to it
via MCP/GitHub with write access before you give it a prompt.

## The flow at a glance

| # | Role | Agent does | You approve |
|---|---|---|---|
| 01 | Researcher | Ranked outlier topics + evidence | ✅ **Topic** — pick one |
| 02 | Hook | ≥5 hooks, scored, best chosen | — |
| 03 | Script | Spoken script + beat sheet | ✅ **Storyline** |
| 04 | Critic | Attacks script, swipe points, fixes | (with storyline) |
| 05 | Reference | Breakdown + match/gap statement | — |
| 06 | Art | Painted assets, one style, contact sheet | — |
| 07 | Motion | Animation, captions, transitions | — |
| 08 | Voice | Gemini Charon narration + timings | — |
| 09 | Package | Title + thumbnail + caption | — |
| 10 | Render/QA | Final MP4 + specs + upload kit | ✅ **Final** — you upload |
| 11 | Analyst | After posting: retention diagnosis | — |

Order is fixed. Never skip/reorder unless you write the skip in `STATUS.md`.

## Your 3 approvals (only these)

1. **Topic** — after 01: reply with the topic number/name you pick.
2. **Storyline** — after 03/04: approve, or give fixes. No render before this.
3. **Final** — after 10: approve and upload yourself. Nobody else publishes.

Everything else, agents proceed without asking you.

## Rule every agent must follow (already in AGENTS.md)

After finishing its step, the agent's reply to you **must end** with:

> **Done, go to (Agent Name) for (Task).**
> Paste this prompt: `<copy-paste prompt>`

If blocked or waiting on your approval, it must say so plainly instead:
`⛔ Blocked / approval needed: <what + what you must decide>`.
No agent ends a reply without telling you the next move.

## Start a new run (starter prompt)

Give this to any connected agent (or do it yourself in GitHub):

```text
Repo: bbgshah/videoworkflow. Create a new run: copy runs/_template/ to
runs/<YYYY-MM-DD-topic>/, fill STATUS.md topic/brief with: <your idea/niche/
constraints, e.g. "MCU theory Short, stickman style, 30-40s">, commit+push.
Then end your reply telling me the next agent to go to, with the copy-paste
prompt for role 01-researcher from OWNER.md, filled with this run folder.
```

## Copy-paste prompt for each role

Replace `<run>` with the run folder, e.g. `2026-12-25-doom-lied`.
Paste exactly one prompt to the agent assigned that role. It contains everything
the agent needs — repo, run, role file, claim/report/commit — so it reads
narrowly and saves tokens.

### 01 Researcher
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/01-researcher.md.
Read AGENTS.md hard rules + multi-agent section, your role file, STATUS.md brief,
and only the skills named in your role. Claim your STATUS row (commit+push),
do only step 01, write only runs/<run>/01-research.md, mark done, commit+push.
End your reply: ranked topics for my approval, then "⛔ Approval needed: pick a
topic" — do not send me to the next agent until I pick.
```

### 02 Hook
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/02-hook.md.
Owner picked topic: <topic>. Read AGENTS.md hard rules + multi-agent section,
your role file, runs/<run>/01-research.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 02, write only
runs/<run>/02-hooks.md, mark done, commit+push. End your reply telling me the
next agent (03-script) with its copy-paste prompt from OWNER.md, filled in.
```

### 03 Script
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/03-script.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/02-hooks.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 03, write only
runs/<run>/03-script.md, mark done, commit+push. End your reply with the
storyline summary, then next agent (04-critic) + its copy-paste prompt.
```

### 04 Critic
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/04-critic.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/03-script.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 04, write only
runs/<run>/04-critic.md (never edit the script report), mark done, commit+push.
End your reply: verdict + fixes, then "⛔ Approval needed: approve storyline"
— do not send me to the next agent until I approve.
```

### 05 Reference
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/05-reference.md.
Storyline approved by owner. Reference: <link or "closest comparable Short">.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/04-critic.md, and only the skills/tools named in your role.
Claim your STATUS row (commit+push), do only step 05, write only
runs/<run>/05-reference.md, mark done, commit+push. End your reply with the
match/gap statement, then next agent (06-art) + its copy-paste prompt.
```

### 06 Art
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/06-art.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/05-reference.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 06, write only
runs/<run>/06-art.md + assets in runs/<run>/assets/, mark done, commit+push.
End your reply with contact-sheet location, then next agent (07-motion) +
its copy-paste prompt.
```

### 07 Motion
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/07-motion.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/06-art.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 07, write only
runs/<run>/07-motion.md + scene files, mark done, commit+push.
End your reply with preview location, then next agent (08-voice) +
its copy-paste prompt.
```

### 08 Voice
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/08-voice.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/07-motion.md + approved script in 03-script.md, and only the
skills named in your role. Claim your STATUS row (commit+push), do only
step 08 (Gemini Charon, natural duration, 1-2 requests max, stop on 429),
write only runs/<run>/08-voice.md + audio, mark done, commit+push.
End your reply with duration/timings, then next agent (09-package) +
its copy-paste prompt.
```

### 09 Package
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/09-package.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/08-voice.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 09, write only
runs/<run>/09-package.md + thumbnail, mark done, commit+push.
End your reply with title options + your pick, then next agent
(10-render-qa) + its copy-paste prompt.
```

### 10 Render/QA
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/10-render-qa.md.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/09-package.md, and only the skills named in your role.
Claim your STATUS row (commit+push), do only step 10, write only
runs/<run>/10-render-qa.md + final MP4/upload kit, mark done, commit+push.
Verify duration/dimensions/fps/loudness and state them. End your reply:
"⛔ Approval needed: final — owner uploads. Do not publish."
```

### 11 Analyst (after posting, when analytics exist)
```text
Repo: bbgshah/videoworkflow. Run: runs/<run>/. Role: roles/11-analyst.md.
Analytics: <paste views, stayed-to-watch %, avg % viewed, drop points>.
Read AGENTS.md hard rules + multi-agent section, your role file,
runs/<run>/10-render-qa.md, references/benchmarks.md, and only the skills
named in your role. Claim your STATUS row (commit+push), do only step 11,
write only runs/<run>/11-analyst.md, mark done, commit+push.
End your reply with the 3 fixes for the next run, then the starter prompt
from OWNER.md for a new run.
```

## If something goes wrong

- **Agent didn't tell you next step** → reply: `Follow OWNER.md: tell me the next agent + copy-paste prompt, or what approval/blocker you need.`
- **Step already claimed** → another agent owns it; wait or reassign in `STATUS.md`.
- **Blocked** → agent must state blocker in STATUS + report. You decide: fix, skip (write it in STATUS), or reassign role to another agent with same prompt.
- **Quality bad** → send it back to same role with your fix list; it updates only its own report/assets.
- **Stop** → say stop; agent halts and confirms nothing is running.

## Assigning agents to roles (suggestion, your choice)

Strongest writer → 03-script. Different model than scriptwriter → 04-critic.
Web-grounded → 01-researcher. Image/video-capable → 06-art/07-motion.
Gemini-connected → 08-voice. Fast/cheap → 02-hook, 09-package.
Same agent may take multiple roles across a run, one prompt at a time.
After you upload final, analyst agent archives summary and deletes run folder automatically — flow files don't pile up.
## Agent lock (mandatory)
Assignment: Gemini=01 Researcher,08 Voice,11 Analyst; ChatGPT=02 Hook,09 Package; Claude=03 Script,04 Critic; Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA; Owner=approvals/upload.
If asked to do a step not designated to you, do NOT do it. Reply exactly: `Please report to "Agent name" for that.` (fill designated agent), then give copy-paste prompt from OWNER.md. Only owner can reassign, by editing this assignment + STATUS.
## Muse / Subhajit — designated roles only
Roles: 05 Reference, 06 Art, 07 Motion, 10 Render/QA + final approval request.
Install/load ONLY: stickman_shorts, character_shorts, hyperframes, hyperframes_cli, gsap_core, gsap_timeline, emil_animate, emil_choreograph, ffmpeg_skill (+ rea-video local, HyperFrames framework local, logo restore).
Do NOT install/load yt_*, vyral_*, mkt_* or other agents' skills. If asked for their step, reply: `Please report to "Agent name" for that.`
After reset: clone repo, read MAP.md → AGENTS.md → roles/05,06,07,10 only, run scripts/install.sh + restore-assets.sh, then wait for run STATUS handoff.
