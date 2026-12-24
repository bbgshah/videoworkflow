# Pidailey Video Workflow — README (read first)

## AGENT LOCK
Gemini=01 Researcher,08 Voice,11 Analyst | ChatGPT=02 Hook,09 Package | Claude=03 Script,04 Critic | Muse/Subhajit=05 Reference,06 Art,07 Motion,10 Render/QA | Owner=approvals/upload.
Wrong agent -> reply exactly: `Please report to "Agent name" for that.`
Finished -> `Done, go to (Agent Name) for (Task).` + copy-paste prompt.
Blocked/approval -> `Blocked / approval needed: <what owner must decide>`

## Flow (11 steps, in order, no repeats)
1 Researcher(Gemini) -> 2 Hook(ChatGPT) -> 3 Script(Claude) -> 4 Critic(Claude) -> 5 Reference(Muse) -> 6 Art(Muse) -> 7 Motion(Muse) -> 8 Voice(Gemini) -> 9 Package(ChatGPT) -> 10 Render/QA(Muse, asks final approval) -> 11 Analyst(Gemini, archive+cleanup)
Owner approvals only: topic after 01, storyline after 03/04, final after 10. Owner uploads; agents never publish/use paid credits.

## Passing / handoff
- One run = `runs/<date-topic>/` copied from `runs/_template/`. `STATUS.md` inside = flow state (pending/claimed/done/blocked, owner, commit). Claim before work; if claimed/done, stop unless owner says redo.
- Each agent writes ONLY its numbered report + its STATUS row. Read ONLY: README.md, INSTRUCTIONS.md relevant section, your `roles/<step>.md`, previous report, designated skills.
- After final approval/upload: Analyst archives summary to `runs/_archive/<run>.md`, deletes run folder (incl. STATUS).

## Owner prompts
Starter: `Create run runs/<date-topic>/ from runs/_template/, fill STATUS topic/brief, commit. Done, go to Gemini for Researcher.`
Per role: `Repo bbgshah/videoworkflow, run runs/<run>/. You are <Agent>, role <step> in roles/. Read README.md, INSTRUCTIONS.md, your role file, previous report only. Claim STATUS, do only your step, write only your report, mark done, commit+push. End: Done, go to (Agent Name) for (Task).`

Skill usage, setup, designated skills, hard rules, quality gates, repo map: **INSTRUCTIONS.md**.
## Voice + captions handoff (Gemini, no API)
Gemini generates Charon audio file + caption lines in report `08-voice.md`: audio path/link, exact transcript, caption lines in order, sentence timestamps if available. Gemini does NOT mux/burn captions.
Muse (Motion/Render) syncs: Whisper word timestamps on audio, align captions (single lower no-box) + visual beats, mux voice ducked BGM, gentle end fade.
Files: audio in `runs/<run>/assets/voice.*` (or Drive link in report if >25MB), captions in report. After successful upload + Analyst archive, run folder deleted = reset to default template state.
## Enforcement + install protocol (mandatory, no bypass)
- On first install/prompt: ALWAYS fetch README.md fresh via MCP first, follow every instruction/link/path inside it, then INSTRUCTIONS.md, then only your role file. Never use cached copies.
- Before every step: prefetch via MCP latest STATUS.md + previous report + your role file. Cached files are stale; other agents push updates.
- Agent lock is enforced by STATUS claim: only designated agent may claim its step. If your name != designated agent in README lock, you MUST refuse with `Please report to "Agent name" for that.` No exceptions, no "helping anyway", no bypass for convenience. Only owner reassigns, by editing README lock + STATUS.
- Verify identity: state agent name + designated roles before claiming. Mismatch = stop.
- Install reply: minimal only, exactly: `Installation complete. pidailey-workflow, created by Subhajit Maji.` No long text, no extra explanation on install.
- Every reply minimal: result, files/commit, next-agent phrase. No unnecessary stuff.
