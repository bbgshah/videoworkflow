"""Local bridge from Rea Video v1 breakdowns to planning data. No run writes."""

import argparse
import json
import math
from pathlib import Path
from statistics import median
import subprocess
import sys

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
            features[key] = dict(median=round(median(measured), 4), shots=len(measured))
    return {
        "schema": "pidailey.reference.v1",
        "source": spec,
        "detected_shots": len(shots),
        "detected_length_s": dict(
            shortest=round(min(lengths), 3),
            median=round(median(lengths), 3),
            longest=round(max(lengths), 3),
        ),
        "shot_feature_medians": features,
        "inspect_at_s": sorted(
            set(
                [
                    shots[fn(range(len(shots)), key=lengths.__getitem__)]["start"]
                    for fn in (min, max)
                ]
            )
        ),
        "review_required": True,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "source",
        type=Path,
        help="breakdown.json, or an authorized local video with --analyze",
    )
    parser.add_argument(
        "--analyze", type=Path, help="Fresh private scratch output for Rea Video"
    )
    parser.add_argument(
        "--cli", default="rea-video", help="Path to the installed Rea Video executable"
    )
    args = parser.parse_args()
    source = args.source.resolve(strict=True)
    if args.analyze:
        if args.analyze.exists():
            parser.error("Choose a fresh private output directory")
        subprocess.run(
            [
                args.cli,
                "decompose",
                str(source),
                "-o",
                str(args.analyze.resolve()),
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
        source = args.analyze / "breakdown.json"
    print(
        json.dumps(summarize(json.loads(source.read_text(encoding="utf-8"))), indent=2)
    )


if __name__ == "__main__":
    main()
