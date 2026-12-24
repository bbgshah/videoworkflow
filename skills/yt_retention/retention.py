#!/usr/bin/env python3
"""retention.py - find leaks in an audience-retention export (CSV: position, % watching).

    python3 retention.py r.csv --duration 45 [--axis percent|seconds] [--transcript t.srt] [--viewed-pct 70] [--json]
"""
import argparse, csv, json, os, re, sys

def number(c):
    c = c.strip().replace("%", "")
    if re.fullmatch(r"\d+(:\d{1,2}){1,2}", c):
        v = 0
        for x in c.split(":"): v = v * 60 + int(x)
        return float(v)
    if re.fullmatch(r"-?\d+,\d+", c): c = c.replace(",", ".")
    try: return float(c)
    except ValueError: return None

def load_csv(path):
    rows, header, skipped = [], "", 0
    with open(path, newline="", encoding="utf-8-sig", errors="replace") as fh:
        for r in csv.reader(fh):
            v = [number(c) for c in r[:2]]
            if len(v) == 2 and None not in v: rows.append((v[0], v[1]))
            elif not rows: header = (r[0] if r else "").lower()
            elif any(c.strip() for c in r): skipped += 1
    return sorted(dict(rows).items()), header, skipped

def detect_axis(header):
    if re.search(r"percent|%|ratio", header): return "percent"
    if re.search(r"second|time|\(s\)", header): return "seconds"
    return None

def interp(pts, t):
    if t < pts[0][0] or t > pts[-1][0]: return None
    for (a, ya), (b, yb) in zip(pts, pts[1:]):
        if a <= t <= b: return ya + (yb - ya) * (t - a) / (b - a)
    return pts[0][1]

def analyse(pts, duration=None):
    """pts are (seconds, percent watching)."""
    start = pts[0][1]
    early = {f"{s}s": (round(v, 1) if (v := interp(pts, s)) is not None else None) for s in (1, 3, 5)}
    drops = [(round((ya - yb) / (b - a), 2), a, b, round(ya - yb, 2)) for (a, ya), (b, yb) in zip(pts, pts[1:])]
    cliffs = [{"from_s": round(a, 1), "to_s": round(b, 1), "lost": d, "per_second": r} for r, a, b, d in sorted(drops, reverse=True)[:5] if d >= 2 and r > 0.8]
    replays = [{"at_s": round(b, 1), "rise": round(-d, 2)} for _, a, b, d in drops if d <= -1]
    mid = [r for r, a, b, _ in drops if a >= 5]
    return {"points": len(pts), "start": start, "early": early, "end": pts[-1][1], "duration": duration or pts[-1][0],
            "coverage": round(pts[-1][0] / duration, 2) if duration else None, "cliffs": cliffs, "replay_bumps": replays,
            "above_100": any(y > 100 for _, y in pts), "slide_per_s": round(sum(mid) / len(mid), 3) if mid else None}

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("csv"); p.add_argument("--duration", type=float); p.add_argument("--axis", choices=["percent", "seconds"])
    p.add_argument("--transcript"); p.add_argument("--viewed-pct", type=float, help="Studio 'viewed vs swiped away' viewed %%"); p.add_argument("--json", action="store_true")
    a = p.parse_args(argv)
    try:
        rows, header, skipped = load_csv(a.csv)
        if len(rows) < 4: raise ValueError("need at least 4 numeric data points")
        axis = a.axis or detect_axis(header)
        if not axis: raise ValueError("cannot tell the axis unit from the header; pass --axis percent|seconds")
        if axis == "percent":
            if not a.duration or a.duration <= 0: raise ValueError("a percent axis needs --duration (seconds)")
            rows = [(x / 100 * a.duration, y) for x, y in rows]
        out = analyse(rows, a.duration)
        out.update(skipped_rows=skipped, swiped_away_pct=None if a.viewed_pct is None else round(100 - a.viewed_pct, 1))
        if a.transcript:
            sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "yt_edit"))
            from deadair import load
            cues = load(a.transcript)
            for c in out["cliffs"]:
                c["said"] = " ".join(q[2] for q in cues if q[0] <= c["to_s"] + 1 and q[1] >= c["from_s"] - 1)[:140]
    except (OSError, ValueError, KeyError) as e:
        print(f"error: {e}", file=sys.stderr); return 2
    if a.json: print(json.dumps(out, indent=1, ensure_ascii=False)); return 0
    print(f"{out['points']} points, {out['start']:.1f}% -> {out['end']:.1f}%, early {out['early']}, swiped {out['swiped_away_pct']}")
    for c in out["cliffs"]: print(f"  -{c['lost']}% at {c['from_s']}-{c['to_s']}s {c.get('said','')}")
    print(f"  replay bumps: {out['replay_bumps']}  slide/s: {out['slide_per_s']}")
    return 0

if __name__ == "__main__": sys.exit(main())
