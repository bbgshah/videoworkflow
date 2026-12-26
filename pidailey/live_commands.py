"""Live run commands. All actions use the already configured exact-snapshot session."""

from pathlib import Path
from scripts import workflow as wf
from . import desk, operations, packets, render


def execute_live(a, session, j, cfg, data):
    t = a.task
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
        return session.prepare(
            a.run,
            a.step,
            a.agent,
            known=a.known_policy,
            preflight=check_step if connected else None,
            budget=a.budget or cfg.get("budgets", {}).get(a.step, 6000),
        )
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

