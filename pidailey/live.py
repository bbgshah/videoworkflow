"""Verified ephemeral workspaces. No implicit trust in local branch or STATUS.md."""

import base64
import contextlib
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tempfile
from scripts import workflow as wf
from .packets import packet


def safe(name):
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}", name):
        raise ValueError("unsafe identifier")
    return name


def git_blob(data):
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


class Git:
    """Fetch into the object database only. Never touch the checkout or its index."""

    def __init__(self, repo):
        self.repo = repo

    def git(self, *args, data=None, env=None):
        return subprocess.run(
            ["git", *args],
            cwd=self.repo,
            input=data,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=True,
            env=env,
            timeout=180,
        ).stdout

    def refresh(self):
        self.git(
            "fetch",
            "--no-write-fetch-head",
            "--no-tags",
            "origin",
            "+refs/heads/main:refs/pidailey/current",
        )
        return self.current()

    def current(self):
        raw = self.git("ls-remote", "--exit-code", "origin", "refs/heads/main")
        head = raw.split()[0].decode()
        if head != self.git("rev-parse", "refs/pidailey/current").decode().strip():
            raise ValueError("main changed during operation, refresh")
        return head

    def metadata(self, head, paths):
        entries = self.git("ls-tree", "-z", head, "--", *paths)
        blobs = {}
        for item in entries.split(b"\0"):
            if item:
                meta, name = item.split(b"\t", 1)
                mode, kind, sha = meta.split()
                if mode != b"100644" or kind != b"blob":
                    raise ValueError("invalid metadata file")
                blobs[name.decode()] = sha.decode()
        if set(blobs) != set(paths):
            raise ValueError("missing live metadata")
        return self.read(head, blobs)

    def tree(self, head, run):
        raw = self.git(
            "ls-tree",
            "-rz",
            head,
            "--",
            "AGENTS.md",
            "agents",
            "roles",
            "skills",
            "workflow.json",
            "memory/retention-lessons.md",
            "scripts",
            "pidailey",
            "codevideo/presets",
            "codevideo/styles/learned",
            "codevideo/motion/learned",
            "runs/" + run,
        )
        result = {}
        for item in raw.split(b"\0"):
            if not item:
                continue
            meta, path = item.split(b"\t", 1)
            mode, _, oid = meta.split()
            if mode not in (b"100644", b"100755"):
                raise ValueError("unexpected non-regular file")
            result[path.decode()] = oid.decode()
        return result

    def read(self, head, paths):
        if not paths:
            return {}
        raw = io.BytesIO(
            self.git(
                "cat-file", "--batch", data=b"".join(v.encode() + b"\n" for v in paths.values())
            )
        )
        files = {}
        for name, oid in paths.items():
            got, kind, size = raw.readline().split()
            if got.decode() != oid or kind != b"blob" or int(size) > 8_388_608:
                raise ValueError("invalid or oversized input")
            files[name] = raw.read(int(size))
            if raw.read(1) != b"\n":
                raise ValueError("short read")
        return files

    def publish(self, head, files, message):
        with tempfile.TemporaryDirectory() as folder:
            env = dict(os.environ, GIT_INDEX_FILE=folder + "/index")
            self.git("read-tree", head, env=env)
            for name, data in files.items():
                oid = self.git("hash-object", "-w", "--stdin", data=data).strip().decode()
                self.git("update-index", "--add", "--cacheinfo", "100644", oid, name, env=env)
            tree = self.git("write-tree", env=env).strip().decode()
            commit = self.git("commit-tree", tree, "-p", head, "-m", message).strip().decode()
            if self.current() != head:
                raise ValueError("stale transaction")
            # Exact expected parent + a single child commit. No automatic rebase.
            self.git(
                "push",
                "--force-with-lease=refs/heads/main:" + head,
                "origin",
                commit + ":refs/heads/main",
            )
            if self.refresh() != commit:
                raise ValueError("ambiguous result, inspect remote before retry")
            return commit


class Composio:
    """Inject a connected batch function returning decoded GitHub API objects in order."""

    def __init__(self, batch):
        self.batch = batch

    def current(self):
        return self.batch([("GITHUB_GET_A_BRANCH", {"branch": "main"})])[0]["commit"]["sha"]

    refresh = current

    def tree(self, head, run):
        data = self.batch([("GITHUB_GET_A_TREE", {"tree_sha": head, "recursive": True})])[0]
        if data.get("truncated", True):
            raise ValueError("partial tree")
        return {
            e["path"]: e["sha"]
            for e in data["tree"]
            if e["mode"] in ("100644", "100755") and e["type"] == "blob"
        }

    def read(self, head, paths):
        result = {}
        names = list(paths)
        for i in range(0, len(names), 8):
            chunk = names[i : i + 8]
            items = self.batch(
                [("GITHUB_GET_REPOSITORY_CONTENT", {"ref": head, "path": n}) for n in chunk]
            )
            for name, item in zip(chunk, items, strict=True):
                if isinstance(item.get("content"), dict):
                    item = item["content"]
                if item["path"] != name or item["encoding"] != "base64":
                    raise ValueError("unexpected response")
                result[name] = base64.b64decode(item["content"])
                if item.get("sha") and git_blob(result[name]) != item["sha"]:
                    raise ValueError("metadata blob mismatch")
        return result


    def metadata(self, head, paths):
        return self.read(head, paths)


class Session:
    def __init__(self, source, cache):
        self.source = source
        self.cache = Path(cache)
        self.cache.mkdir(mode=0o700, parents=True, exist_ok=True)

    def brief(self, name):
        """Recorded progress only. No dependency or approval evaluation."""
        prefix = "runs/" + safe(name) + "/"
        head = self.source.refresh()
        paths = [prefix + "state.json", prefix + "artifacts.json"]
        data = self.source.metadata(head, paths)
        state, registry = (json.loads(data[p]) for p in paths)
        if state.get("run") != name or self.source.current() != head:
            raise ValueError("live metadata changed or mismatched")
        return dict(run=name, head=head, revision=state["revision"], readiness_checked=False,
                    steps={k: v["state"] for k, v in state["steps"].items()},
                    registered_artifacts=len(registry["artifacts"]))

    @contextlib.contextmanager
    def snapshot(self, name, step=None, *, all_reports=False, incoming=None):
        prefix = "runs/" + safe(name) + "/"
        head = self.source.refresh()
        tree = self.source.tree(head, name)
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)

            def sync(paths):
                need = {}
                for path in sorted(set(paths)):
                    if path.startswith("/") or ".." in PurePosixPath(path).parts or "\\" in path:
                        raise ValueError("unsafe snapshot path")
                    oid = tree[path]
                    if not re.fullmatch("[0-9a-f]{40}", oid):
                        raise ValueError("invalid blob")
                    dest = root / path
                    if dest.exists():
                        continue
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    blob = self.cache / oid
                    if not path.startswith("runs/") and blob.is_file() and wf.git_blob(blob) == oid:
                        dest.write_bytes(blob.read_bytes())
                    else:
                        need[path] = oid
                data = self.source.read(head, need)
                for path, oid in need.items():
                    if git_blob(data[path]) != oid:
                        raise ValueError("input changed or partial")
                    (root / path).write_bytes(data[path])
                    if not path.startswith("runs/"):
                        with tempfile.NamedTemporaryFile(dir=self.cache, delete=False) as temp:
                            temp.write(data[path])
                        os.replace(temp.name, self.cache / oid)

            sync(["workflow.json", prefix + "state.json", prefix + "artifacts.json"])
            run = wf.Run(root, name).load()
            if run.state.get("run") != name:
                raise ValueError("run identity mismatch")
            if step:
                plan = wf.context_files(run, step)
                files = [
                    *plan["instructions"],
                    *plan["skills"],
                    *plan["optional"],
                    *plan["inputs"],
                    *plan["verify_only"],
                ]
                sync([p for p in files if p in tree])
                for folder_name in plan.get("evidence_trees", []):
                    sync(p for p in tree if p.startswith(folder_name))
            if not step or all_reports:
                sync(p for p in tree if p.startswith(prefix))
            if not step or all_reports or plan.get("presets"):
                if "05-reference" in run.steps and run.modern():
                    index = "codevideo/presets/index.json"
                    sync([index])
                    catalog = wf.jload(root / index)
                    report = run.dir / run.step("05")["report"]
                    c = run.state.get("creative", {})
                    keys = set(c.get("presets", catalog["defaults"]).values())
                    if c.get("captionPreset") not in (None, "brand"):
                        keys.add(c["captionPreset"])
                    if incoming and step and run.step(step)["id"] == "05-reference":
                        text = wf.section(Path(incoming).read_text()) or ""
                        keys.update(re.findall(r"(?:motion|style)-[a-f0-9]{16}", text))
                    if report.is_file():
                        keys.update(
                            re.findall(r"(?:motion|style)-[a-f0-9]{16}", report.read_text())
                        )
                    sync(catalog["presets"][k]["path"] for k in keys if k in catalog["presets"])
            # Loading an outdated local controller would undermine a fresh snapshot.
            controller = "scripts/workflow.py"
            if controller in tree and wf.git_blob(Path(wf.__file__)) != tree[controller]:
                raise ValueError("local controller differs from main, refresh the runner")
            if self.source.current() != head:
                raise ValueError("snapshot expired")
            run.head = head
            run.tree = tree
            yield run

    def prepare(self, name, step, agent, *, preflight=None, **kwargs):
        with self.snapshot(name, step) as run:
            s = run.step(step)
            wf.check_agent(s, agent)
            for dep in s["inputs"]:
                key = dep.split(":")[0]
                report = run.dir / run.steps[key]["report"]
                if (
                    run.modern()
                    and run.st(key)["state"] == "done"
                    and (
                        not report.is_file()
                        or wf.file_sha256(report) != run.st(key).get("report_sha256")
                    )
                ):
                    raise ValueError("changed input: " + key)
            result = dict(head=run.head, blockers=run.blockers(s), **packet(run, step, **kwargs))
            if preflight is not None:
                result["preflight"] = preflight(run, s)
                if self.source.current() != run.head:
                    raise ValueError("main changed during preflight, refresh")
            return result

    def transact(self, name, step, agent, revision, expected_head, *, report=None, artifacts=()):
        """Claim or atomically complete a claimed step. Never manufacture approvals."""
        if not isinstance(self.source, Git):
            raise ValueError("atomic writes require a Git transport with expected-head support")
        with self.snapshot(name, step, all_reports=True, incoming=report) as run:
            if run.head != expected_head or run.state["revision"] != revision:
                raise ValueError("stale transaction")
            s = run.step(step)
            wf.check_agent(s, agent)
            if not run.modern():
                raise ValueError("legacy run: follow legacy procedure")
            for sid, spec in run.steps.items():
                if run.st(sid)["state"] == "done":
                    path = run.dir / spec["report"]
                    if not path.is_file() or wf.file_sha256(path) != run.st(sid).get(
                        "report_sha256"
                    ):
                        raise ValueError("changed upstream evidence: " + sid)
            if artifacts and report is None:
                raise ValueError("artifacts require completion")
            changed = [run.dir / "state.json"]

            def apply(action, *args):
                latest = wf.jload(run.dir / "state.json")["revision"]
                with contextlib.redirect_stdout(io.StringIO()):
                    rc = wf.main(
                        [
                            "--root",
                            str(run.root),
                            action,
                            "--run",
                            name,
                            "--agent",
                            agent,
                            "--expect-revision",
                            str(latest),
                            *args,
                        ]
                    )
                if rc:
                    raise ValueError("controller rejected " + action)

            for item in artifacts:
                if item["type"] not in s.get("produces", []):
                    raise ValueError("unexpected artifact")
                apply(
                    "artifact",
                    "add",
                    "--id",
                    item["id"],
                    "--type",
                    item["type"],
                    "--location",
                    item["location"],
                    "--file",
                    Path(item["path"]).name,
                    "--license",
                    item.get("license", ""),
                    "--source",
                    item.get("source", ""),
                )
                apply("artifact", "verify", "--id", item["id"], "--path", item["path"])
            if artifacts:
                changed.append(run.dir / "artifacts.json")
            if report is None:
                apply("claim", "--step", step)
            else:
                apply("complete", "--step", step, "--report", str(report))
                changed.append(run.dir / s["report"])
            files = {p.relative_to(run.root).as_posix(): p.read_bytes() for p in changed}
            commit = self.source.publish(
                run.head, files, f"{name} {agent} {s['id']} at revision {revision}"
            )
            actual = self.source.tree(commit, name)
            if actual != {**run.tree, **{k: git_blob(v) for k, v in files.items()}}:
                raise ValueError("transaction verification failed, reconcile")
            return {"commit": commit, "files": sorted(files)}
