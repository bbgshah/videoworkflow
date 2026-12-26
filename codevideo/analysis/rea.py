"""Local bridge from Rea Video v1 breakdowns to planning data. No run writes."""

import math
import subprocess
import sys
from statistics import median

SIGNALS = (
    "edge_density",
    "saturation",
    "moving_pair_ratio",
    "pan_px_per_s",
    "local_motion_ratio",
    "flow_median",
    "zoom_per_s",
    "dup_ratio",
)


def number(v):
    return type(v) in (int, float) and math.isfinite(v)


def summarize(data):
    if data.get("schema") != "rea_video.breakdown.v1":
        raise ValueError("Expected a Rea Video v1 breakdown.json")
    source = data["source"]
    spec = {key: source[key] for key in ("width", "height", "fps", "duration")}
    if not all(number(x) and x > 0 for x in spec.values()) or not data["shots"]:
        raise ValueError("Empty source or shot list")
    shots = data["shots"]
    prev = 0
    lengths = []
    for shot in shots:
        start, end = shot["start"], shot["end"]
        if (
            not number(start)
            or not number(end)
            or start < 0
            or abs(prev - start) > 0.002
            or end <= start
        ):
            raise ValueError("Check boundaries or gaps in the Rea timeline")
        lengths.append(end - start)
        prev = end
    if abs(prev - spec["duration"]) > max(0.1, 2 / spec["fps"]):
        raise ValueError("Timeline does not cover the reported duration")
    # Never forward an arbitrary path, transcript, URL, label or prompt.
    features = {}
    for key in SIGNALS:
        vals = [s.get("features", {}).get(key) for s in shots]
        measured = [x for x in vals if number(x)]
        if measured:
            features[key] = {
                "median": round(median(measured), 4),
                "shots": len(measured),
            }
    return {
        "schema": "pidailey.reference.v1",
        "source": spec,
        "detected_shots": len(shots),
        "detected_length_s": {
            "shortest": round(min(lengths), 3),
            "median": round(median(lengths), 3),
            "longest": round(max(lengths), 3),
        },
        "shot_feature_medians": features,
        "inspect_at_s": sorted(
            {
                shots[fn(range(len(shots)), key=lengths.__getitem__)]["start"]
                for fn in (min, max)
            }
        ),
        "review_required": True,
    }


def analyze(source, output, cli="rea-video"):
    if output.exists():
        raise ValueError("Choose a fresh private output directory")
    subprocess.run(
        [
            cli,
            "decompose",
            str(source),
            "-o",
            str(output.resolve()),
            "--lang",
            "en",
            "--no-vlm",
            "--no-asr",
            "--no-stems",
            "--no-ocr",
            "--no-moments",
            "--no-survey",
            "--no-packaging",
        ],
        check=True,
        stdout=sys.stderr,
    )
    return output / "breakdown.json"


if __name__ == "__main__":
    sys.exit(
        "Use python -m codevideo.learn VIDEO from the repository root. "
        "To reuse a breakdown, supply VIDEO --report BREAKDOWN.json."
    )
