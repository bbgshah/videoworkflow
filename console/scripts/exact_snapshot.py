"""Offline, immutable Git-object run projection for Console verification.

Never reads the working tree, credentials, provider accounts, reports, or media.
This checks a local commit, NOT whether it is currently authoritative main.
No network calls, production writes, or approvals. Normal CLI output is metadata
only; the optional private file contains the existing committed run projection.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys

SHA = re.compile(r"[0-9a-f]{40}\Z")
RUN = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,119}\Z")
STATES = {"pending", "claimed", "done", "blocked", "skipped"}
STEP = re.compile(r"(?:0[1-9]|1[0-2])-[a-z][a-z0-9-]{0,40}\Z")
MAX_FILE = 500_000
MAX_BUNDLE = 500_000
MAX_RUNS = 50
MAX_FILES = 250
STATE_FIELDS = ("run", "topic", "format", "version", "minutes", "revision", "steps",
                "approvals", "render_backend", "agent_overrides", "reference", "reference_url", "creative")
ARTIFACT_FIELDS = ("type", "file", "location", "verified", "duration")
REGULAR = {"100644", "100755"}


class SnapshotError(ValueError):
    """No raw provider/file data in the diagnostic."""


def git(repo, *args, maximum=MAX_FILE):
    # Ignore Git environment overrides / replacement objects: the exact object
    # ID in the specified local repository determines the content.
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_NO_REPLACE_OBJECTS="1", GIT_CONFIG_NOSYSTEM="1",
               GIT_CONFIG_GLOBAL=os.devnull, GIT_TERMINAL_PROMPT="0",
               GIT_NO_LAZY_FETCH="1")
    try:
        r = subprocess.run(["git", "--no-replace-objects", "-C", str(repo), *args],
                           env=env, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                           stderr=subprocess.DEVNULL, timeout=15, check=True)
    except (OSError, subprocess.SubprocessError) as exc:
        raise SnapshotError("Immutable Git object unavailable") from exc
    if len(r.stdout) > maximum:
        raise SnapshotError("Git object, listing or snapshot exceeds safety bound")
    return r.stdout


def tree(repo, oid, *paths):
    if not SHA.fullmatch(oid):
        raise SnapshotError("Expected full immutable Git object ID")
    result = {}
    raw = git(repo, "ls-tree", "-z", oid, "--", *paths)
    try:
        for row in raw.rstrip(b"\0").split(b"\0") if raw else []:
            metadata, name = row.split(b"\t", 1)
            mode, typ, sha = metadata.decode("ascii").split()
            name = name.decode("utf-8", errors="strict")
            if name in result or not SHA.fullmatch(sha):
                raise ValueError()
            result[name] = (mode, typ, sha)
    except (UnicodeError, ValueError) as exc:
        raise SnapshotError("Invalid or duplicate immutable tree entry") from exc
    return result


def unique_objects(pairs):
    out = {}
    for k, v in pairs:
        if k in out:
            raise SnapshotError("Duplicate JSON object key")
        out[k] = v
    return out


def finite_number(num):
    v = float(num)
    if not math.isfinite(v):
        raise SnapshotError("Non-finite JSON number")
    return v


def reject_constant(_):
    raise SnapshotError("Non-finite JSON number")


def blob_json(repo, entry):
    if not entry or entry[0] not in REGULAR or entry[1] != "blob":
        raise SnapshotError("Required run metadata is missing or not a regular Git blob")
    sha = entry[2]
    try:
        size = int(git(repo, "cat-file", "-s", sha, maximum=32))
    except ValueError as exc:
        raise SnapshotError("Invalid Git blob size") from exc
    if size < 2 or size > MAX_FILE:
        raise SnapshotError("Run metadata exceeds safety bound")
    raw = git(repo, "cat-file", "blob", sha)
    if len(raw) != size or hashlib.sha1(b"blob " + str(size).encode() + b"\0" + raw,
                                      usedforsecurity=False).hexdigest() != sha:
        raise SnapshotError("Run metadata blob integrity mismatch")
    try:
        value = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_objects,
                           parse_float=finite_number, parse_constant=reject_constant)
    except (UnicodeError, ValueError, RecursionError) as exc:
        raise SnapshotError("Malformed or invalid run metadata JSON") from exc
    if not isinstance(value, dict):
        raise SnapshotError("Run metadata must be a JSON object")
    return value


def project_run(run, state, registry):
    revision = state.get("revision")
    steps = state.get("steps")
    if (state.get("run") != run or type(revision) is not int
            or not 1 <= revision <= 2**53 - 1 or not isinstance(steps, dict)
            or not 1 <= len(steps) <= 12
            or any(not STEP.fullmatch(k) or not isinstance(v, dict)
                   or not isinstance(v.get("state"), str) or v["state"] not in STATES for k, v in steps.items())):
        raise SnapshotError("Run ID, revision or step state is invalid")
    if not isinstance(state.get("format"), str) or state["format"] not in {"short", "clip", "video"}:
        raise SnapshotError("Run format is invalid")
    if not isinstance(state.get("topic"), str) or len(state["topic"]) > 10000:
        raise SnapshotError("Run topic is missing or invalid")
    if "version" in state and (type(state["version"]) is not int or state["version"] not in {2, 3, 4}):
        raise SnapshotError("Run schema version is unsupported")
    for key in ("approvals", "agent_overrides"):
        if key in state and not isinstance(state[key], dict):
            raise SnapshotError("Run review or assignment metadata is invalid")
    artifacts = registry.get("artifacts")
    if not isinstance(artifacts, list) or len(artifacts) > MAX_FILES or any(not isinstance(a, dict) for a in artifacts):
        raise SnapshotError("Artifact registry is incomplete or exceeds bound")
    for a in artifacts:
        if not isinstance(a.get("type"), str) or not a["type"]:
            raise SnapshotError("Artifact type is missing or invalid")
        if any(k in a and not isinstance(a[k], str) for k in ("file", "location")):
            raise SnapshotError("Artifact path or location is invalid")
        if "verified" in a and type(a["verified"]) is not bool:
            raise SnapshotError("Artifact verification flag is invalid")
        if "duration" in a and a["duration"] is not None and (
                type(a["duration"]) not in (int, float) or a["duration"] < 0):
            raise SnapshotError("Artifact duration is invalid")
    # Same projection consumed by the console, but this object is explicitly a
    # candidate, not a live coordinator observation. No approval inference.
    out = {k: state[k] for k in STATE_FIELDS if k in state}
    out["artifacts"] = [{k: a[k] for k in ARTIFACT_FIELDS if k in a} for a in artifacts]
    return out


def build(repo, commit):
    if not isinstance(commit, str) or not SHA.fullmatch(commit):
        raise SnapshotError("A full lowercase 40-character commit SHA is required")
    if git(repo, "cat-file", "-t", commit, maximum=32).strip() != b"commit":
        raise SnapshotError("Exact SHA does not identify a commit")
    root = tree(repo, commit, "runs").get("runs")
    if not root or root[:2] != ("040000", "tree"):
        raise SnapshotError("Committed runs directory is missing or not a tree")
    runs, evidence = [], []
    for run, entry in sorted(tree(repo, root[2]).items()):
        if entry[:2] == ("040000", "tree"):
            if not RUN.fullmatch(run) or len(runs) >= MAX_RUNS:
                raise SnapshotError("Run directory name or count is invalid")
            files = tree(repo, entry[2], "state.json", "artifacts.json")
            state = blob_json(repo, files.get("state.json"))
            artifacts = blob_json(repo, files.get("artifacts.json"))
            runs.append(project_run(run, state, artifacts))
            evidence.append({"run": run, "stateBlob": files["state.json"][2],
                             "artifactsBlob": files["artifacts.json"][2]})
        elif entry[0] not in REGULAR or entry[1] != "blob":
            # A symlink/submodule under runs is ambiguous, never evidence of zero.
            raise SnapshotError("Unexpected nonregular entry in committed runs directory")
    out = {"schema": 1, "kind": "offline-immutable-run-candidate", "commit": commit,
           "runsTree": root[2], "currentMainVerified": False,
           "snapshot": {"runs": runs}, "evidence": evidence}
    try:
        encoded = json.dumps(out, sort_keys=True, ensure_ascii=False, separators=(",", ":"),
                             allow_nan=False).encode("utf-8")
    except (ValueError, UnicodeError, RecursionError) as exc:
        raise SnapshotError("Run metadata cannot be safely encoded") from exc
    if len(encoded) > MAX_BUNDLE:
        raise SnapshotError("Immutable run candidate exceeds console safety bound")
    return out, encoded


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", type=Path, default=Path.cwd())
    p.add_argument("--commit", required=True)
    p.add_argument("--out", type=Path, help="Optional new private file; never overwrites")
    args = p.parse_args(argv)
    try:
        out, encoded = build(args.repo, args.commit)
        if args.out:
            # No symlink following or overwrite. Do not place this in public CI artifacts.
            fd = os.open(args.out, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(fd, "wb") as f:
                f.write(encoded + b"\n")
        print(f"Verified immutable commit {out['commit']}: {len(out['evidence'])} run(s). Current main not established.")
        return 0
    except (SnapshotError, OSError) as exc:
        # Never include the raw file path or malformed JSON data in CI logs.
        print(f"Snapshot check failed: {exc if isinstance(exc, SnapshotError) else 'cannot write new private output'}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
