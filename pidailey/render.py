"""Private, resumable scene rendering with verified completed segments."""

import os
from pathlib import Path
import tempfile
import time
from scripts import workflow as wf
from .media import ff
from .operations import adapter
from .live import safe


def render(scenes, folder, profile, fmt, check, output=None, audio=None):
    """check() revalidates live gate/claim before invoking any expensive provider."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    width, height = (1920, 1080) if fmt == "video" else (1080, 1920)
    fps = 30
    if not scenes or len({safe(s["id"]) for s in scenes}) != len(scenes):
        raise ValueError("unique scenes required")
    units = []
    total = 0
    for s in scenes:
        duration = float(s["seconds"])
        complexity = float(s.get("complexity", 1))
        if not 0 < duration <= 1200 or not 0 < complexity <= 100:
            raise ValueError("invalid duration or complexity")
        frames = round((total + duration) * fps) - round(total * fps)
        total += duration
        if frames < 1 or total > 1201:
            raise ValueError("invalid render length")
        units.append((frames, frames * complexity))
    check()
    progress = folder / "progress.json"
    done = []
    elapsed = work = 0
    with tempfile.TemporaryDirectory(dir=folder) as scratch:
        for i, (s, (count, cost)) in enumerate(zip(scenes, units)):
            check()
            inputs = list(s.get("assets", []))
            if s.get("source"):
                inputs.append(s["source"])
            elif not profile.get("renderer_version"):
                raise ValueError("set renderer_version to invalidate old scene caches")
            key = wf.digest(
                [
                    s,
                    fmt,
                    fps,
                    count,
                    profile.get("renderer_version"),
                    profile.get("creative"),
                    profile.get("art_plan_digest"),
                    profile["channel"],
                    [wf.file_sha256(Path(p)) for p in inputs],
                ]
            )
            part = folder / (key + ".mp4")
            meta = folder / (key + ".json")
            old = wf.jload(meta, {})
            reused = part.is_file() and old.get("sha256") == wf.file_sha256(part)
            if not reused:
                start = time.monotonic()
                source = s.get("source")
                if not source:
                    source = adapter(
                        profile,
                        "scene",
                        dict(
                            scene=s,
                            creative=profile.get("creative"),
                            frames=count,
                            width=width,
                            height=height,
                            fps=fps,
                            cache_key=key,
                            allow_paid=False,
                        ),
                    )["path"]
                source = Path(source).resolve(strict=True)
                tmp = Path(scratch) / "new.mp4"
                vf = (
                    f"fps={fps},scale={width}:{height}:force_original_aspect_ratio=decrease,"
                    f"pad={width}:{height}:(ow-iw)/2:(oh-ih)/2,setsar=1"
                )
                ff(
                    "-i",
                    source,
                    "-vf",
                    vf,
                    "-frames:v",
                    count,
                    "-an",
                    "-c:v",
                    "libx264",
                    "-threads",
                    2,
                    "-preset",
                    "veryfast",
                    "-pix_fmt",
                    "yuv420p",
                    "-y",
                    tmp,
                    timeout=3600,
                )
                info, duration = wf.media_probe(tmp)
                if (
                    int(info["streams"][0]["nb_frames"]) != count
                    or abs(duration - count / fps) > 0.04
                ):
                    raise ValueError("short or invalid segment " + s["id"])
                os.replace(tmp, part)
                old = dict(sha256=wf.file_sha256(part), elapsed=time.monotonic() - start)
                wf.jdump(meta, old)
            elapsed += old["elapsed"]
            work += cost
            done.append(
                dict(id=s["id"], key=key, reused=reused, frames=count, sha256=old["sha256"])
            )
            report = dict(
                completed=done,
                total=len(scenes),
                estimated_remaining_s=round(elapsed / work * sum(n for _, n in units[i + 1 :]), 1),
            )
            wf.jdump(progress, report)
        if output:
            check()
            if not audio:
                raise ValueError("supply authorized final audio mix")
            listing = folder / "segments.txt"
            wf.write(listing, "".join(f"file '{p['key']}.mp4'\n" for p in done))
            final = Path(scratch) / "assembled.mp4"
            ff(
                "-f",
                "concat",
                "-safe",
                1,
                "-i",
                listing.resolve(),
                "-i",
                Path(audio).resolve(strict=True),
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-movflags",
                "+faststart",
                final,
            )
            quality = wf.final_video_quality(final, fmt)
            if abs(quality["duration"] - total) > 0.25:
                raise ValueError("assembled duration mismatch")
            check()
            with Path(output).open("xb") as dest, final.open("rb") as src:
                import shutil

                shutil.copyfileobj(src, dest)
            report["quality"] = quality
    return report
