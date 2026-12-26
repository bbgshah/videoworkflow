"""Run with python3 -m pidailey COMMAND. See docs/production-tools.md."""

import argparse
from pathlib import Path
import json
import subprocess
import sys
import time
from scripts import workflow as wf
from . import desk, editorial, media, operations, packets, render
from .live import Composio, Git, Session
from .store import Journal

RECORDS = ("usage", "metric", "experiment", "publication", "decision", "style")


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
            usage=j.stats(),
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
    if t == "record":
        with session.snapshot(a.run) as run:
            if run.st("12-upload")["state"] != "done" or not run.gate_approved(run.step("12")):
                raise ValueError("Require a completed upload with current final approval")
            data["run"] = a.run
            if run.state.get("creative"):
                data["controls"] = wf.plan_controls(run.state["creative"])
            j.add("publication", data)
            return {"recorded": "publication"}
    if t == "desk":
        with desk.server(j, session, a.run, a.port) as http:
            print(http.url, flush=True)
            http.serve_forever()
    if t == "tick":
        result = {}
        if "analytics" in cfg.get("adapters", {}) or "analytics_export" in cfg:
            result["learning"] = j.learn(lambda job: operations.adapter(cfg, "analytics", job))
        if not cfg.get("dispatch_steps"):
            return result
        for name in [a.run] if a.run else cfg.get("runs", []):
            result[name] = operations.dispatch(session, j, cfg, name, execute=True)
        return result
    if t == "status" and a.brief:
        return session.brief(a.run)
    if t == "prepare":
        def check_step(current, step):
            def probe(item):
                return operations.adapter(cfg, "artifact", {"run": a.run, "artifact": item})

            health = operations.check_health(current, probe, kinds=step.get("needs", []))
            return operations.preflight(current, a.step, cfg, operations.discover(cfg), health, j.dir)

        connected = "workers" in cfg or "capabilities" in cfg.get("adapters", {})
        start = time.monotonic()
        run = session.prepare(
            a.run,
            a.step,
            a.agent,
            known=a.known_policy,
            preflight=check_step if connected else None,
            budget=a.budget or cfg.get("budgets", {}).get(a.step, 6000),
        )
        j.add(
            "usage",
            dict(
                run=a.run,
                step=run["step"],
                agent=run["agent"],
                source="estimated",
                tokens=run["budget"]["estimated_tokens"],
                seconds=time.monotonic() - start,
            ),
        )
        return run
    if t in ("claim", "complete"):
        return session.transact(
            a.run,
            a.step,
            a.agent,
            a.revision,
            a.head,
            report=getattr(a, "report", None),
            artifacts=wf.jload(a.artifacts) if getattr(a, "artifacts", None) else [],
        )
    if t == "dispatch":
        return operations.dispatch(session, j, cfg, a.run, a.execute)
    if t == "render":

        def check():
            with session.snapshot(a.run, "09") as run:
                s = run.step("09")
                wf.check_agent(s, "Muse")
                if (
                    run.head != a.head
                    or run.state["revision"] != a.revision
                    or run.st(s["id"])["state"] != "claimed"
                    or run.blockers(s)
                ):
                    raise ValueError("requires a current, approved, claimed render")
                if run.state.get("render_backend", "internal") != cfg.get("backend"):
                    raise ValueError("use the selected backend")
                if run.state.get("creative"):
                    cfg["creative"] = run.state["creative"]
                    cfg["art_plan_digest"] = wf.file_sha256(run.dir / "art/plan.json")
                return run.state["format"]

        fmt = check()
        return render.render(
            data["scenes"],
            j.dir / "renders" / a.run,
            cfg,
            fmt,
            check,
            data.get("output"),
            data.get("audio"),
        )
    with session.snapshot(a.run, a.step if t == "preflight" else None) as run:
        if t == "reserve-upload":
            s = run.step("12")
            wf.check_agent(s, a.agent)
            if (not run.modern() or run.head != a.head or run.state["revision"] != a.revision
                    or run.st(s["id"])["state"] != "claimed" or run.blockers(s)
                    or operations.timeline(run)["changed"]):
                raise ValueError("verified final approval and current upload claim required")
            video = next(x for x in run.arts["artifacts"] if x["type"]=="final_video")
            return j.reserve_upload(run.name, video["sha256"])
        if t == "status":
            return dict(head=run.head, **operations.timeline(run))
        if t == "impact":
            return packets.impact(run, a.changed)
        if t == "review":
            return j.review(run, a.gate)
        if t in ("resume", "checkpoint"):
            s = run.step(a.step)
            wf.check_agent(s, a.agent)
            claim = run.st(s["id"])
            if claim["state"] != "claimed" or run.blockers(s):
                raise ValueError("no valid active claim")
            stamp = dict(
                run=a.run,
                step=s["id"],
                claim=claim["claimed_at"],
                revision=run.state["revision"],
                head=run.head,
            )
            if t == "checkpoint":
                if run.head != a.head or stamp["revision"] != a.revision:
                    raise ValueError("stale checkpoint")
                files = {str(Path(p).resolve()): wf.file_sha256(p) for p in data["outputs"]}
                if not files or not data.get("next"):
                    raise ValueError("checkpoint requires outputs and next operation")
                j.add("checkpoint", dict(**stamp, outputs=files, next=data["next"]))
                return stamp
            for row in reversed(j.rows("checkpoint")):
                if all(row[k] == v for k, v in stamp.items()) and all(
                    Path(path).is_file() and wf.file_sha256(path) == sha
                    for path, sha in row["outputs"].items()
                ):
                    return row
            raise ValueError("no intact checkpoint for current claim and revision")
        health = operations.check_health(
            run, lambda item: operations.adapter(cfg, "artifact", {"run": a.run, "artifact": item}),
            kinds=None if t == "health" else run.step(a.step).get("needs", []),
        )
        if t == "health":
            return health
        return operations.preflight(run, a.step, cfg, operations.discover(cfg), health, j.dir)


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
