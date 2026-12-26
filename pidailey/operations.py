"""Local provider adapters are explicitly configured by the operator, never by reports."""

import json
import math
from pathlib import Path
import shutil
import subprocess
from scripts import workflow as wf
from .store import instant, now
from .packets import impact


def adapter(profile, name, request):
    if name == "analytics" and "analytics_export" in profile:
        data = wf.jload(Path(profile["analytics_export"]))
        if data["channel"] != profile["channel"]:
            raise ValueError("analytics channel mismatch")
        return [
            r
            for r in data["metrics"]
            if r["video"] == request["video"] and r["hours"] == request["hours"]
        ]
    if name == "artifact" and "synced_artifacts" in profile:
        a = request["artifact"]
        root = Path(profile["synced_artifacts"]).resolve(strict=True)
        run_folder = (root / request["run"]).resolve(strict=True)
        p = (run_folder / a["file"]).resolve(strict=True)
        if (
            not run_folder.is_relative_to(root)
            or not p.is_relative_to(run_folder)
            or not p.is_file()
        ):
            raise ValueError("outside synced folder")
        return dict(accessible=True, scope="local mirror", size=p.stat().st_size, sha256=wf.file_sha256(p))
    if name == "capabilities" and "workers" in profile:
        rows = []
        for agent in profile["workers"]:
            response = adapter(profile, "worker." + agent, {"action": "probe", "agent": agent})
            if response.get("agent") != agent:
                raise ValueError("wrong worker")
            rows.append(response)
        return rows
    if name == "enqueue" and "workers" in profile:
        return adapter(profile, "worker." + request["agent"], request)
    argv = profile["adapters"][name]
    if not isinstance(argv, list) or not argv or not Path(argv[0]).is_absolute():
        raise ValueError("configure an absolute executable and arguments")
    result = subprocess.run(
        argv,
        input=json.dumps(dict(request, channel=profile["channel"])),
        capture_output=True,
        text=True,
        check=True,
        timeout=90,
    )
    data = json.loads(result.stdout)
    if data["channel"] != profile["channel"]:
        raise ValueError("wrong channel")
    return data["result"]


def check_health(run, probe, *, kinds=None):
    rows = []
    for a in run.arts["artifacts"]:
        if kinds is not None and a["type"] not in kinds:
            continue
        obs = {}
        try:
            obs = probe(a)
            if obs.get("accessible") is not True:
                status = "inaccessible"
            elif obs.get("expires") and instant(obs["expires"]) <= now():
                status = "expired"
            elif not a.get("verified") or not a.get("sha256") or not obs.get("sha256"):
                status = "unverified"
            elif obs["sha256"] != a["sha256"] or obs.get("size") != a["size"]:
                status = "changed"
            else:
                status = "ok"
        except (OSError, ValueError, KeyError, subprocess.SubprocessError):
            status = "unavailable"
        rows.append(dict(id=a["id"], type=a["type"], status=status, scope=obs.get("scope", "provider")))
    return rows


def available_units(value):
    """Require real finite positive provider execution units, not token estimates."""
    return type(value) in (int, float) and value > 0 and (
        type(value) is int or math.isfinite(value)
    )


def discover(profile):
    rows = adapter(profile, "capabilities", {"action": "probe"})
    return [
        r
        for r in rows
        if r.get("connected") is True
        and r.get("authorized") is True
        and 0 <= (now() - instant(r["at"])).total_seconds() <= 300
        and available_units(r.get("remaining"))
        and type(r.get("cost_usd")) in (int, float)
        and r["cost_usd"] == 0
    ]


def preflight(run, sid, profile, providers, health, directory):
    s = run.step(sid)
    cfg = profile.get("steps", {}).get(s["id"], {})
    errors = list(run.blockers(s))
    if run.st(s["id"])["state"] not in ("pending", "claimed"):
        errors.append("not pending or claimed")
    if shutil.disk_usage(directory).free < cfg.get("min_bytes", 64 * 1024 * 1024):
        errors.append("storage")
    for exe in cfg.get("local_tools", []):
        if not shutil.which(exe):
            errors.append("missing " + exe)
    for key in s.get("needs", []):
        if not any(a["type"] == key and a["status"] == "ok" and a.get("scope") != "local mirror" for a in health):
            errors.append("recheck " + key)
    level = cfg.get(
        "level",
        "reasoning"
        if s["id"][:2] in {"01", "02", "03", "04", "05", "06", "08", "11"}
        else "standard",
    )
    candidates = [
        p
        for p in providers
        if s["id"] in p["steps"]
        and set(cfg.get("tools", [])) <= set(p["tools"])
        and available_units(p.get("remaining"))
        and p["remaining"] >= cfg.get("units", 1)
    ]
    matching = [
        p
        for p in candidates
        if p["agent"] == s["agent"] and (level == "standard" or p["level"] == "reasoning")
    ]
    matching.sort(key=lambda p: p["level"] != level)
    if not matching:
        errors.append("no authorized available zero-cost route")
    covers = sorted(
        {
            p["agent"]
            for p in candidates
            if p["agent"] in wf.COVER.get(s["id"], ()) and p["agent"] != s["agent"]
        }
    )
    return dict(
        errors=errors,
        model=matching[0]["model"] if matching else None,
        eligible_cover_for_owner_review=covers,
    )


def timeline(run):
    rows = []
    for row in run.inspect()["steps"]:
        step = run.st(row["step"])
        if step.get("claimed_at"):
            start = instant(step["claimed_at"])
            end = (
                instant(step["updated"])
                if step.get("updated") and step["state"] != "claimed"
                else now()
            )
            row["seconds"] = round(max(0, (end - start).total_seconds()))
        rows.append(row)
    changed = [
        sid
        for sid, s in run.steps.items()
        if run.st(sid).get("report_sha256")
        and (
            not (run.dir / s["report"]).exists()
            or wf.file_sha256(run.dir / s["report"]) != run.st(sid)["report_sha256"]
        )
    ]
    return dict(
        run=run.name,
        revision=run.state["revision"],
        steps=rows,
        ready=[s["id"] for s in run.available()],
        changed=changed,
        affected=impact(run, changed),
        completed=sum(r["state"] in ("done", "skipped") for r in rows),
    )


def dispatch(session, journal, profile, name, execute=False):
    """Start independent ready jobs in the connected queue. Queue workers must recheck on dequeue."""
    if profile["channel"] != journal.channel:
        raise ValueError("channel mismatch")
    providers = discover(profile)
    with session.snapshot(name) as run:
        if timeline(run)["changed"]:
            raise ValueError("modified evidence, review impact")
        ready = run.available()
        health = check_health(
            run, lambda a: adapter(profile, "artifact", {"run": name, "artifact": a}),
            kinds={kind for step in ready for kind in step.get("needs", [])},
        )
        results = []
        for s in ready:
            sid = s["id"]
            check = preflight(run, sid, profile, providers, health, journal.dir)
            result = dict(step=sid, agent=s["agent"], **check)
            results.append(result)
            # Upload always requires a human handoff. The render card is shown by Muse first.
            if sid == "12-upload" or sid not in profile.get("dispatch_steps", []):
                result["errors"].append("manual handoff")
            if not execute or check["errors"]:
                continue
            if session.source.current() != run.head:
                raise ValueError("refresh before scheduling")
            key = wf.digest(
                [
                    journal.channel,
                    name,
                    sid,
                    run.state["revision"],
                    run.tree["runs/" + name + "/state.json"],
                ]
            )
            payload = dict(
                action="enqueue",
                key=key,
                run=name,
                step=sid,
                agent=s["agent"],
                model=check["model"],
                head=run.head,
                revision=run.state["revision"],
                require_fresh_claim=True,
                allow_paid=False,
                allow_upload=False,
            )

            def submit():
                receipt = adapter(profile, "enqueue", payload)
                if receipt.get("accepted") is not True or receipt.get("key") != key:
                    raise ValueError("unconfirmed queue request")
                return receipt

            result["receipt"] = journal.once(key, submit)
        return results
