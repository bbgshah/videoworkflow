"""Analyze an authorized video and publish tested controls to pidailey/videoworkflow main."""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from codevideo.analysis.extract import extract
from codevideo.analysis.rea import analyze, summarize

ROOT = Path(__file__).resolve().parents[1]
INDEX = "codevideo/presets/index.json"
REPO = "https://github.com/pidailey/videoworkflow.git"


def encoded(data):
    return json.dumps(data, sort_keys=True, indent=2, allow_nan=False) + "\n"


def entry(kind, controls, samples):
    if kind == "motion":
        seconds = controls["beatSeconds"]
        tags = [
            "quick" if seconds < 1.6 else "measured" if seconds < 3.2 else "slow",
            "push"
            if controls["zoom"] > 0.01
            else "pull"
            if controls["zoom"] < -0.01
            else "level",
            max(
                controls["transitions"],
                key=controls["transitions"].get,
                default="continuous",
            ),
        ]
    else:
        tags = [*controls["palette"]]
    body = encoded({"schema": "pidailey." + kind + ".v1", "controls": controls})
    key = kind + "-" + hashlib.sha256(body.encode()).hexdigest()[:16]
    directory = "styles" if kind == "style" else "motion"
    path = f"codevideo/{directory}/learned/{key}.json"
    return key, {"path": path, "tags": tags, "sampledFrames": samples}, body


def prepare(root, recipes, samples):
    """Return only the changed allowlisted files and the selected IDs."""
    catalog = json.loads((root / INDEX).read_text())
    if catalog["schema"] != "pidailey.catalog.v1":
        raise ValueError("Unknown catalog version")
    updates, ids = {}, {}
    for kind, controls in recipes.items():
        key, meta, body = entry(kind, controls, samples)
        ids[kind] = key
        old = catalog["presets"].get(key)
        path = meta["path"]
        if old is not None:
            if old["path"] != path or (root / path).read_text() != body:
                raise ValueError("Preset collision or damaged catalog: " + key)
            if old["sampledFrames"] >= samples:
                continue
        elif (root / path).exists():
            raise ValueError("Unindexed preset: " + key)
        else:
            updates[path] = body
        catalog["presets"][key] = meta
        preview = ("palette", "captionEstimate") if kind == "style" else ("beatSeconds", "zoom", "pan")
        catalog.setdefault("previews", {})[key] = {k: controls[k] for k in preview if k in controls}
        updates[INDEX] = encoded(catalog)
    return ids, updates


def install(root, updates):
    # Immutable files first. Readers see the new index only after all files exist.
    for rel in sorted(updates, key=lambda p: p == INDEX):
        path = root / rel
        if path.resolve() != path:
            raise ValueError("Unexpected symlink: " + rel)
        path.parent.mkdir(parents=True, exist_ok=True)
        if rel != INDEX:
            with path.open("x", encoding="utf8", newline="\n") as out:
                out.write(updates[rel])
        else:
            with tempfile.NamedTemporaryFile(
                "w", dir=path.parent, delete=False, newline="\n", encoding="utf8"
            ) as out:
                out.write(updates[rel])
            os.chmod(out.name, 0o644)
            os.replace(out.name, path)


def git(directory, *args):
    return subprocess.run(
        ["git", *args],
        cwd=directory,
        check=True,
        stdout=subprocess.PIPE,
        text=True,
        env={**os.environ, "GIT_TERMINAL_PROMPT": "0"},
    ).stdout.strip()


def publish(tmp, recipes, samples):
    # Private checkout keeps unrelated local work and run state out of the commit.
    for attempt in range(2):
        target = tmp / f"publish-{attempt}"
        git(tmp, "clone", "--quiet", "--depth=1", "--branch", "main", REPO, str(target))
        base = git(target, "rev-parse", "HEAD")
        ids, updates = prepare(target, recipes, samples)
        if not updates:
            return ids, [], base
        install(target, updates)
        git(target, "add", "--", *updates)
        git(
            target,
            "commit",
            "--only",
            "-qm",
            "Index verified Codevideo presets: " + ", ".join(ids.values()),
            "--",
            *updates,
        )
        commit = git(target, "rev-parse", "HEAD")
        try:
            git(target, "push", "origin", "HEAD:refs/heads/main")
        except subprocess.CalledProcessError:
            if (
                not attempt
                and git(target, "ls-remote", "origin", "refs/heads/main").split()[0]
                != base
            ):
                continue
            raise
        git(target, "fetch", "--quiet", "origin", "main")
        git(target, "merge-base", "--is-ancestor", commit, "FETCH_HEAD")
        # An intervening commit could have removed or changed a record.
        git(target, "checkout", "--quiet", "--detach", "FETCH_HEAD")
        if prepare(target, recipes, samples) != (ids, {}):
            raise ValueError("Catalog changed after push. Verify main before retrying.")
        return ids, list(updates), commit


def main(argv=None):
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("video", type=Path)
    cli.add_argument(
        "--report", type=Path, help="Reuse a matching local Rea breakdown.json"
    )
    cli.add_argument("--kind", choices=["style", "motion", "both"], default="both")
    cli.add_argument(
        "--cli",
        default=shutil.which("rea-video")
        or str(Path(sys.executable).with_name("rea-video")),
    )
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument(
        "--publish",
        action="store_true",
        help=argparse.SUPPRESS,  # Backward-compatible spelling of the default.
    )
    mode.add_argument(
        "--bundle",
        type=Path,
        help="Stage the same publication for a GitHub connector (pending until verified)",
    )
    args = cli.parse_args(argv)
    video = args.video.resolve(strict=True)
    if not video.is_file():
        cli.error("Expected a local video file")
    with tempfile.TemporaryDirectory() as work:
        tmp = Path(work).resolve()
        report = args.report or analyze(video, tmp / "rea", args.cli)
        breakdown = json.loads(report.read_text(encoding="utf8"))
        recipes, count = extract(video, breakdown, args.kind)
        # The renderer consumes only controls. Never pass source bytes, labels or text.
        subprocess.run(
            ["node", str(ROOT / "codevideo/presets/verify.mjs")],
            input=encoded(recipes),
            text=True,
            check=True,
        )
        if args.bundle:
            if args.bundle.resolve().is_relative_to(ROOT):
                cli.error("Choose a private bundle location outside this checkout")
            before = hashlib.sha256((ROOT / INDEX).read_bytes()).hexdigest()
            ids, updates = prepare(ROOT, recipes, count)
            with args.bundle.open("x", encoding="utf8") as f:
                f.write(
                    encoded({"indexBefore": before, "files": updates, "presets": ids})
                )
            status, files, revision = (
                "pending connector verification",
                list(updates),
                None,
            )
        else:
            ids, files, revision = publish(tmp, recipes, count)
            status = "published" if files else "already indexed"
        result = {
            "status": status,
            "presets": ids,
            "changes": files,
            "commit": revision,
            "summary": summarize(breakdown),
        }
        if revision and args.kind == "both":
            result["handoff"] = f"- Codevideo {revision} {ids['motion']} {ids['style']}"
        print(encoded(result), end="")


if __name__ == "__main__":
    main()
