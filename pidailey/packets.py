"""Small task packets, reversible summaries and dependency analysis."""

import difflib
import json
import re
from scripts import workflow as wf


def tokens(text):
    """Portable byte-based estimate only. Use provider counters for billing."""
    return (len(text.encode()) + 3) // 4


def sections(text, query):
    terms = set(re.findall(r"[a-z]{4,}", query.lower()))
    blocks = re.split(r"(?m)(?=^#{1,4} )", text)
    selected, omitted = [], []
    for block in filter(str.strip, blocks):
        title = block.splitlines()[0]
        mandatory = re.search(
            r"\b(must|never|required|always|gate|rules|safety|rights|license|scoring|before)\b",
            block,
            re.I,
        )
        if (
            mandatory
            or title.startswith("# ")
            or not title.startswith("#")
            or terms.intersection(re.findall(r"[a-z]{4,}", title.lower()))
        ):
            selected.append(block)
        else:
            omitted.append(title)
    return "".join(selected), omitted


def handoff(path, relative, full=False):
    text = path.read_text(encoding="utf-8")
    body = wf.section(text)
    decisions = []
    for line in text.splitlines():
        match = re.match(r"^- Decision: (.+?) \| Reason: (.+)$", line)
        if match:
            decisions.append(dict(choice=match[1], reason=match[2]))
    return dict(
        source=relative,
        sha256=wf.file_sha256(path),
        mode="full" if full or not body else "handoff",
        text=text if full or not body else body.strip(),
        decisions=decisions,
    )


def packet(run, sid, budget=6000, known=None):
    step = run.step(sid)
    plan = wf.context_files(run, sid)
    root = run.root
    # Use the controller for blockers, approval evidence, role, format and presets.
    # Keep full inputs intact and replace only the artifact and skill listings.
    visible = {
        **run.arts,
        "artifacts": [
            a
            for a in run.arts["artifacts"]
            if a["type"] in step.get("needs", []) + step.get("produces", [])
            or step["id"] in ("11-quality-check", "12-upload")
            or (step["id"] == "10-package" and a["type"] in ("thumbnail", "final_video"))
        ],
    }
    import copy

    scoped = copy.copy(run)
    scoped.arts = visible
    # Gate hashes must always be computed against the original registry.
    scoped.blockers = run.blockers
    base = wf.context(scoped, sid, known)
    card = (root / plan["instructions"][1]).read_text()
    common = re.split(r"(?m)^## (?:Short|Clip|Video) \(", card, 1)[0]
    bundle = dict(
        step=step["id"],
        agent=step["agent"],
        revision=plan["revision"],
        status=run.st(step["id"])["state"],
        packet=base,
        common=common,
        handoffs=[],
        skills={},
        sources=plan["inputs"],
    )
    for name, mode in plan["inputs"].items():
        p = root / name
        if p.is_file():
            info = handoff(p, name, mode == "full")
            # Text already in the packet. Keep machine-readable proof and decisions.
            info.pop("text")
            bundle["handoffs"].append(info)
    for name in plan["skills"]:
        p = root / name
        body, omitted = sections(p.read_text(), step["role"] + " " + step["done"])
        bundle["skills"][name] = dict(blob=wf.git_blob(p), text=body, other_sections=omitted)
    size = tokens(json.dumps(bundle, ensure_ascii=False))
    bundle["budget"] = {
        "estimated_tokens": size,
        "target": budget,
        "over_by": max(0, size - budget),
        "truncated": False,
    }
    return bundle


def impact(run, changed):
    """Follow actual data and approval evidence as well as control edges."""
    affected = {run.step(x)["id"] for x in changed}
    while True:
        before = affected.copy()
        for sid, step in run.steps.items():
            inputs = set(step["deps"]) | {i.split(":")[0] for i in step["inputs"]}
            if step["gate"]:
                inputs.update(run.approval_reports(step["gate"]))
            if inputs & affected and run.st(sid)["state"] != "skipped":
                affected.add(sid)
        if before == affected:
            break
    return dict(
        steps=[s for s in run.steps if s in affected],
        approvals=[
            g for g in run.state["approvals"] if affected.intersection(run.approval_reports(g))
        ],
        artifacts=sorted({k for s in affected for k in run.steps[s].get("produces", [])}),
    )


def changes(old, new):
    """Compare exact review inputs, including binary identities."""
    out = {}
    for name in sorted(set(old) | set(new)):
        a, b = old.get(name), new.get(name)
        if a == b:
            continue
        out[name] = {"before": wf.digest(a), "after": wf.digest(b)}
        def lines(value):
            if value is None:
                return []
            if isinstance(value, str):
                return value.splitlines()
            return json.dumps(value, sort_keys=True, indent=2).splitlines()
        out[name]["diff"] = "\n".join(difflib.unified_diff(
            lines(a), lines(b), "reviewed", "current", lineterm=""))
    return out


def lint(root):
    from scripts import cards

    cfg = wf.jload(root / "workflow.json")
    issues = []
    rules = {}
    for name in cards.AGENTS:
        path = root / "agents" / (name + ".md")
        if path.read_text() != cards.card(cfg, name):
            issues.append(f"{path.name} diverges from generator")
    for step in cfg["steps"]:
        title = (root / step["role_file"]).read_text().splitlines()[0]
        if step["id"] not in title:
            issues.append(f"check role heading {title}")
    for p in [root / "AGENTS.md", *root.glob("roles/*.md"), *root.glob("skills/*/SKILL.md")]:
        for n, line in enumerate(p.read_text().splitlines(), 1):
            for m in re.finditer(r"\b(must not|must|never|always) ([^.;\n]+)", line.lower()):
                action = " ".join(m[2].split())
                key = (action, m[1] in ("must not", "never"))
                src = f"{p.relative_to(root)}:{n}"
                if (action, not key[1]) in rules:
                    issues.append(f"possible conflict {rules[action, not key[1]]} and {src}")
                if key in rules and len(action) > 45:
                    issues.append(f"duplicate {rules[key]} and {src}")
                rules[key] = src
    return issues
