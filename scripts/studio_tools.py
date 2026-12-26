#!/usr/bin/env python3
"""Local authoring and planning utilities. No provider calls, no auto-publishing.

Use --input FILE (or stdin), --root LOCAL_DIRECTORY for asset/render paths.
Output is machine-readable JSON; validation errors write to stderr and exit 2.
A failed render gate exits 1. All scores are heuristic; provider status and
analytics are only accepted as explicitly supplied, never invented.
"""
import argparse
import datetime as dt
import hashlib
import html
import json
import math
import re
import shutil
import subprocess
import sys
from fractions import Fraction
from pathlib import Path
from urllib.parse import quote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
for folder in ("skills/yt_script", "skills/yt_package", "skills/yt_retention"):
    sys.path.insert(0, str(ROOT / folder))
import hookscore
import title as title_review
import retention

MAX_ITEMS = 500
MAX_INPUT = 4 * 1024 * 1024
SAFE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$")
PLATFORMS = {"youtube-shorts", "youtube", "instagram-reels", "tiktok", "facebook-reels"}
MEDIA_FORMATS = "mov,matroska,avi,mpegts,mpeg,ogg,mp3,wav,flac"


def obj(value, label="object"):
    if not isinstance(value, dict):
        raise ValueError(f"{label} must be an object")
    return value


def rows(value, label, minimum=1):
    if not isinstance(value, list) or not minimum <= len(value) <= MAX_ITEMS:
        raise ValueError(f"{label} must contain {minimum}-{MAX_ITEMS} entries")
    return [obj(x, label+" entry") for x in value]


def array(value, label):
    if not isinstance(value, list) or len(value) > MAX_ITEMS:
        raise ValueError(f"{label} must be an array of at most {MAX_ITEMS} items")
    return value


def txt(value, label, maxlen=10000):
    if not isinstance(value, str) or not value.strip() or len(value) > maxlen:
        raise ValueError(f"{label} must be non-empty text, max {maxlen} characters")
    return value.strip()


def optional_text(value, label, maxlen=10000):
    return txt(value, label, maxlen) if value else ""


def number(value, label, lo=0, hi=1e12):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not lo <= value <= hi:
        raise ValueError(f"{label} must be a finite number in [{lo}, {hi}]")
    return float(value)


def integer(value, label, lo=0, hi=1_000_000):
    n = number(value, label, lo, hi)
    if not n.is_integer():
        raise ValueError(f"{label} must be an integer")
    return int(n)


def boolean(value, label):
    if not isinstance(value, bool):
        raise ValueError(f"{label} must be true or false")
    return value


def ident(value, label):
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValueError(f"{label} must be a safe identifier")
    return value


def instant(value, label):
    if not isinstance(value, str):
        raise ValueError(f"{label} needs an ISO 8601 timestamp with timezone")
    try:
        t = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise ValueError(f"{label} needs an ISO 8601 timestamp with timezone") from None
    if t.tzinfo is None:
        raise ValueError(f"{label} needs an explicit timezone")
    return t.astimezone(dt.timezone.utc)


def url(value, label):
    u = txt(value, label, 2048)
    try:
        p = urlsplit(u)
        if p.scheme != "https" or not p.hostname or p.username or p.password or any(ord(c) < 33 for c in u):
            raise ValueError
    except ValueError:
        raise ValueError(f"{label} must be an HTTPS source link without credentials") from None
    return u


def uniques(items, key):
    seen = set()
    for item in items:
        v = item[key]
        if v in seen:
            raise ValueError(f"duplicate {key}: {v}")
        seen.add(v)
    return items


def local_file(root, value):
    path = Path(txt(value, "file path", 512))
    if path.is_absolute():
        raise ValueError("file paths must be relative to --root")
    path = (root / path).resolve()
    try:
        path.relative_to(root)
    except ValueError:
        raise ValueError("file path escapes root") from None
    if not path.is_file():
        raise ValueError("file does not exist or is not a regular file")
    return path


def digest_file(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def templates(data, root):
    catalog = json.loads((ROOT / "templates/studio-presets.json").read_text())
    if "id" not in data:
        return catalog
    id_ = ident(data["id"], "template ID")
    template = next((x.copy() for x in catalog["templates"] if x["id"] == id_), None)
    if template is None:
        raise ValueError("unknown template ID")
    overrides = obj(data.get("overrides", {}), "overrides")
    if set(overrides) - {"duration_s", "width", "height", "fps", "language", "requires_audio"}:
        raise ValueError("unknown or protected template override")
    template.update(overrides)
    template["duration_s"] = number(template["duration_s"], "duration", 1, 7200)
    for k in ("width", "height", "fps"):
        template[k] = integer(template[k], k, 1, (120 if k == "fps" else 7680))
    if template["width"] % 2 or template["height"] % 2:
        raise ValueError("width and height must be even for common video codecs")
    template["language"] = txt(template["language"], "language", 32)
    boolean(template["requires_audio"], "requires_audio")
    return {"template": template, "status": "draft", "creates_run": False,
            "note": "Use the normal workflow controller and owner-selected topic to initialize a run."}


def ideas(data, root):
    results = []
    weights = {"audience_fit": 30, "novelty": 25, "visual_potential": 25, "feasibility": 20}
    for item in rows(data.get("ideas"), "ideas"):
        ratings = obj(item.get("ratings"), "ratings")
        if set(ratings) != set(weights):
            raise ValueError("ratings require exactly audience_fit, novelty, visual_potential, feasibility")
        scores = {k: number(ratings[k], k, 0, 5) for k in weights}
        evidence = rows(item.get("evidence"), "evidence", 0)
        sources = [{"url": url(e.get("url"), "source link"), "note": txt(e.get("note"), "evidence note")} for e in evidence]
        outlier = item.get("observed_outlier")
        ratio = None
        provenance = None
        if outlier is not None:
            outlier = obj(outlier, "observed_outlier")
            v = number(outlier.get("video_views"), "actual video views")
            median = number(outlier.get("comparable_median_views"), "comparable median views", 1)
            sample = integer(outlier.get("sample_size"), "sample size", 1)
            provenance = {"source": url(outlier.get("source"), "metric source"),
                          "checked_at": instant(outlier.get("checked_at"), "metric checked_at").isoformat(),
                          "sample_size": sample}
            ratio = round(v / median, 3)
        results.append({"id": ident(item.get("id"), "idea ID"), "topic": txt(item.get("topic"), "topic"),
                        "score": round(sum(scores[k] / 5 * w for k, w in weights.items()), 1),
                        "ratings": scores, "evidence": sources, "risk": txt(item.get("risk"), "risk note"),
                        "observed_outlier_ratio": ratio, "outlier_provenance": provenance,
                        "evidence_status": "provided; verify manually" if sources else "missing; research required"})
    uniques(results, "id")
    results.sort(key=lambda x: (-bool(x["evidence"]), -x["score"], x["id"]))
    return {"ranked": results, "recommendation": next((x["id"] for x in results if x["evidence"]), None),
            "owner_selection_required": True,
            "note": "Ratings are supplied editorial judgments; observed outlier ratios are descriptive, not predictions."}


def calendar(data, root):
    items = []
    collisions = []
    occupied = {}
    for i in rows(data.get("items"), "calendar items", 0):
        p = txt(i.get("platform"), "platform", 40)
        if p not in PLATFORMS:
            raise ValueError("unsupported platform")
        start = instant(i.get("at"), "planned time")
        entry = {"id": ident(i.get("id"), "calendar ID"), "topic": txt(i.get("topic"), "topic"),
                 "platform": p, "at_utc": start.isoformat(), "at_local": i["at"],
                 "run_id": ident(i["run_id"], "run ID") if i.get("run_id") else None,
                 "status": "draft", "publishes": False}
        key = (p, start)
        if key in occupied:
            collisions.append({"first": occupied[key], "second": entry["id"], "platform": p, "at_utc": start.isoformat()})
        occupied[key] = entry["id"]
        items.append(entry)
    uniques(items, "id")
    items.sort(key=lambda i: (i["at_utc"], i["id"]))
    return {"items": items, "collisions": collisions, "note": "Planning only. No scheduling or publishing action is taken."}


def assets(data, root):
    catalog = []
    permitted = {"original", "user-provided-authorized", "licensed", "public-domain"}
    for i in rows(data.get("assets"), "assets", 0):
        path = local_file(root, i.get("path"))
        rights = i.get("rights")
        if rights not in permitted:
            raise ValueError("asset rights must be original, user-provided-authorized, licensed, or public-domain")
        ref = txt(i.get("rights_evidence"), "rights evidence")
        if rights in {"licensed", "public-domain"}:
            ref = url(ref, "rights evidence URL")
        if rights == "public-domain" and i.get("kind") == "music":
            # Use only an identified qualifying score/edition, never a live copyrighted recording.
            if i.get("edition_year") is None or integer(i["edition_year"], "edition year", 1, dt.date.today().year) > dt.date.today().year - 95:
                raise ValueError("public-domain music requires an identified edition at least 95 years old")
            if not i.get("score_identification"):
                raise ValueError("public-domain music requires score identification")
        catalog.append({"id": ident(i.get("id"), "asset ID"), "path": path.relative_to(root).as_posix(),
                        "kind": txt(i.get("kind"), "asset kind", 40), "rights": rights,
                        "rights_evidence": ref, "bytes": path.stat().st_size, "sha256": digest_file(path)})
    uniques(catalog, "id")
    hashes = {}
    for i in catalog:
        hashes.setdefault(i["sha256"], []).append(i["id"])
    return {"assets": catalog, "duplicates": [v for v in hashes.values() if len(v) > 1],
            "note": "Metadata and integrity only; registration does not independently establish legal rights."}


def compare(data, root):
    target = number(data.get("duration_s"), "target duration", 1, 7200)
    audience = optional_text(data.get("audience"), "audience")
    out = []
    for i in rows(data.get("variants"), "variants"):
        script = txt(i.get("script"), "script", 100000)
        hook = txt(i.get("hook"), "hook", 1000)
        visual = optional_text(i.get("visual"), "opening visual")
        wpm = len(title_review.words(script)) / target * 60
        evidence = [url(e, "evidence URL") for e in array(i.get("evidence", []), "evidence")]
        review = hookscore.score(hook, visual, audience)
        notes = []
        if wpm > 190:
            notes.append("Spoken script may be rushed; time a read-through.")
        if wpm < 80:
            notes.append("Check long silences; time a read-through.")
        if not evidence:
            notes.append("Primary-source evidence not supplied; claims require review.")
        if not visual:
            notes.append("First-frame visual not specified.")
        if hook.lower() not in script.lower():
            notes.append("Hook text does not appear verbatim in supplied script.")
        out.append({"id": ident(i.get("id"), "variant ID"), "hook": review,
                    "script": script, "words": len(title_review.words(script)), "target_wpm": round(wpm, 1),
                    "evidence": evidence, "review_notes": notes})
    uniques(out, "id")
    out.sort(key=lambda x: (-x["hook"]["verdict"], x["id"]))
    return {"variants": out, "note": "Hook scores are existing editorial heuristics; factual and script approval gates still require owner review.",
            "owner_approval_required": True}


def storyboard(data, root):
    target = number(data.get("duration_s"), "duration_s", .1, 7200)
    shots = []
    for i in rows(data.get("shots"), "shots"):
        start = number(i.get("start_s"), "shot start", 0, target)
        end = number(i.get("end_s"), "shot end", 0, target)
        if end <= start:
            raise ValueError("shot end must be later than start")
        ref = i.get("reference")
        shots.append({"id": ident(i.get("id"), "shot ID"), "start_s": start, "end_s": end,
                      "duration_s": round(end - start, 3), "visual": txt(i.get("visual"), "visual"),
                      "camera": optional_text(i.get("camera"), "camera"), "narration": optional_text(i.get("narration"), "narration"),
                      "on_screen": optional_text(i.get("on_screen"), "on-screen text"),
                      "asset_requirements": [txt(x, "asset requirement") for x in array(i.get("asset_requirements", []), "asset_requirements")],
                      "reference": url(ref, "optional reference") if ref else None,
                      "timeline_left_pct": round(start / target * 100, 3),
                      "timeline_width_pct": round((end - start) / target * 100, 3)})
    uniques(shots, "id")
    shots.sort(key=lambda i: i["start_s"])
    gaps = []
    previous = 0
    for s in shots:
        if s["start_s"] < previous - .001:
            raise ValueError("shots overlap")
        if s["start_s"] > previous + .001:
            gaps.append([previous, s["start_s"]])
        previous = s["end_s"]
    if previous < target - .001:
        gaps.append([previous, target])
    return {"duration_s": target, "shots": shots, "gaps": gaps,
            "status": "review" if gaps else "ready-for-review",
            "note": "Storyboard preview data, not a rendered sequence; references are for visual research only."}


def render_check(data, root):
    path = local_file(root, data.get("path"))
    spec = obj(data.get("spec"), "render spec")
    duration = number(spec.get("duration_s"), "duration", .1, 7200)
    fps = number(spec.get("fps"), "fps", 1, 120)
    width, height = (integer(spec.get(k), k, 1, 7680) for k in ("width", "height"))
    tolerance = number(spec.get("duration_tolerance_s", .5), "duration tolerance", 0, 10)
    requires_audio = boolean(spec.get("requires_audio", True), "requires_audio")
    if not shutil.which("ffprobe"):
        return {"status": "fail", "checks": [{"name": "ffprobe", "pass": False, "actual": "not installed"}], "owner_approval_required": True}
    command = ["ffprobe", "-v", "error", "-protocol_whitelist", "file", "-format_whitelist", MEDIA_FORMATS, "-show_format", "-show_streams", "-of", "json", str(path)]
    try:
        proc = subprocess.run(command, capture_output=True, text=True, timeout=30, check=True)
        out = json.loads(proc.stdout)
    except (OSError, subprocess.SubprocessError, ValueError):
        return {"status": "fail", "checks": [{"name": "probe", "pass": False, "actual": "unreadable media"}], "owner_approval_required": True}
    video = next((s for s in out.get("streams", []) if s.get("codec_type") == "video" and not s.get("disposition", {}).get("attached_pic")), {})
    audio = next((s for s in out.get("streams", []) if s.get("codec_type") == "audio"), {})
    def safe_rate(v):
        try:
            n = float(Fraction(v))
            return n if math.isfinite(n) else None
        except (ValueError, TypeError, ZeroDivisionError):
            return None
    def safe_float(v):
        try:
            n = float(v)
            return n if math.isfinite(n) else None
        except (ValueError, TypeError):
            return None
    actual_duration = safe_float(out.get("format", {}).get("duration"))
    actual_fps = safe_rate(video.get("avg_frame_rate")) or safe_rate(video.get("r_frame_rate"))
    checks = []
    def check(name, actual, expected, ok):
        checks.append({"name": name, "actual": actual, "expected": expected, "pass": bool(ok)})
    check("video stream", bool(video), True, video)
    check("width", video.get("width"), width, video.get("width") == width)
    check("height", video.get("height"), height, video.get("height") == height)
    check("fps", actual_fps, fps, actual_fps is not None and abs(actual_fps - fps) <= .1)
    check("duration_s", actual_duration, duration, actual_duration is not None and abs(actual_duration - duration) <= tolerance)
    check("audio stream", bool(audio), requires_audio, bool(audio) or not requires_audio)
    if "video_codec" in spec:
        codec = txt(spec["video_codec"], "video codec", 40)
        check("video codec", video.get("codec_name"), codec, video.get("codec_name") == codec)
    if "audio_codec" in spec:
        codec = txt(spec["audio_codec"], "audio codec", 40)
        check("audio codec", audio.get("codec_name"), codec, audio.get("codec_name") == codec)
    if "channels" in spec:
        channels = integer(spec["channels"], "audio channels", 1, 16)
        check("audio channels", audio.get("channels"), channels, audio.get("channels") == channels)
    if "sample_rate" in spec:
        hz = integer(spec["sample_rate"], "sample rate", 8000, 192000)
        check("sample rate", audio.get("sample_rate"), hz, str(audio.get("sample_rate")) == str(hz))
    if "lufs_range" in spec or "max_true_peak_db" in spec:
        bounds = array(spec.get("lufs_range", [-70, 0]), "lufs range")
        if len(bounds) != 2:
            raise ValueError("lufs_range must contain lower and upper bound")
        low, high = [number(x, "LUFS bound", -100, 10) for x in bounds]
        if low > high:
            raise ValueError("LUFS range lower bound exceeds upper bound")
        peak_limit = number(spec.get("max_true_peak_db", 0), "maximum dBTP", -100, 10)
        loudness = peak = None
        if audio and shutil.which("ffmpeg"):
            # Restricted local media only; no network or playlist inputs.
            try:
                measured = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-v", "info",
                    "-protocol_whitelist", "file", "-format_whitelist", MEDIA_FORMATS, "-i", str(path),
                    "-vn", "-sn", "-dn", "-af", "ebur128=peak=true", "-f", "null", "-"],
                    capture_output=True, text=True, timeout=90, check=True).stderr
                summary = measured.rsplit("Summary:", 1)[-1]
                i = re.search(r"\bI:\s*(-?[\d.]+) LUFS", summary)
                p = re.search(r"\bPeak:\s*(-?[\d.]+) dBFS", summary)
                loudness = safe_float(i.group(1)) if i else None
                peak = safe_float(p.group(1)) if p else None
            except (OSError, subprocess.SubprocessError):
                pass
        if "lufs_range" in spec:
            check("integrated loudness LUFS", loudness, [low, high], loudness is not None and low <= loudness <= high)
        if "max_true_peak_db" in spec:
            check("true peak dBTP", peak, peak_limit, peak is not None and peak <= peak_limit)
    return {"status": "pass" if all(c["pass"] for c in checks) else "fail", "checks": checks,
            "artifact": {"path": path.relative_to(root).as_posix(), "sha256": digest_file(path),
                         "bytes": path.stat().st_size}, "owner_approval_required": True,
            "note": "Technical stream checks, not subjective quality or final publish approval."}


def packages(data, root):
    topic = txt(data.get("topic"), "topic")
    evidence = txt(data.get("evidence"), "evidence summary", 50000)
    sources = [url(x, "source URL") for x in array(data.get("sources", []), "sources")]
    out = []
    for i in rows(data.get("candidates"), "package candidates"):
        t = txt(i.get("title"), "title", 1000)
        thumb = optional_text(i.get("thumbnail_text"), "thumbnail text", 300)
        desc = txt(i.get("description"), "description", 5000)
        check = title_review.check(t, thumb, topic, evidence)
        out.append({"id": ident(i.get("id"), "candidate ID"), "checks": check, "title": t,
                    "thumbnail_text": thumb, "thumbnail_brief": optional_text(i.get("thumbnail_brief"), "thumbnail brief"),
                    "description": desc, "sources": sources, "review_required": True})
    uniques(out, "id")
    out.sort(key=lambda x: (x["checks"]["status"] == "error", -(x["checks"].get("score") or 0), x["id"]))
    return {"candidates": out,
            "recommended": next((x["id"] for x in out if x["checks"]["status"] != "error"), None) if sources else None,
            "note": "Editorial ranking only. Evidence and actual thumbnail still require manual review.", "publishes": False}


def retention_feedback(data, root):
    source = txt(data.get("source"), "actual analytics source")
    if data.get("observed") is not True:
        raise ValueError("observed must be true; predictions or synthetic metrics are not feedback evidence")
    checked_at = instant(data.get("checked_at"), "checked_at")
    duration = number(data.get("duration_s"), "duration", .1, 7200)
    sample_size = integer(data.get("sample_size"), "actual sample size", 1, 1_000_000_000)
    points = rows(data.get("points"), "actual retention points", 4)
    pts = [(number(x.get("s"), "time", 0, duration), number(x.get("pct"), "retention percent", 0, 1000)) for x in points]
    if any(a[0] >= b[0] for a, b in zip(pts, pts[1:])):
        raise ValueError("actual retention points must be strictly chronological")
    analysis = retention.analyse(pts, duration)
    lessons = []
    for c in analysis["cliffs"]:
        lessons.append({"from_s": c["from_s"], "to_s": c["to_s"], "lost_points": c["lost"],
                        "hypothesis": "Review narration, visual change and promise fulfillment in this interval before next draft."})
    if analysis["coverage"] < .9:
        lessons.append({"hypothesis": "Export is incomplete; do not infer end retention or engagement from this sample."})
    observed = {}
    if data.get("viewed_pct") is not None:
        observed["viewed_pct"] = number(data["viewed_pct"], "actual viewed percent", 0, 100)
    return {"source": source, "checked_at": checked_at.isoformat(), "sample_size": sample_size,
            "duration_s": duration, "observed_metrics": observed, "analysis": analysis, "hypotheses": lessons,
            "note": "Measured observations only. Causes are hypotheses; compare like-for-like traffic and durations."}


def provider_plan(data, root):
    operation = ident(data.get("operation"), "operation")
    units = number(data.get("units"), "requested units", .000001)
    as_of = instant(data.get("as_of"), "as_of")
    max_age = number(data.get("max_age_minutes", 60), "max age", 1, 1440)
    out = []
    for p in rows(data.get("providers"), "providers", 0):
        id_ = ident(p.get("id"), "provider ID")
        caps = p.get("capabilities")
        if not isinstance(caps, list) or not all(isinstance(x, str) and SAFE_ID.fullmatch(x) for x in caps):
            raise ValueError("provider capabilities must be identifiers")
        # Verify exact flags; never accept an implicit or unknown fee as free.
        cost = p.get("actual_cost_per_unit_usd")
        checked = instant(p["checked_at"], "provider checked_at") if p.get("checked_at") else None
        remaining = p.get("free_remaining_units")
        reason = None
        if not all(p.get(k) is True for k in ("enabled", "authorized", "healthy")):
            reason = "provider disabled, unauthorized or unavailable"
        elif operation not in caps:
            reason = "capability unavailable"
        elif not isinstance(p.get("quota_source"), str) or not p["quota_source"].strip() or not checked or checked > as_of or (as_of - checked).total_seconds() > max_age * 60:
            reason = "missing or stale quota/cost evidence"
        elif cost is None or number(cost, "actual cost per unit", 0) != 0:
            reason = "potential paid usage blocked"
        elif remaining is None or number(remaining, "free remaining units") < units:
            reason = "insufficient verified free allocation"
        out.append({"id": id_, "eligible": reason is None, "reason": reason,
                    "priority": integer(p.get("priority", 100), "priority", 0, 10_000)})
    uniques(out, "id")
    out.sort(key=lambda x: (not x["eligible"], x["priority"], x["id"]))
    return {"operation": operation, "units": units, "providers": out, "selected": next((x["id"] for x in out if x["eligible"]), None),
            "actual_cost_ceiling_usd": 0, "executes": False,
            "note": "Selection is a bounded plan from supplied provider data; recheck real cost, quota and authorization before execution."}


def render_queue(data, root):
    slots = {}
    for b in rows(data.get("backends"), "backends", 0):
        name = ident(b.get("id"), "backend")
        if name in slots:
            raise ValueError("duplicate backend")
        slots[name] = integer(b.get("free_slots", 0), "free_slots", 0, 64) if all(b.get(k) is True for k in ("healthy", "authorized", "cost_verified_zero")) else 0
    jobs = []
    for j in rows(data.get("jobs"), "jobs", 0):
        jobs.append({"id": ident(j.get("id"), "job ID"), "run_id": ident(j.get("run_id"), "run ID"),
                     "revision": integer(j.get("revision"), "revision", 0, 10**9), "priority": integer(j.get("priority", 100), "priority", 0, 10_000),
                     "created": instant(j.get("created"), "created"), "backend": ident(j.get("backend"), "backend"),
                     "approval": obj(j.get("approval", {}), "approval")})
    uniques(jobs, "id")
    jobs.sort(key=lambda j: (j["priority"], j["created"], j["id"]))
    planned = []
    for j in jobs:
        approval = j.pop("approval")
        reason = None
        if approval.get("owner_approved") is not True or type(approval.get("revision")) is not int or approval.get("revision") != j["revision"] or approval.get("backend") != j["backend"]:
            reason = "exact revision and backend owner approval required"
        elif slots.get(j["backend"], 0) <= 0:
            reason = "no authorized verified-free backend slot"
        if not reason:
            slots[j["backend"]] -= 1
        planned.append({**j, "created": j["created"].isoformat(), "status": "planned" if not reason else "blocked", "reason": reason})
    return {"jobs": planned, "remaining_slots": slots, "executes_render": False,
            "note": "Read-only plan; workflow controller must recheck the real run state, approval and free capacity before rendering."}


def publish_draft(data, root):
    platform = txt(data.get("platform"), "platform", 40)
    if platform not in PLATFORMS:
        raise ValueError("unsupported platform")
    t = txt(data.get("title"), "title", 100)
    caption = txt(data.get("caption"), "caption", 5000)
    tags = data.get("hashtags", [])
    if not isinstance(tags, list) or len(tags) > 30:
        raise ValueError("hashtags must be a list of up to 30 tags")
    tags = list(dict.fromkeys(txt(s, "hashtag", 64) for s in tags))
    if any(not re.fullmatch(r"#[\w]+", s) for s in tags):
        raise ValueError("hashtags must begin with # and contain no spaces")
    if platform in {"instagram-reels", "facebook-reels", "tiktok"} and len(caption + " " + " ".join(tags)) > 2200:
        raise ValueError("caption exceeds conservative cross-platform draft limit")
    source = [url(x, "evidence URL") for x in array(data.get("sources", []), "sources")]
    result = {"platform": platform, "title": t, "caption": caption, "hashtags": tags, "sources": source,
              "media_path": optional_text(data.get("media_path"), "media path", 512),
              "visibility": "private-draft", "owner_final_approval_required": True, "publishes": False,
              "note": "Local draft only. No platform API call, upload or scheduling is performed."}
    if result["media_path"]:
        media = local_file(root, result["media_path"])
        result["media_sha256"] = digest_file(media)
        result["media_bytes"] = media.stat().st_size
    if data.get("planned_at"):
        result["planned_at"] = instant(data["planned_at"], "planned time").isoformat()
    return result


def review_player(data, root):
    media = local_file(root, data.get("path"))
    duration = number(data.get("duration_s"), "duration", .1, 7200)
    markers = []
    for m in rows(data.get("markers"), "review markers", 0):
        start = number(m.get("s"), "marker position", 0, duration)
        kind = txt(m.get("kind"), "marker kind", 20)
        if kind not in {"note", "caption", "qa", "issue"}:
            raise ValueError("marker kind must be note, caption, qa or issue")
        markers.append({"s": start, "kind": kind, "text": txt(m.get("text"), "marker detail", 1000)})
    markers.sort(key=lambda m: m["s"])
    relative = media.relative_to(root).as_posix()
    filename = html.escape(media.name)
    buttons = "".join(
        f'<li><button type="button" data-position="{m["s"]:.3f}">{m["s"]:.2f}s</button> '
        f'<strong>{html.escape(m["kind"])}</strong> {html.escape(m["text"])}</li>'
        for m in markers
    )
    # Save at root to preserve the explicitly validated relative path; no network,
    # user-supplied scripts, or escaping of the designated media root.
    source = html.escape(quote(relative, safe="/"), quote=True)
    page = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Local video review</title><style>body{font:1rem system-ui;max-width:960px;margin:auto;padding:1rem;background:#13151a;color:#eee}
video{display:block;width:100%;max-height:65vh;background:#000}li{margin:1rem 0}button{padding:.5rem;border:1px solid #777;background:#272b37;color:#fff;border-radius:.3rem}</style>
<h1>Video review</h1><p>FILE_NAME</p><video id="review" controls preload="metadata" src="MEDIA_SOURCE"></video>
<h2>Review markers</h2><ul>MARKERS</ul><script>
document.querySelectorAll('button[data-position]').forEach(b=>b.addEventListener('click',()=>{
 const v=document.getElementById('review'); v.currentTime=Number(b.dataset.position);
 }));</script></html>"""
    values = {"FILE_NAME": filename, "MEDIA_SOURCE": source, "MARKERS": buttons}
    page = re.sub(r"FILE_NAME|MEDIA_SOURCE|MARKERS", lambda m: values[m.group(0)], page)
    return {"path": relative, "duration_s": duration, "markers": markers, "html": page,
            "media_sha256": digest_file(media), "note": "Save HTML in the designated local root. Local player only; no uploads or edits."}


COMMANDS = {"templates": templates, "ideas": ideas, "calendar": calendar, "assets": assets,
            "compare": compare, "storyboard": storyboard, "render-check": render_check, "packages": packages,
            "retention-feedback": retention_feedback, "providers": provider_plan, "render-queue": render_queue,
            "publish-draft": publish_draft, "review-player": review_player}


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("command", choices=COMMANDS)
    p.add_argument("--input", default="-", help="Input JSON file (or - for stdin)")
    p.add_argument("--root", default=".", help="Local root containing assets and renders")
    a = p.parse_args(argv)
    try:
        root = Path(a.root).resolve(strict=True)
        if not root.is_dir():
            raise ValueError("--root must be a directory")
        if a.input == "-":
            text = sys.stdin.read(MAX_INPUT + 1)
        else:
            with open(a.input, encoding="utf-8") as f:
                text = f.read(MAX_INPUT + 1)
        if len(text) > MAX_INPUT:
            raise ValueError("input is too large")
        data = obj(json.loads(text or "{}"), "input")
        out = COMMANDS[a.command](data, root)
        print(json.dumps(out, ensure_ascii=False, indent=2, allow_nan=False))
        return 1 if a.command == "render-check" and out["status"] == "fail" else 0
    except (OSError, ValueError, TypeError, KeyError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
