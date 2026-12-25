#!/usr/bin/env python3
"""Pidailey run controller (stdlib only). state.json is authoritative; STATUS.md is generated."""
import argparse, datetime as dt, hashlib, json, os, shutil, subprocess, sys, tempfile, wave
from pathlib import Path

class Err(Exception): pass
# Owner-authorized, run-scoped overrides; motion defaults to Muse.
COVER = {"06-art": ("Claude", "Muse/Subhajit"),
         "08-motion": ("Claude", "Muse/Subhajit"),
         "12-upload": ("Claude", "ChatGPT")}

def cover_agent(sid, agent):
    for name in COVER.get(sid, ()):
        if agent.strip().lower() in [x.lower() for x in [name, *name.split("/")]]:
            return name
    raise Err(f"invalid cover assignment for {sid}: {agent}")
RENDER_BACKENDS = ("internal", "colab")
now = lambda: dt.datetime.now(dt.timezone.utc).replace(microsecond=0)

def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent)
    with os.fdopen(fd, "w", encoding="utf-8") as f: f.write(text)
    os.replace(tmp, path)

def jload(p, default=None):
    if not p.exists():
        if default is not None: return default
        raise Err(f"missing {p}")
    return json.loads(p.read_text(encoding="utf-8"))

def jdump(p, d): write(p, json.dumps(d, indent=1, ensure_ascii=False) + "\n")

class Run:
    def __init__(self, root, name):
        if not name or "/" in name or "\\" in name or name.startswith((".", "_")): raise Err("invalid run name")
        self.root, self.name = Path(root), name
        self.dir = self.root / "runs" / name
        self.wf = jload(self.root / "workflow.json")
        self.steps = {s["id"]: s for s in self.wf["steps"]}
    def use(self, fmt):
        if fmt not in self.wf["formats"]: raise Err(f"unknown format {fmt}")
        f = self.wf["formats"][fmt]; skip = f.get("skip", [])
        self.steps = {}
        for s in self.wf["steps"]:
            if s["id"] in skip: continue
            s = {**s, **f.get("steps", {}).get(s["id"], {})}
            s["deps"] = [d for d in s["deps"] if d not in skip]
            s["inputs"] = [i for i in s["inputs"] if i.split(":")[0] not in skip]
            override = getattr(self, "state", {}).get("agent_overrides", {}).get(s["id"])
            if override is not None:
                s["agent"] = cover_agent(s["id"], override)
            self.steps[s["id"]] = s
        unknown = set(getattr(self, "state", {}).get("agent_overrides", {})) - set(self.steps)
        if unknown: raise Err(f"unknown cover step: {', '.join(sorted(unknown))}")
    def load(self):
        self.state = jload(self.dir / "state.json")
        self.use(self.state.get("format", "short"))
        self.arts = jload(self.dir / "artifacts.json", {"artifacts": []})
        return self
    def step(self, sid):
        hit = [k for k in self.steps if k == sid or k.startswith(sid + "-")]
        if len(hit) != 1: raise Err(f"unknown step {sid}")
        return self.steps[hit[0]]
    def st(self, sid): return self.state["steps"][sid]
    def ready(self, kind):
        return any(a["type"] == kind and a.get("verified") for a in self.arts["artifacts"])
    def gate_approved(self, s):
        gate = s["gate"]
        if not gate: return True
        if self.state["approvals"].get(gate) != "approved": return False
        if gate != "render": return True
        backend = self.state.get("render_backend")
        return backend in RENDER_BACKENDS and any(
            e.get("gate") == "render" and e.get("backend") == backend and
            str(e.get("quote", "")).strip() and e.get("at")
            for e in self.state.get("approval_log", []))
    def legacy_render(self, s):
        # Existing completed v2 renders predate this gate. Do not invent approval.
        return (s["id"] == "09-render-qa" and s["gate"] == "render"
                and self.state.get("version", 2) < 3
                and self.st(s["id"])["state"] == "done"
                and "render" not in self.state["approvals"]
                and "render_backend" not in self.state)
    def reset_render_choice(self):
        if self.steps["09-render-qa"]["gate"] == "render":
            self.state["approvals"]["render"] = "pending"
            self.state.pop("render_backend", None)
    def reset_render(self, stamp, reason):
        # A new render invalidates all downstream decisions and render outputs,
        # but keeps approved script, art, narration, motion and old files.
        for sid in ("09-render-qa", "10-package", "11-quality-check", "12-upload"):
            self.state["steps"][sid] = {"state": "pending", "updated": stamp}
        self.state["steps"]["09-render-qa"]["note"] = reason
        self.reset_render_choice()
        self.state["approvals"]["final"] = "pending"
        self.arts["artifacts"] = [a for a in self.arts["artifacts"] if a["type"] not in ("timestamps", "final_video")]
        jdump(self.dir / "artifacts.json", self.arts)
        self.save()
    def blockers(self, s):
        out = [f"dependency {d} not done" for d in s["deps"] if self.st(d)["state"] != "done"]
        if not self.gate_approved(s): out.append(f"owner approval '{s['gate']}' pending" + (" (choose internal or colab)" if s["gate"] == "render" else ""))
        out += [f"verified artifact '{k}' missing" for k in s.get("needs", []) if not self.ready(k)]
        return out
    def available(self):
        return [s for s in self.steps.values() if self.st(s["id"])["state"] == "pending" and not self.blockers(s)]
    def save(self):
        self.state["revision"] += 1
        jdump(self.dir / "state.json", self.state)
        write(self.dir / "STATUS.md", self.status())
    def status(self):
        a = self.state["approvals"]
        rows = [f"| {s['id']} | {s['agent']} | {self.st(s['id'])['state']} | {self.st(s['id']).get('updated','')} | {self.st(s['id']).get('note','')} |" for s in self.steps.values()]
        return "\n".join([f"# STATUS — {self.name}", "", "<!-- generated from state.json; do not edit -->", "",
            f"- Topic: {self.state.get('topic','')}", f"- Format: {self.state.get('format','short')}", f"- Target minutes: {self.state.get('minutes') or 'suggest'}", f"- Brief: {self.state.get('brief','')}",
            "- Approvals: " + " ".join(f"{g}={a.get(g,'pending')}" for g in self.wf["gates"] if g != "render" or self.steps["09-render-qa"]["gate"] == "render"),
            f"- Render backend: {self.state.get('render_backend', 'not recorded') if self.steps['09-render-qa']['gate'] else 'internal (clip)'}", f"- Revision: {self.state['revision']}", *[f"- Owner on {e['gate']}: {json.dumps(e['quote'], ensure_ascii=False)}" for e in self.state.get("approval_log", [])], "", "| Step | Agent | State | Updated | Note |", "|---|---|---|---|---|", *rows, ""])

def check_agent(s, agent):
    if (agent or "").strip().lower() not in [x.lower() for x in [s["agent"], *s["agent"].split("/")]]:
        raise Err(f'Please report to "{s["agent"]}" for that.')

def git_blob(p):
    b = p.read_bytes(); return hashlib.sha1(b"blob %d\0" % len(b) + b).hexdigest()

def duration_of(path):
    if shutil.which("ffprobe"):
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True)
        try: return round(float(r.stdout), 2)
        except ValueError: pass
    if str(path).lower().endswith(".wav"):
        with wave.open(str(path)) as w: return round(w.getnframes() / w.getframerate(), 2)
    return None

def section(text, title="Handoff"):
    i = max(text.rfind(f"## {title}"), text.rfind(f"**{title}:**"))
    return text[i:].strip() if i >= 0 else None

def context(r, sid):
    s = r.step(sid); R = r.root
    out = [f"# Task packet: {r.name} / {s['id']} ({s['agent']})", f"State revision {r.state['revision']}. Blockers: {'; '.join(r.blockers(s)) or 'none'}",
           f"Topic: {r.state.get('topic','')}\nBrief: {r.state.get('brief','')}\nApprovals: {json.dumps(r.state['approvals'])}\nRender backend: {r.state.get('render_backend', 'not recorded') if r.steps['09-render-qa']['gate'] else 'internal (clip)'}\nOwner words: {json.dumps(r.state.get('approval_log', []), ensure_ascii=False)}",
           (R / "AGENTS.md").read_text(encoding="utf-8"), f"## Format\n{r.wf['formats'][r.state.get('format', 'short')]['note']} Target minutes: {r.state.get('minutes') or 'not set'}.", f"## Deliverable ({s['report']})\n{s['done']}"]
    out.append((R / s["role_file"]).read_text(encoding="utf-8").strip())
    if r.st(s["id"]).get("note"): out.append("## Note\n" + r.st(s["id"])["note"])
    for spec in s["inputs"]:
        dep, _, mode = spec.partition(":")
        p = r.dir / r.step(dep)["report"]
        if not p.exists(): out.append(f"## From {dep}\n(missing report)"); continue
        t = p.read_text(encoding="utf-8")
        body = t if mode == "full" else section(t) or t
        out.append(f"## From {dep}\n{body.strip()}")
    arts = [a for a in r.arts["artifacts"]]
    if arts: out.append("## Artifacts\n" + "\n".join(f"- {a['type']} {a['file']} verified={a.get('verified',False)} duration={a.get('duration')} at {a.get('location')}" for a in arts))
    if s["skills"]:
        out.append("## Skills (load on demand; cache by SHA)\n" + "\n".join(f"- skills/{k}/SKILL.md {git_blob(R/'skills'/k/'SKILL.md')[:12]}" for k in s["skills"]))
    lessons = R / "memory" / "retention-lessons.md"
    if lessons.exists():
        hits = [l for l in lessons.read_text(encoding="utf-8").splitlines() if l.startswith("- ")][-5:]
        if hits: out.append("## Recent lessons\n" + "\n".join(hits))
    return "\n\n".join(out) + "\n"

def handoff(r):
    lines = [f'Done, go to {s["agent"]} for {s["role"]} (run {r.name}, step {s["id"]}).' for s in r.available()]
    if lines: return "\n".join(lines)
    for s in r.steps.values():
        if r.st(s["id"])["state"] == "pending" and s["gate"] and not r.gate_approved(s) and all(r.st(d)["state"] == "done" for d in s["deps"]):
            if s["id"] == "09-render-qa": return f'Done, go to {s["agent"]} for {s["role"]} (run {r.name}, step {s["id"]}). Owner must choose Internal Hardware or Google Colab before claim/render.'
            if s["id"] == "12-upload": return f'Done, go to {s["agent"]} for {s["role"]} (run {r.name}, step {s["id"]}). Final approval is asked there.'
            return f"Blocked / approval needed: {r.wf['gates'][s['gate']]}"
    pending = [f"{s['id']}: {', '.join(r.blockers(s))}" for s in r.steps.values() if r.st(s["id"])["state"] == "pending"]
    active = [f"{k}: {v['state']}" for k, v in r.state["steps"].items() if v["state"] in ("claimed", "blocked")]
    return "\n".join(active + pending) or ("Run complete." if r.state["approvals"].get("final") == "approved" else f"Blocked / approval needed: {r.wf['gates']['final']}")

def validate(root):
    root = Path(root); errors, warns = [], []
    wf = jload(root / "workflow.json"); ids = [s["id"] for s in wf["steps"]]; seen = set()
    for s in wf["steps"]:
        for d in s["deps"]:
            if d not in seen: errors.append(f"{s['id']}: dependency {d} must precede it")
        seen.add(s["id"])
        if not (root / s["role_file"]).exists(): errors.append(f"missing {s['role_file']}")
        for k in s["skills"]:
            if not (root / "skills" / k / "SKILL.md").exists(): errors.append(f"missing skill {k}")
        if s["gate"] and s["gate"] not in wf["gates"]: errors.append(f"{s['id']}: unknown gate")
    for f in sorted((root / "runs").glob("*/state.json")):
        r = Run(root, f.parent.name).load()
        if set(r.state["steps"]) != set(r.steps): errors.append(f"{r.name}: step set differs"); continue
        for sid, v in r.state["steps"].items():
            if v["state"] not in ("pending", "claimed", "done", "blocked"): errors.append(f"{r.name}: bad state {sid}")
            if v["state"] == "claimed" and r.steps[sid]["gate"] == "render" and not r.gate_approved(r.steps[sid]):
                errors.append(f"{r.name}: {sid} claimed without render approval")
            if v["state"] == "done":
                if not (r.dir / r.steps[sid]["report"]).exists(): errors.append(f"{r.name}: {sid} done without report")
                g = r.steps[sid]["gate"]
                if not r.gate_approved(r.steps[sid]) and not r.legacy_render(r.steps[sid]): errors.append(f"{r.name}: {sid} done without {g} approval")
                missing = [k for k in r.steps[sid].get("produces", []) if not r.ready(k)]
                if missing: warns.append(f"{r.name}: {sid} done but unverified: {', '.join(missing)}")
        if not (r.dir / "STATUS.md").exists() or (r.dir / "STATUS.md").read_text(encoding="utf-8") != r.status():
            warns.append(f"{r.name}: STATUS.md stale (run: workflow.py status --write)")
    for f in sorted(root.glob("runs/*/state.json")):  # agent lock: who started, who claimed
        st = jload(f); fmt = wf["formats"].get(st.get("format", "short"), {})
        over = {**fmt.get("steps", {})}; name = f.parent.name
        owner = {sid: s["agent"] for sid, s in Run(root, name).load().steps.items()}
        if st.get("started_by") != next(iter(owner.values())): errors.append(f"{name}: run must be started by {next(iter(owner.values()))}")
        for sid, v in st["steps"].items():
            if v["state"] in ("claimed", "done", "blocked") and sid in owner:
                a = str(v.get("agent", "")).lower()
                if a not in [n.lower() for n in [owner[sid], *owner[sid].split("/")]] and (a or v["state"] != "blocked"): errors.append(f"{name}: {sid} held by '{a}', belongs to {owner[sid]}")
    return errors, warns

def main(argv=None):
    p = argparse.ArgumentParser(prog="workflow.py", description=__doc__)
    p.add_argument("--root", default=str(Path(__file__).resolve().parents[1]))
    sub = p.add_subparsers(dest="cmd", required=True)
    cmds = {}
    for n in "init status next claim complete block approve validate context handoff release artifact finish reject reassign".split():
        c = cmds[n] = sub.add_parser(n)
        if n != "validate": c.add_argument("--run", required=True)
        if n in ("claim", "complete", "block", "context", "release", "reassign"): c.add_argument("--step", required=True)
        if n in ("claim", "complete", "block", "reassign"): c.add_argument("--agent", required=True)
        if n in ("claim", "complete", "block", "approve", "release", "reassign", "reject"): c.add_argument("--expect-revision", type=int)
        if n in ("approve", "release", "finish", "reject", "reassign"): c.add_argument("--owner-authorized", action="store_true")
    cmds["init"].add_argument("--format", default="short", choices=["short", "clip", "video"]); cmds["init"].add_argument("--minutes", type=float); cmds["init"].add_argument("--topic", default=""); cmds["init"].add_argument("--brief", default=""); cmds["init"].add_argument("--agent", default="")
    cmds["status"].add_argument("--write", action="store_true")
    cmds["approve"].add_argument("--gate", required=True)
    cmds["approve"].add_argument("--quote", default="", help="the owner's exact approval words")
    cmds["approve"].add_argument("--backend", choices=RENDER_BACKENDS, help="required for --gate render; internal hardware or Google Colab")
    cmds["complete"].add_argument("--report", help="file to install as the step report")
    cmds["complete"].add_argument("--note", default="")
    cmds["block"].add_argument("--reason", required=True)
    cmds["release"].add_argument("--force", action="store_true")
    cmds["reassign"].add_argument("--quote", required=True, help="the owner's exact approval words")
    cmds["reject"].add_argument("--reason", required=True)
    a = cmds["artifact"]; a.add_argument("action", choices=["add", "verify"]); a.add_argument("--agent", required=True); a.add_argument("--id", required=True)
    a.add_argument("--type"); a.add_argument("--file"); a.add_argument("--location"); a.add_argument("--source", default=""); a.add_argument("--license", default="")
    a.add_argument("--duration", type=float); a.add_argument("--path", help="local copy to verify"); a.add_argument("--by", default="")
    x = p.parse_args(argv)
    try:
        if x.cmd == "validate":
            e, w = validate(x.root)
            for d in sorted(Path(x.root).glob("runs/*/")):
                if not (d / "state.json").is_file(): continue
                st = json.loads((d / "state.json").read_text(encoding="utf-8")); q = Run(x.root, d.name); q.use(st.get("format", "short"))
                f = d / "artifacts.json"
                ok = {a["type"] for a in (json.loads(f.read_text(encoding="utf-8"))["artifacts"] if f.is_file() else []) if a.get("verified")}
                e += [f"{d.name}: {i} done but '{k}' not verified" for i, s in q.steps.items() if st["steps"].get(i, {}).get("state") == "done" for k in s.get("produces", []) if k not in ok]
            for m in w: print("WARN", m)
            for m in e: print("ERROR", m)
            print(f"{len(e)} errors, {len(w)} warnings"); return 1 if e else 0
        r = Run(x.root, x.run)
        if x.cmd == "init":
            if r.dir.exists(): raise Err("run exists")
            if x.minutes is not None and (x.format != "video" or not 0 < x.minutes <= 20): raise Err("--minutes is for video only, up to 20")
            r.use(x.format); first = next(iter(r.steps.values())); check_agent(first, x.agent)
            r.state = {"started_by": first["agent"], "format": x.format, "minutes": x.minutes, "version": r.wf["version"], "run": r.name, "topic": x.topic, "brief": x.brief, "revision": 0,
                       "approvals": {g: "pending" for g in r.wf["gates"] if g != "render" or x.format != "clip"}, "steps": {s: {"state": "pending"} for s in r.steps}}
            r.arts = {"artifacts": []}; jdump(r.dir / "artifacts.json", r.arts); r.save(); print(r.dir); return 0
        r.load()
        rev = getattr(x, "expect_revision", None)
        lock = r.dir / ".lock"
        mutating = x.cmd in ("claim", "complete", "block", "approve", "release", "artifact", "finish", "reject", "reassign")
        if mutating:
            try: os.close(os.open(lock, os.O_CREAT | os.O_EXCL))
            except FileExistsError: raise Err("run is locked by another process")
        try:
            if mutating: r.load()
            if rev is not None and rev != r.state["revision"]: raise Err(f"stale state: revision is {r.state['revision']}")
            stamp = now().isoformat()
            if x.cmd == "status":
                if x.write: write(r.dir / "STATUS.md", r.status())
                print(r.status())
            elif x.cmd in ("next", "handoff"): print(handoff(r))
            elif x.cmd == "context": print(context(r, x.step))
            elif x.cmd == "claim":
                s = r.step(x.step); check_agent(s, x.agent); v = r.st(s["id"])
                if v["state"] not in ("pending", "blocked"): raise Err(f"{s['id']} is {v['state']}")
                if r.blockers(s): raise Err("; ".join(r.blockers(s)))
                r.state["steps"][s["id"]] = {"state": "claimed", "agent": x.agent, "claimed_at": stamp, "updated": stamp}; r.save(); print("claimed", s["id"])
            elif x.cmd == "complete":
                s = r.step(x.step); check_agent(s, x.agent); v = r.st(s["id"])
                if v["state"] != "claimed": raise Err("claim the step first")
                miss = r.blockers(s) + [f"verified artifact '{k}' missing" for k in s.get("produces", []) if not r.ready(k)]
                if miss: raise Err("; ".join(miss))
                src = Path(x.report) if x.report else r.dir / s["report"]
                if not src.exists() or "## Handoff" not in src.read_text(encoding="utf-8"): raise Err("report missing or lacks '## Handoff'")
                if x.report: write(r.dir / s["report"], src.read_text(encoding="utf-8"))
                v.update(state="done", updated=stamp, note=x.note); r.save(); print(handoff(r))
            elif x.cmd == "block":
                s = r.step(x.step); check_agent(s, x.agent)
                if r.st(s["id"])["state"] == "done": raise Err("step already done")
                if s["id"] == "04-critic" and not r.st("03-script").get("note", "").startswith("Critic fail"):  # one revision
                    if r.blockers(s): raise Err("; ".join(r.blockers(s)))
                    r.state["steps"]["03-script"] = {"state": "pending", "updated": stamp, "note": "Critic fail: " + x.reason}
                    r.state["steps"][s["id"]] = {"state": "pending", "updated": stamp}
                    r.save(); print(handoff(r))
                elif s["id"] == "11-quality-check":  # fail: send back to render
                    if r.blockers(s): raise Err("; ".join(r.blockers(s)))
                    if r.st("12-upload")["state"] not in ("pending", "blocked"): raise Err(f"12-upload is {r.st('12-upload')['state']}")
                    r.reset_render(stamp, "QC fail: " + x.reason); print(handoff(r))
                else:
                    r.st(s["id"]).update(state="blocked", note=x.reason, updated=stamp); r.save()
            elif x.cmd == "reject":
                if not x.owner_authorized: raise Err("reject needs --owner-authorized")
                if r.st("11-quality-check")["state"] != "done": raise Err("11-quality-check not done")
                if r.st("12-upload")["state"] not in ("pending", "blocked"): raise Err(f"12-upload is {r.st('12-upload')['state']}")
                r.reset_render(stamp, "Owner requested rerender: " + x.reason); print(handoff(r))
            elif x.cmd == "finish":
                if not x.owner_authorized: raise Err("finish needs --owner-authorized")
                if r.state["approvals"].get("final") != "approved": raise Err("final approval pending")
                if r.st("12-upload")["state"] != "done": raise Err("upload step not done")
                shutil.rmtree(r.dir); print(f"Run {r.name} finished and cleared. Commit the deletion.")
            elif x.cmd == "approve":
                if not x.owner_authorized: raise Err("approval needs --owner-authorized (only on the owner's instruction)")
                if x.gate not in r.wf["gates"]: raise Err("unknown gate")
                if not x.quote.strip(): raise Err("approval needs --quote with the owner's exact words")
                if x.gate == "render":
                    if r.steps["09-render-qa"]["gate"] != "render": raise Err("clips always render internally; render gate not applicable")
                    if x.backend is None: raise Err("render approval requires --backend internal or colab")
                    if r.st("09-render-qa")["state"] not in ("pending", "blocked"): raise Err("select backend before claiming or rendering")
                elif x.backend is not None: raise Err("--backend is only for --gate render")
                prior = {"topic": "01-research", "storyline": "04-critic", "render": "08-motion", "final": "11-quality-check"}[x.gate]
                if prior not in r.steps: prior = "03-script"
                if r.st(prior)["state"] != "done": raise Err(f"{prior} not done")
                entry = {"gate": x.gate, "quote": x.quote.strip(), "at": stamp}
                if x.gate == "render":
                    r.state["render_backend"] = x.backend
                    entry["backend"] = x.backend
                r.state["approvals"][x.gate] = "approved"; r.state.setdefault("approval_log", []).append(entry); r.save(); print(handoff(r))
            elif x.cmd == "reassign":
                if not x.owner_authorized or not x.quote.strip(): raise Err("reassign needs owner authorization and exact quote")
                s = r.step(x.step); sid = s["id"]
                if r.st(sid)["state"] != "pending": raise Err("only pending steps may be reassigned; release a claim first")
                target = cover_agent(sid, x.agent)
                overrides = r.state.setdefault("agent_overrides", {})
                base = next(v for v in r.wf["steps"] if v["id"] == sid)
                fmt = r.wf["formats"][r.state.get("format", "short")]
                default = fmt.get("steps", {}).get(sid, {}).get("agent", base["agent"])
                if target == default: overrides.pop(sid, None)
                else: overrides[sid] = target
                r.state.setdefault("assignment_log", []).append({"step": sid, "from": s["agent"], "to": target, "quote": x.quote.strip(), "at": stamp})
                r.use(r.state.get("format", "short")); r.save(); print(handoff(r))
            elif x.cmd == "release":
                s = r.step(x.step); v = r.st(s["id"])
                if not x.owner_authorized: raise Err("release needs --owner-authorized")
                if v["state"] not in ("claimed", "blocked"): raise Err("nothing to release")
                if v["state"] == "claimed" and not x.force:
                    age = now() - dt.datetime.fromisoformat(v["claimed_at"])
                    if age < dt.timedelta(hours=r.wf["stale_claim_hours"]): raise Err("claim is not stale (use --force)")
                r.state["steps"][s["id"]] = {"state": "pending", "updated": stamp, "note": "released by owner"}; r.save()
            elif x.cmd == "artifact":
                hit = next((i for i in r.arts["artifacts"] if i["id"] == x.id), None)
                kind = hit["type"] if hit else x.type
                makers = [s for s in r.steps.values() if kind in s.get("produces", [])]
                allowed = makers + ([s for s in r.steps.values() if kind in s.get("needs", [])] if x.action == "verify" else [])
                if allowed and not any(x.agent.strip().lower() in [n.lower() for n in [s["agent"], *s["agent"].split("/")]] for s in allowed): check_agent(allowed[0], x.agent)
                if kind in ("timestamps", "final_video"):
                    render = r.steps["09-render-qa"]
                    if not r.gate_approved(render) and not r.legacy_render(render):
                        raise Err("owner must choose render backend before registering render outputs")
                if x.action == "add" and makers and all(r.st(s["id"])["state"] == "done" for s in makers): raise Err(f"{makers[0]['id']} already done")
                if x.action == "add":
                    if hit: raise Err("artifact id exists")
                    if not (x.type and x.file and x.location): raise Err("--type --file --location required")
                    r.arts["artifacts"].append(dict(id=x.id, type=x.type, file=x.file, location=x.location, size=None, sha256=None, duration=x.duration,
                        source=x.source, license=x.license, generated=True, stored=True, accessible=False, verified=False))
                else:
                    if not hit: raise Err("unknown artifact")
                    f = Path(x.path or "")
                    if not f.is_file() or not f.stat().st_size: raise Err("--path must be a non-empty local copy of the asset")
                    digest, dur = hashlib.sha256(f.read_bytes()).hexdigest(), duration_of(f)
                    if hit.get("sha256") and hit["sha256"] != digest: raise Err("checksum mismatch")
                    if hit.get("size") and hit["size"] != f.stat().st_size: raise Err("size mismatch")
                    if hit.get("duration") and dur and abs(hit["duration"] - dur) > 0.1: raise Err(f"duration mismatch: file is {dur}s")
                    if hit["type"] in ("narration", "final_video") and dur is None: raise Err("cannot measure duration; install ffprobe")
                    if hit["type"] == "timestamps":
                        data = json.loads(f.read_text(encoding="utf-8"))
                        words = data if isinstance(data, list) else data.get("words") or [w for g in data.get("segments", []) for w in g.get("words", [])]
                        nar = next((i for i in r.arts["artifacts"] if i["type"] == "narration" and i["verified"]), None)
                        if not words or not nar: raise Err("need word entries and a verified narration")
                        end = float(words[-1]["end"])
                        if not 0 <= nar["duration"] - end <= 3: raise Err(f"timestamps end {end}s, narration {nar['duration']}s")
                    hit.update(size=f.stat().st_size, sha256=digest, duration=dur or hit.get("duration"), accessible=True, verified=True, verified_by=x.by, verified_at=stamp)
                jdump(r.dir / "artifacts.json", r.arts); r.save(); print("ok", x.id)
        finally:
            if mutating: lock.unlink(missing_ok=True)
        return 0
    except (Err, json.JSONDecodeError, KeyError, ValueError) as e:
        print(e, file=sys.stderr); return 2

if __name__ == "__main__": sys.exit(main())
