#!/usr/bin/env python3
"""Record real performance of a published video and report calibration status.
    memory.py record --run R --source "Studio export <date>" --duration 45 --metrics '{"viewed_pct":70,"avg_pct_viewed":82}' [--scores '{"title":71,"hook":64}'] [--lesson "..."] [--traffic shorts_feed] [--audience "..."]
    memory.py status"""
import argparse, json, sys
from pathlib import Path
M = Path(__file__).resolve().parents[1] / "memory"
METRICS = {"views", "viewed_pct", "early_retention_pct", "avg_pct_viewed", "avg_view_duration_s", "completion_pct", "replay_pct", "ctr_pct"}
MIN_N = 20

def main(argv=None, base=M):
    p = argparse.ArgumentParser(description=__doc__); p.add_argument("cmd", choices=["record", "status"])
    for n in ("run", "source", "metrics", "lesson", "traffic", "audience"): p.add_argument("--" + n)
    p.add_argument("--scores", default="{}"); p.add_argument("--duration", type=float)
    a = p.parse_args(argv); f = base / "benchmarks.json"
    d = json.loads(f.read_text()) if f.exists() else {"videos": []}
    if a.cmd == "record":
        if not (a.run and a.source and a.metrics and a.duration): p.error("--run --source --metrics --duration required")
        m, sc = json.loads(a.metrics), json.loads(a.scores)
        if not m or set(m) - METRICS: p.error(f"metrics must be among {sorted(METRICS)}")
        d["videos"] = [v for v in d["videos"] if v["run"] != a.run] + [{"run": a.run, "source": a.source, "duration_s": a.duration, "traffic": a.traffic, "audience": a.audience, "metrics": m, "heuristic_scores": sc}]
        base.mkdir(exist_ok=True)
        if a.lesson:
            with open(base / "retention-lessons.md", "a", encoding="utf-8") as h: h.write(f"- {a.lesson} (run {a.run}, n=1, source: {a.source})\n")
    n = len(d["videos"])
    d["calibration"] = {"status": "pending" if n < MIN_N else "ready for review (not validated)", "sample_size": n, "minimum": MIN_N,
                        "note": "Compare only within similar duration and traffic source."}
    if a.cmd == "record": f.write_text(json.dumps(d, indent=1) + "\n")
    print(json.dumps(d["calibration"])); return 0

if __name__ == "__main__": sys.exit(main())
