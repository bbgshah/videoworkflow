"""Run with python3 -m pidailey COMMAND. See docs/production-tools.md."""

import argparse
from pathlib import Path
import json
import subprocess
import sys
from scripts import workflow as wf
from . import desk, editorial, media, operations, packets
from .live_commands import execute_live
from .live import Composio, Git, Session
from .store import Journal

RECORDS = ("metric", "experiment", "publication", "decision", "style")


def parser():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--home", type=Path, default=Path.home() / ".pidailey")
    p.add_argument("--channel", default="default")
    sub = p.add_subparsers(dest="task", required=True)
    for name in (
        "prepare status impact review claim complete dispatch preflight health tick "
        "blueprint activate record report editorial media render learn desk lint resume checkpoint reserve-upload"
    ).split():
        c = sub.add_parser(name)
        if name in {
            "prepare",
            "status",
            "impact",
            "review",
            "claim",
            "complete",
            "dispatch",
            "preflight",
            "health",
            "desk",
            "render",
            "tick",
            "checkpoint",
            "resume",
            "reserve-upload",
        }:
            c.add_argument("--run", required=name not in ("desk", "tick"))
        if name in ("prepare", "claim", "complete", "preflight", "resume", "checkpoint"):
            c.add_argument("--step", required=True)
        if name in ("prepare", "claim", "complete", "checkpoint", "resume", "reserve-upload"):
            c.add_argument("--agent", required=True)
        if name in ("claim", "complete", "checkpoint", "render", "reserve-upload"):
            c.add_argument("--revision", required=True, type=int)
            c.add_argument("--head", required=True)
        if name in (
            "record",
            "editorial",
            "media",
            "render",
            "blueprint",
            "activate",
            "checkpoint",
        ):
            c.add_argument("--input", required=True, type=Path)
        if name == "record":
            c.add_argument("--run", help="Bind a publication to the verified upload's visual controls")
        if name == "status":
            c.add_argument("--brief", action="store_true", help="recorded progress only, no readiness checks")
        if name == "prepare":
            c.add_argument("--known-policy")
            c.add_argument("--budget", type=int)
        if name == "impact":
            c.add_argument("--changed", required=True, nargs="+")
        if name == "review":
            c.add_argument(
                "--gate", choices=("topic", "storyline", "render", "final"), required=True
            )
        if name == "complete":
            c.add_argument("--report", required=True, type=Path)
            c.add_argument("--artifacts", type=Path)
        if name == "activate":
            c.add_argument("--owner-confirmed-digest", required=True)
        if name == "desk":
            c.add_argument("--port", type=int, default=0)
        if name == "dispatch":
            c.add_argument("--execute", action="store_true")
        if name == "record":
            c.add_argument("--kind", choices=RECORDS, required=True)
        if name == "report":
            c.add_argument("--entries", choices=RECORDS + ("learning", "script_review", "review"))
    return p


def execute(a):
    if a.task == "lint":
        return packets.lint(desk.ROOT)
    data = wf.jload(a.input) if hasattr(a, "input") else {}
    if a.task == "blueprint":
        return desk.proposal(data)
    if a.task == "activate":
        return desk.activate(data, a.owner_confirmed_digest)
    if a.home.expanduser().resolve().is_relative_to(desk.ROOT):
        raise ValueError("store channel data outside the repository")
    j = Journal(a.home, a.channel)
    config = j.dir / "profile.json"
    cfg = wf.jload(config, {"channel": a.channel})
    if cfg.get("channel") != a.channel:
        raise ValueError("channel mismatch")
    t = a.task
    if t == "record" and a.run and a.kind != "publication":
        raise ValueError("--run only applies to publication records")
    if t == "record" and not a.run:
        if a.kind == "style" and (
            not data.get("name")
            or not data.get("controls")
            or data.get("rights") not in ("original", "authorized")
        ):
            raise ValueError("style name, controls and rights required")
        j.add(a.kind, data)
        return {"recorded": a.kind}
    if t == "report":
        if a.entries:
            return j.rows(a.entries)
        return dict(
            styles=j.style_report(),
            experiments=j.experiments(),
            due=list(j.due()),
            unresolved=[r[0] for r in j.db.execute("SELECT id FROM jobs WHERE status='started'")],
        )
    if t == "editorial":
        return editorial.evaluate(data, j.metrics(), j.rows("publication"))
    if t == "media":
        return media.review(data, j.dir / "previews" / wf.digest(data))
    if t == "learn":
        return j.learn(lambda job: operations.adapter(cfg, "analytics", job))
    repo = Path(cfg.get("repo", desk.ROOT)).expanduser().resolve()
    source = Git(repo)
    if "composio" in cfg.get("adapters", {}):

        def batch(calls):
            return operations.adapter(
                cfg,
                "composio",
                dict(
                    tools=[
                        dict(
                            tool_slug=slug,
                            arguments=dict(owner="pidailey", repo="videoworkflow", **params),
                        )
                        for slug, params in calls
                    ]
                ),
            )

        source = Composio(batch)
    session = Session(source, j.dir / "cache")
    requested = getattr(a, "run", None)
    if (
        requested
        and (a.channel != "default" or "runs" in cfg)
        and requested not in cfg.get("runs", [])
    ):
        raise ValueError("unassigned channel run")
    for other in j.dir.parent.glob("*/profile.json"):
        if other.parent == j.dir:
            continue
        other_cfg = wf.jload(other)
        if Path(other_cfg.get("repo", desk.ROOT)).expanduser().resolve() == repo:
            check_runs = {requested} if requested else set(cfg.get("runs", []))
            if check_runs.intersection(other_cfg.get("runs", [])):
                raise ValueError("run belongs to another channel")
    return execute_live(a, session, j, cfg, data)


if __name__ == "__main__":
    try:
        print(
            json.dumps(
                execute(parser().parse_args()), ensure_ascii=False, indent=2, allow_nan=False
            )
        )
    except (ValueError, TypeError, KeyError, OSError, wf.Err, subprocess.SubprocessError) as exc:
        print(
            "Failed:",
            str(exc)
            if not isinstance(exc, subprocess.SubprocessError)
            else "provider or Git command failed, check configuration",
            file=sys.stderr,
        )
        sys.exit(2)
