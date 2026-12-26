"""Per-channel private journals. Never store credentials or commit these files."""

from collections import defaultdict
from datetime import datetime, timezone, timedelta
import json
import math
from pathlib import Path
import sqlite3
from statistics import mean
from scripts import workflow as wf
from .live import safe
from .packets import changes


def now():
    return datetime.now(timezone.utc)


def instant(value):
    t = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if not t.tzinfo:
        raise ValueError("timezone required")
    return t


def observed(row):
    if (
        not row.get("video")
        or not row.get("kind")
        or row.get("observed") is not True
        or not row.get("source")
        or type(row.get("sample")) is not int
        or row["sample"] < 1
        or instant(row["at"]) > now()
    ):
        raise ValueError("measured data, source, sample and observation time required")
    for k in ("outcome", "score"):
        if type(row[k]) not in (float, int) or not 0 <= row[k] <= 100:
            raise ValueError("score and observed outcome must be percentages")
    for p in row.get("curve", []):
        if not (0 <= p["position"] <= 1 and 0 <= p["pct"] <= 100):
            raise ValueError("invalid normalized retention point")
    return row


class Journal:
    def __init__(self, home, channel):
        self.channel = safe(channel)
        self.dir = Path(home).expanduser().resolve() / channel
        self.dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        if self.dir.is_symlink():
            raise ValueError("channel must be a private directory")
        self.db = sqlite3.connect(self.dir / "private.sqlite", timeout=8)
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS events(
          seq INTEGER PRIMARY KEY, kind TEXT, id TEXT, at TEXT, body TEXT,
          UNIQUE(kind,id));
        CREATE TABLE IF NOT EXISTS jobs(
          id TEXT PRIMARY KEY, status TEXT, at TEXT, body TEXT);
        """)

    def add(self, kind, data, key=None):
        if kind == "metric":
            observed(data)
        if kind == "experiment" and not (data.get("experiment") and data.get("hypothesis")):
            raise ValueError("experiment id and hypothesis required")
        if (
            kind == "usage"
            and "tokens" in data
            and data.get("source") not in ("estimated", "measured")
        ):
            raise ValueError("identify tokens as estimated or measured")
        if kind == "usage":
            for k in ("tokens", "seconds", "retries", "revisions", "interventions", "quality"):
                if k in data and (not math.isfinite(data[k]) or data[k] < 0):
                    raise ValueError("invalid usage")
            if data.get("quality", 0) > 100:
                raise ValueError("invalid quality")
        if kind == "publication":
            if instant(data["published"]) > now():
                raise ValueError("publication must have occurred")
            key = safe(data["video"])
        if kind == "decision" and not (data.get("choice") and data.get("reason")):
            raise ValueError("choice and reason required")
        body = json.dumps(data, ensure_ascii=False, allow_nan=False)
        with self.db:
            self.db.execute(
                "INSERT OR IGNORE INTO events(kind,id,at,body) VALUES(?,?,?,?)",
                (kind, key, now().isoformat(), body),
            )
            if (
                key
                and self.db.execute(
                    "SELECT body FROM events WHERE kind=? AND id=?", (kind, key)
                ).fetchone()[0]
                != body
            ):
                raise ValueError("id already used for different data")

    def rows(self, kind):
        return [
            json.loads(r[0])
            for r in self.db.execute("SELECT body FROM events WHERE kind=? ORDER BY seq", (kind,))
        ]

    def reserve_upload(self, run, checksum):
        """One local reservation per channel and final file, even after a restart."""
        key = wf.digest([self.channel, "upload", checksum])
        try:
            with self.db:
                self.db.execute(
                    "INSERT INTO events(kind,id,at,body) VALUES(?,?,?,?)",
                    ("upload_intent", key, now().isoformat(), json.dumps(dict(run=run, key=key))),
                )
        except sqlite3.IntegrityError:
            raise ValueError("upload already reserved, reconcile on the destination channel") from None
        return dict(reserved=key, uploaded=False)

    def once(self, key, task):
        """Reserve before the external effect. An ambiguous attempt requires reconciliation."""
        with self.db:
            made = self.db.execute(
                "INSERT OR IGNORE INTO jobs VALUES(?,?,?,?)",
                (key, "started", now().isoformat(), "{}"),
            ).rowcount
            if not made:
                status, body = self.db.execute(
                    "SELECT status,body FROM jobs WHERE id=?", (key,)
                ).fetchone()
                if status != "done":
                    raise ValueError("prior attempt unresolved, reconcile " + key)
                return json.loads(body)
        result = task()
        with self.db:
            self.db.execute(
                "UPDATE jobs SET status='done',body=? WHERE id=?",
                (json.dumps(result, allow_nan=False), key),
            )
        return result

    def review(self, run, gate):
        prior = [e for e in self.rows("review") if e["run"] == run.name and e["gate"] == gate]
        files = {
            k: run.state.get(k)
            for k in (
                "topic",
                "format",
                "minutes",
                "brief",
                "reference",
                "creative",
                "render_backend",
                "publication",
            )
        }
        for sid in run.approval_reports(gate):
            path = run.dir / run.step(sid)["report"]
            files[path.name] = path.read_text() if path.exists() else None
        if gate in ("render", "final"):
            for folder in ("art", "motion"):
                for p in (run.dir / folder).rglob("*"):
                    if p.is_file():
                        files[p.relative_to(run.dir).as_posix()] = wf.file_sha256(p)
            for a in run.arts["artifacts"]:
                files["artifact/" + a["id"]] = a
        record = dict(run=run.name, gate=gate, revision=run.state["revision"], files=files)
        self.add("review", record, wf.digest(record))
        return dict(
            revision=record["revision"],
            first=not prior,
            changes=changes(prior[-1]["files"] if prior else {}, files),
        )

    def metrics(self):
        combined = self.rows("metric")
        for report in self.rows("learning"):
            combined.extend(report["metrics"])
        # Repeated observations of one upload are not independent examples.
        latest = {}
        for row in sorted(combined, key=lambda r: instant(r["at"])):
            latest[(row["video"], row["kind"])] = row
        return list(latest.values())

    def style_report(self):
        """One observation per upload, metric and window. No scores as outcomes."""
        pubs = {r["video"]: r["controls"] for r in self.rows("publication") if r.get("controls")}
        rows = self.rows("metric") + [r for job in self.rows("learning") for r in job["metrics"]]
        groups = {}
        for video, controls in pubs.items():
            key = wf.digest(controls)
            group = groups.setdefault(key, dict(controls=controls, uploads=0, metrics={}))
            group["uploads"] += 1
        for row in sorted(rows, key=lambda r: instant(r["at"])):
            video = row["video"]
            if video not in pubs:
                continue
            metric = row["kind"] + " · " + str(row.get("hours", "unspecified")) + "h"
            groups[wf.digest(pubs[video])]["metrics"].setdefault(metric, {})[video] = row["outcome"]
        for group in groups.values():
            group["metrics"] = {k: dict(videos=len(v), meanPct=round(mean(v.values()), 2))
                                for k, v in group["metrics"].items()}
        return list(groups.values())

    def library(self):
        rows = self.rows("style_library")
        return dict(revision=len(rows), library=rows[-1] if rows else dict(versions=[], favorite=""))

    def save_library(self, model, revision):
        if revision != self.library()["revision"]:
            raise ValueError("Library changed. Refresh before saving.")
        self.add("style_library", model, str(revision + 1))
        return self.library()

    def due(self, at=None):
        at = at or now()
        done = {(e["video"], e["hours"]) for e in self.rows("learning")}
        for pub in self.rows("publication"):
            for hours in (24, 168, 672):
                end = instant(pub["published"]) + timedelta(hours=hours)
                if end <= at and (pub["video"], hours) not in done:
                    yield dict(
                        video=pub["video"], hours=hours, start=pub["published"], end=end.isoformat()
                    )

    def learn(self, fetch):
        reports = []
        for job in list(self.due()):
            rows = [observed(r) for r in fetch(job)]
            if not rows or any(
                r["video"] != job["video"]
                or instant(r["at"]) < instant(job["end"])
                or r.get("hours") != job["hours"]
                for r in rows
            ):
                raise ValueError("missing or mismatched analytics window")
            report = dict(
                **job,
                metrics=rows,
                differences=[
                    dict(kind=r["kind"], points=round(r["outcome"] - r["score"], 2)) for r in rows
                ],
            )
            self.add("learning", report, wf.digest(job))
            reports.append(report)
        return reports

    def stats(self):
        groups = defaultdict(list)
        for row in self.rows("usage"):
            for k in ("step", "agent", "model", "run", "video"):
                if row.get(k):
                    groups[k, row[k]].append(row)
        stats = []
        for (field, name), rows in groups.items():
            summary = dict(group=field, name=name, records=len(rows))
            for k in ("seconds", "retries", "revisions", "interventions", "quality"):
                values = [r[k] for r in rows if k in r]
                if values:
                    summary[k] = round(mean(values) if k == "quality" else sum(values), 2)
            for source in ("estimated", "measured"):
                summary[source] = sum(r.get("tokens", 0) for r in rows if r.get("source") == source)
            stats.append(summary)
        return sorted(stats, key=lambda x: -x.get("seconds", 0))

    def experiments(self):
        groups = defaultdict(list)
        for r in self.metrics():
            if r.get("experiment") and r.get("variant"):
                groups[r["experiment"], r["kind"], r["variant"]].append(r)
        return [
            dict(
                experiment=k[0],
                metric=k[1],
                variant=k[2],
                videos=len(rows),
                mean=round(mean(r["outcome"] for r in rows), 2),
                sample=sum(r["sample"] for r in rows),
                interpretation="observational",
            )
            for k, rows in groups.items()
        ]
