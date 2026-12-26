"""Reduce an authorized local reference to anonymous, topic-independent controls."""

import hashlib
import math
import subprocess
from collections import Counter, defaultdict
from statistics import median

from .rea import number, summarize


def limit(x, lo, hi):
    return round(max(lo, min(hi, x)), 4)


def text_band(frame, cv):
    # Find runs of letter-sized, bright connected shapes on a common baseline.
    # This is layout evidence only. Never recognize or retain words.
    h, w = frame.shape[:2]
    gray = cv.cvtColor(frame, cv.COLOR_RGB2GRAY)
    _, _, boxes, _ = cv.connectedComponentsWithStats((gray > 191).astype("uint8"))
    rows = defaultdict(list)
    for x, y, width, height, area in boxes[1:].tolist():
        if (
            0.02 * h <= height <= 0.10 * h
            and 0.08 * height <= width <= 1.8 * height
            and area >= 5
        ):
            rows[round((y + height) / (h * 0.025))].append((x, y, width, height))
    candidates = []
    for boxes in rows.values():
        left = min(b[0] for b in boxes)
        right = max(b[0] + b[2] for b in boxes)
        if (
            len(boxes) >= 4
            and right - left >= w * 0.23
            and abs((right + left) / w - 1) < 0.45
        ):
            candidates.append(
                (
                    len(boxes),
                    median((y + hh) / h for _, y, _, hh in boxes),
                    median(hh / h for _, _, _, hh in boxes),
                )
            )
    return max(candidates, default=None)


def display_size(src):
    w, h = src["width"], src["height"]
    if any(type(x) is not int or x < 2 for x in (w, h)):
        raise ValueError("Invalid video dimensions")
    return (h, w) if src.get("rotation") in (90, 270) else (w, h)


def analysis_size(src):
    # Rea Video v1 measures optical flow on its scaled, auto-rotated
    # ANALYSIS_W=480 frames. Smaller sources stay at their native size.
    w, h = display_size(src)
    width = min(480, w) // 2 * 2
    return width, max(2, round(h * width / w) // 2 * 2)


def scan(video, report, want_style, observations=None):
    """Bound memory and sample density. Never save any frame or audio to disk."""
    import cv2 as cv
    import numpy as np

    src = report["source"]
    with video.open("rb") as stream:
        if hashlib.sha256(stream.read(64 << 20)).hexdigest() != src.get("sha256_head"):
            raise ValueError("The video and report do not match. Run a fresh analysis.")
    duration = src["duration"]
    fps = min(12, src["fps"], 720 / duration)
    width, height = display_size(src)
    ratio = width / height
    if not 0.2 <= ratio <= 5 or duration > 7200:
        raise ValueError(
            "Use a representative excerpt of at most two hours with an ordinary aspect ratio"
        )
    w, h = (round(320 * ratio), 320) if ratio <= 1 else (320, round(320 / ratio))
    samples = Counter()
    bands = []
    energy = [[] for _ in range(8)]
    shot = frames = 0
    previous = None
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-nostdin",
        "-threads",
        "2",
        "-i",
        str(video),
        "-an",
        "-sn",
        "-vf",
        f"fps={fps:.9f},scale={w}:{h}:flags=area",
        "-frames:v",
        "720",
        "-pix_fmt",
        "rgb24",
        "-f",
        "rawvideo",
        "pipe:1",
    ]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        try:
            while chunk := proc.stdout.read(w * h * 3):
                rgb = np.frombuffer(chunk, dtype=np.uint8).reshape(h, w, 3)
                t = (frames + 0.5) / fps
                while (
                    shot + 1 < len(report["shots"])
                    and t >= report["shots"][shot]["end"]
                ):
                    shot += 1
                    previous = None
                segment = report["shots"][shot]
                phase = (t - segment["start"]) / (segment["end"] - segment["start"])
                small = cv.resize(rgb, (36, 48), interpolation=cv.INTER_AREA)
                if previous is not None:
                    energy[max(0, min(7, int(phase * 8)))].append(
                        float(cv.absdiff(small, previous).mean())
                    )
                previous = small
                if want_style and frames % max(1, round(fps / 3)) == 0:
                    pixels = rgb[::7, ::7].reshape(-1, 3).astype(np.int32) // 32
                    samples.update((pixels @ [64, 8, 1]).tolist())
                    if observations is not None:
                        grey = cv.cvtColor(rgb, cv.COLOR_RGB2GRAY)
                        edges = cv.Canny(grey, 70, 150)
                        y, x = np.nonzero(edges)
                        observations.append(dict(
                            luma=float(grey.mean()) / 255,
                            contrast=float(grey.std()) / 255,
                            saturation=float(cv.cvtColor(rgb, cv.COLOR_RGB2HSV)[:, :, 1].mean()) / 255,
                            edgeDensity=float(edges.mean()) / 255,
                            edgeX=float(x.mean()) / w if len(x) else .5,
                            edgeY=float(y.mean()) / h if len(y) else .5,
                        ))
                    band = text_band(rgb, cv)
                    if band:
                        bands.append(band)
                frames += 1
        finally:
            proc.stdout.close()
            if proc.wait():
                raise ValueError("Could not decode the complete reference")
    if frames < 2 or abs(frames - fps * duration) > max(2, fps * 0.15):
        raise ValueError("Insufficient frames or duration mismatch")
    return samples, bands, energy, frames


def style(samples, bands):
    colors = []
    for key, n in samples.most_common():
        rgb = [(key // factor % 8) * 32 + 16 for factor in (64, 8, 1)]
        if all(math.dist(rgb, old) >= 60 for old in colors):
            colors.append(rgb)
        if len(colors) == 6:
            break
    if len(colors) < 2:
        raise ValueError("Too little color variation for a style preset")
    colors.sort(key=lambda rgb: sum(v * c for v, c in zip(rgb, (0.213, 0.715, 0.072))))
    caption = None
    if bands:
        row, count = Counter(round(y * 20) for _, y, _ in bands).most_common(1)[0]
        if count >= max(3, len(bands) * 0.35):
            box = [b for b in bands if round(b[1] * 20) == row]
            caption = {
                "baseline": round(median(b[1] for b in box), 3),
                "letterHeight": round(median(b[2] for b in box), 3),
            }
    return {
        "palette": [f"#{r:02X}{g:02X}{b:02X}" for r, g, b in colors],
        "captionEstimate": caption,
    }


def movement(shots, energy):
    def values(key):
        return [f[key] for s in shots if number((f := s.get("features", {})).get(key))]

    def mid(key, default=0):
        return median(values(key) or [default])

    pairs = [x for bin in energy for x in bin]
    if len(pairs) < 6 or max(pairs) < 0.4 or mid("dup_ratio") > 0.8:
        raise ValueError(
            "Insufficient continuous motion. Use a moving reference or request style alone."
        )
    # Aggregate changes by within-shot phase so a cut never becomes a speed spike.
    average = median(pairs)
    weights = [max(0.08, median(bin) if bin else average) for bin in energy]
    curve = [round(sum(weights[:i]) / sum(weights), 4) for i in range(9)]
    transitions = Counter()
    for s in shots[1:]:
        label = s.get("transition_in")
        transitions[
            label
            if label in ("cut", "jump", "flash", "fade", "dissolve", "wipe")
            else "other"
        ] += 1
    xs, ys = [], []
    for shot in shots:
        f = shot.get("features", {})
        speed, angle = f.get("pan_px_per_s"), f.get("pan_dir_deg")
        if number(speed) and number(angle):
            xs.append(speed * math.cos(math.radians(angle)))
            ys.append(speed * math.sin(math.radians(angle)))
    seconds = median(s["end"] - s["start"] for s in shots)
    return {
        "beatSeconds": round(seconds, 3),
        "curve": curve,
        "transitions": dict(sorted(transitions.items())),
        "zoom": limit(mid("zoom_per_s") * seconds, -0.12, 0.12),
        "roll": limit(mid("rot_deg_per_s") * seconds, -2, 2),
        "panPixels": [median(xs or [0]), median(ys or [0])],
        "localMotion": limit(mid("local_motion_ratio"), 0, 1),
    }


def extract(video, report, kind):
    summarize(report)  # Validate the complete shot timeline before decoding.
    observations = []
    samples, bands, energy, count = scan(video, report, kind != "motion", observations)
    result = {}
    if kind != "style":
        motion = movement(report["shots"], energy)
        # Pan is reported in pixels per second. Store displacement relative
        # to the frame, never raw dimensions or camera/subject coordinates.
        motion["pan"] = [
            limit(speed * motion["beatSeconds"] / size, -0.07, 0.07)
            for speed, size in zip(
                motion.pop("panPixels"), analysis_size(report["source"])
            )
        ]
        result["motion"] = motion
    if kind != "motion":
        result["style"] = style(samples, bands)
        if observations:
            result["style"]["composition"] = {
                key: limit(median(row[key] for row in observations), 0, 1)
                for key in observations[0]
            }
    return result, count
