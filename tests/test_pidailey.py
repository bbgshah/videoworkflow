"""Network-free integration tests, including real Git remotes and decoded media."""

import base64
import contextlib
from datetime import timedelta
import io
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from scripts import workflow as wf
from pidailey import desk, editorial, media, operations, packets, render
from pidailey.live import Composio, Git, Session
from pidailey.store import Journal, now
from pidailey.__main__ import parser, execute

ROOT = Path(__file__).resolve().parents[1]


class Sandbox(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.home = Path(t.name)
        self.root = self.home / "repo"
        for pattern in (
            "AGENTS.md",
            "workflow.json",
            "roles/*.md",
            "agents/*.md",
            "skills/*/SKILL.md",
            "codevideo/presets/index.json",
            "codevideo/*/learned/*.json",
        ):
            for p in ROOT.glob(pattern):
                dest = self.root / p.relative_to(ROOT)
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy(p, dest)
        self.j = Journal(self.home / "data", "default")
        self.addCleanup(self.j.db.close)

    def run_cmd(self, cmd, *args):
        with (
            contextlib.redirect_stdout(io.StringIO()),
            contextlib.redirect_stderr(io.StringIO()) as err,
        ):
            rc = wf.main(["--root", str(self.root), cmd, "--run", "demo", *args])
        self.assertEqual(rc, 0, err.getvalue())

    def run_state(self):
        return wf.Run(self.root, "demo").load()


class LiveTests(Sandbox):
    def setUp(self):
        super().setUp()
        self.run_cmd("init", "--agent", "Gemini", "--direction", "default")
        self.remote = self.home / "main.git"
        self.git("init", "-b", "main")
        self.git("config", "user.email", "test@example.invalid")
        self.git("config", "user.name", "Workflow Test")
        self.git("init", "--bare", str(self.remote))
        self.git("remote", "add", "origin", str(self.remote))
        self.commit()
        self.session = Session(Git(self.root), self.j.dir / "cache")

    def git(self, *args):
        return subprocess.check_output(["git", *args], cwd=self.root, stderr=subprocess.PIPE)

    def commit(self):
        self.git("add", ".")
        self.git("commit", "-m", "sample")
        self.git("push", "origin", "main")

    def test_atomic_and_fresh(self):
        p = self.session.prepare("demo", "01", "Gemini", budget=1)
        self.assertGreater(p["budget"]["over_by"], 0)
        self.assertIn("## Format", p["packet"])
        self.assertNotIn("roles/04-critic", str(p))
        self.session.transact("demo", "01", "Gemini", 1, p["head"])
        with self.assertRaisesRegex(ValueError, "stale"):
            self.session.transact("demo", "01", "Gemini", 1, p["head"])
        fresh = self.session.prepare("demo", "01", "Gemini")
        self.assertEqual(fresh["revision"], 2)
        file = self.home / "research.md"
        file.write_text("incomplete")
        with self.assertRaises(ValueError), contextlib.redirect_stderr(io.StringIO()):
            self.session.transact("demo", "01", "Gemini", 2, fresh["head"], report=file)
        self.assertEqual(self.session.source.current(), fresh["head"])
        file.write_text("Findings\n## Handoff\n- Decision: ocean | Reason: clear visual")
        result = self.session.transact("demo", "01", "Gemini", 2, fresh["head"], report=file)
        self.assertEqual(len(result["files"]), 2)
        p = self.session.prepare("demo", "02", "ChatGPT")
        self.assertIn("topic", str(p["blockers"]))
        self.assertEqual(p["handoffs"][0]["decisions"][0]["choice"], "ocean")
        self.assertIn("Findings", p["packet"])
        self.assertEqual(self.run_state().state["revision"], 1)  # local checkout untouched

    def test_context_budget_without_agent_usage_logging(self):
        # Prior private records remain intact, but neither preparing nor
        # reporting creates or aggregates agent usage measurements.
        import json
        legacy = {"tokens": 12, "source": "estimated"}
        with self.j.db:
            self.j.db.execute(
                "INSERT INTO events(kind,id,at,body) VALUES(?,?,?,?)",
                ("usage", "legacy", now().isoformat(), json.dumps(legacy)),
            )
        wf.jdump(self.j.dir / "profile.json", dict(repo=str(self.root), channel="default"))
        args = ["--home", str(self.j.dir.parent)]
        prepared = execute(parser().parse_args(args + [
            "prepare", "--run", "demo", "--step", "01", "--agent", "Gemini", "--budget", "1",
        ]))
        self.assertGreater(prepared["budget"]["estimated_tokens"], 0)
        self.assertGreater(prepared["budget"]["over_by"], 0)
        self.assertEqual(self.j.rows("usage"), [legacy])
        summary = execute(parser().parse_args(args + ["report"]))
        self.assertNotIn("usage", summary)
        self.assertIn("styles", summary)
        self.assertIn("experiments", summary)
        self.assertIn("due", summary)
        with self.assertRaisesRegex(ValueError, "retired"):
            self.j.add("usage", legacy)
        for command in (["record", "--kind", "usage", "--input", "unused.json"],
                        ["report", "--entries", "usage"]):
            with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
                parser().parse_args(args + command)
        self.assertEqual(self.j.rows("usage"), [legacy])

    def test_run_publication_requires_completed_approved_upload(self):
        wf.jdump(self.j.dir / "profile.json", dict(repo=str(self.root), channel="default"))
        record = self.home / "publication.json"
        wf.jdump(record, dict(video="fixture", published=now().isoformat()))
        with self.assertRaisesRegex(ValueError, "completed upload with current final approval"):
            execute(parser().parse_args([
                "--home", str(self.j.dir.parent), "record", "--run", "demo",
                "--kind", "publication", "--input", str(record),
            ]))
        self.assertEqual(self.j.rows("publication"), [])

    def test_remote_outage_and_assignment(self):
        with self.assertRaises(wf.Err):
            self.session.prepare("demo", "01", "Claude")
        self.remote.rename(self.home / "gone")
        with self.assertRaises(subprocess.CalledProcessError):
            self.session.prepare("demo", "01", "Gemini")

    def test_composio_batches_and_cache(self):
        calls = []
        source = self.session.source
        head = source.refresh()
        tree = source.tree(head, "demo")

        def batch(items):
            calls.append(items)
            results = []
            for slug, args in items:
                if slug == "GITHUB_GET_A_BRANCH":
                    results.append({"commit": {"sha": head}})
                elif slug == "GITHUB_GET_A_TREE":
                    results.append(
                        {
                            "truncated": False,
                            "tree": [
                                dict(type="blob", path=p, sha=v, mode="100644")
                                for p, v in tree.items()
                            ],
                        }
                    )
                else:
                    p = args["path"]
                    results.append(
                        dict(
                            path=p,
                            encoding="base64",
                            content=base64.b64encode((self.root / p).read_bytes()),
                        )
                    )
            return results

        session = Session(Composio(batch), self.j.dir / "cache")
        session.prepare("demo", "01", "Gemini")
        calls.clear()
        session.prepare("demo", "01", "Gemini")
        self.assertEqual(
            sorted(args["path"] for call in calls for _, args in call if "path" in args),
            ["runs/demo/artifacts.json", "runs/demo/state.json"],
        )

        calls.clear()
        self.assertFalse(session.brief("demo")["readiness_checked"])
        self.assertFalse(any(slug == "GITHUB_GET_A_TREE" for call in calls for slug, _ in call))
        self.assertEqual([args["path"] for call in calls for _, args in call if "path" in args],
                         ["runs/demo/state.json", "runs/demo/artifacts.json"])

    def test_brief_status_live_and_no_reports(self):
        with patch.object(self.session.source, "tree", side_effect=AssertionError("no listing")):
            first = self.session.brief("demo")
            self.run_cmd("claim", "--step", "01", "--agent", "Gemini")
            self.commit()
            second = self.session.brief("demo")
        self.assertGreater(second["revision"], first["revision"])
        self.assertEqual(second["steps"]["01-research"], "claimed")
        self.assertNotIn("ready", second)
        self.assertNotIn("approvals", second)

    def test_preflight_reuses_one_snapshot_and_checks_freshness(self):
        def moved(run, step):
            (self.root / "note").write_text("parallel update")
            self.commit()
            return {}
        with self.assertRaisesRegex(ValueError, "main changed"):
            self.session.prepare("demo", "01", "Gemini", preflight=moved)
        wf.jdump(self.j.dir / "profile.json", dict(channel="default", repo=str(self.root), workers=[]))
        reads = []
        raw = Git.read
        def trace(git, head, paths):
            reads.extend(paths)
            return raw(git, head, paths)
        with patch.object(Git, "read", trace):
            result = execute(parser().parse_args([
                "--home", str(self.j.dir.parent), "prepare", "--run", "demo", "--step", "01",
                "--agent", "Gemini"]))
        self.assertIn("preflight", result)
        self.assertEqual(reads.count("runs/demo/state.json"), 1)
        self.assertEqual(reads.count("runs/demo/artifacts.json"), 1)
        self.assertNotIn("roles/10-package.md", reads)
        self.assertNotIn("skills/clip/SKILL.md", reads)
        self.assertNotIn("docs/production-reference.md", reads)

    def test_preflight_probes_only_needed_artifacts(self):
        run = self.run_state()
        run.arts["artifacts"] = [dict(id=k,type=k) for k in ("thumbnail","narration")]
        seen = []
        def probe(a):
            seen.append(a["id"])
            return {}
        operations.check_health(run, probe, kinds=["thumbnail"])
        self.assertEqual(seen, ["thumbnail"])

    def test_checkpoint(self):
        wf.jdump(self.j.dir / "profile.json", dict(channel="default", repo=str(self.root)))
        self.run_cmd("claim", "--step", "01", "--agent", "Gemini")
        self.commit()
        stamp = self.session.source.refresh()
        report = self.home / "draft"
        report.write_text("research")
        wf.jdump(self.home / "job", dict(next="rank", outputs=[str(report)]))

        def call(action, *args):
            return execute(
                parser().parse_args(
                    [
                        "--home",
                        str(self.j.dir.parent),
                        action,
                        "--agent",
                        "Gemini",
                        "--step",
                        "01",
                        "--run",
                        "demo",
                        *args,
                    ]
                )
            )

        call("checkpoint", "--revision", "2", "--head", stamp, "--input", str(self.home / "job"))
        self.assertEqual(call("resume")["next"], "rank")
        report.write_text("corrupt")
        with self.assertRaises(ValueError):
            call("resume")

    def test_dispatch_dedupe(self):
        calls = []

        def receive(cfg, op, data):
            if op == "capabilities":
                return [
                    dict(
                        connected=True,
                        authorized=True,
                        steps=["01-research"],
                        tools=[],
                        cost_usd=0,
                        remaining=2,
                        agent="Gemini",
                        level="reasoning",
                        model="M",
                        at=now().isoformat(),
                    )
                ]
            calls.append(data)
            return dict(accepted=True, key=data["key"])

        with patch.object(operations, "adapter", receive):
            cfg = dict(channel="default", dispatch_steps=["01-research"])
            for i in range(2):
                operations.dispatch(self.session, self.j, cfg, "demo", True)
                (self.root / "note").write_text(str(i))
                self.commit()
            self.assertEqual(len(calls), 1)

    def test_provider_execution_units_fail_closed(self):
        candidate = dict(
            connected=True, authorized=True, steps=["01-research"], tools=[],
            cost_usd=0, agent="Gemini", level="reasoning", model="M", at=now().isoformat(),
        )
        invalid = [None, True, False, "1", 0, -1, float("inf"), float("nan")]
        rows = [candidate] + [dict(candidate, remaining=v) for v in invalid]
        rows += [dict(candidate, remaining=2, cost_usd=1),
                 dict(candidate, remaining=2, authorized=False),
                 dict(candidate, remaining=2, at=(now() - timedelta(minutes=6)).isoformat())]
        good = dict(candidate, remaining=1.5)
        with patch.object(operations, "adapter", return_value=rows + [good]):
            self.assertEqual(operations.discover({}), [good])
        run = self.run_state()
        fail = operations.preflight(run, "01", {}, [dict(candidate, remaining=True)], [], self.home)
        self.assertIn("no authorized available zero-cost route", fail["errors"])
        ok = operations.preflight(run, "01", {}, [good], [], self.home)
        self.assertEqual(ok["model"], "M")

    def test_review_and_impact(self):
        run = self.run_state()
        self.assertTrue(self.j.review(run, "topic")["first"])
        (run.dir / "01-research.md").write_text("new idea")
        self.assertIn("new idea", self.j.review(run, "topic")["changes"]["01-research.md"]["diff"])
        self.assertIn("12-upload", packets.impact(run, ["04"])["steps"])
        self.assertNotIn("01-research", packets.impact(run, ["04"])["steps"])

    def test_graph_activation(self):
        cfg = wf.jload(self.root / "workflow.json")
        graph = {s["id"]: s["deps"] for s in cfg["steps"]}
        draft = dict(type="pidailey-studio-draft", version=1, drafts=dict(blueprint=graph))
        graph["12-upload"].append("01-research")
        digest = desk.proposal(draft, self.root)["digest"]
        with self.assertRaises(ValueError):
            desk.activate(draft, digest, self.root)
        shutil.rmtree(self.root / "runs")
        with self.assertRaises(ValueError):
            desk.activate(draft, "stale", self.root)
        self.assertEqual(desk.activate(draft, digest, self.root)["activated_local"], digest)
        self.assertEqual(packets.lint(self.root), [])

    def test_live_multichannel_isolation(self):
        wf.jdump(
            self.j.dir / "profile.json", dict(repo=str(self.root), channel="default", runs=["demo"])
        )
        other = self.j.dir.parent / "second"
        other.mkdir()
        wf.jdump(other / "profile.json", dict(repo=str(self.root), channel="second", runs=["demo"]))
        with self.assertRaisesRegex(ValueError, "another channel"):
            execute(
                parser().parse_args(
                    [
                        "--home",
                        str(self.j.dir.parent),
                        "--channel",
                        "second",
                        "status",
                        "--run",
                        "demo",
                    ]
                )
            )

    def test_current_input_requires_verified_hash(self):
        self.run_cmd("claim", "--step", "01", "--agent", "Gemini")
        report = self.root / "runs/demo/01-research.md"
        report.write_text("original\n## Handoff\n- checked")
        self.run_cmd("complete", "--step", "01", "--agent", "Gemini")
        report.write_text("altered\n## Handoff\n- replaced")
        self.commit()
        with self.assertRaisesRegex(ValueError, "changed input"):
            self.session.prepare("demo", "02", "ChatGPT")

    def test_channel_worker_and_artifacts(self):
        driver = self.home / "worker.py"
        driver.write_text("""import json,sys,datetime
data=json.load(sys.stdin)
if data["action"]=="probe":
 result=dict(connected=True,authorized=True,remaining=1,agent=data['agent'],steps=['01-research'],
  tools=['research'],level='reasoning',model='writer',cost_usd=0,at=datetime.datetime.now(datetime.timezone.utc).isoformat())
else:
 result=dict(accepted=True,key=data["key"])
print(json.dumps(dict(result=result,channel=data["channel"])))""")
        import sys

        profile = dict(
            channel="default",
            workers=["Gemini"],
            dispatch_steps=["01-research"],
            adapters={"worker.Gemini": [sys.executable, str(driver)]},
        )
        result = operations.dispatch(self.session, self.j, profile, "demo", True)
        self.assertTrue(result[0]["receipt"]["accepted"])
        profile["steps"] = {"01-research": dict(tools=["missing"])}
        blocked = operations.dispatch(self.session, self.j, profile, "demo", True)
        self.assertNotIn("receipt", blocked[0])
        self.assertTrue(blocked[0]["errors"])
        run = self.run_state()
        demo = self.home / "cloud/demo"
        demo.mkdir(parents=True)
        f = demo / "voice"
        f.write_bytes(b"abc")
        run.arts["artifacts"] = [
            dict(
                type="narration",
                file="voice",
                id="a",
                verified=True,
                sha256=wf.file_sha256(f),
                size=3,
            )
        ]
        profile["synced_artifacts"] = str(demo.parent)

        def probe(item):
            return operations.adapter(profile, "artifact", dict(run="demo", artifact=item))

        for content, expected in [(b"abc", "ok"), (b"def", "changed"), (None, "unavailable")]:
            if content:
                f.write_bytes(content)
            else:
                f.unlink()
            self.assertEqual(operations.check_health(run, probe)[0]["status"], expected)

    def test_private_desk(self):
        snapshot = desk.dashboard(self.j, self.session, "demo")
        self.assertEqual(snapshot["live"]["ready"], ["01-research"])
        self.assertIn("12-upload", snapshot["graph"])
        self.assertNotIn("stats", snapshot)
        self.assertIn("performance", snapshot)
        self.assertIn("library", snapshot)
        html = (ROOT / "pidailey/desk.html").read_text()
        self.assertNotIn('id="Usage"', html)
        self.assertIn('id="Styles"', html)


class Learning(Sandbox):
    @unittest.skipUnless(shutil.which("node"), "Node required for local desk callback test")
    def test_local_library_save_confirms_revision(self):
        # Exercise the actual inline callback with a synthetic API, including
        # malformed success responses. No network/server data is used.
        html = (ROOT / "pidailey/desk.html").read_text()
        body = html.split("save:async library=>{", 1)[1].split("\n   }", 1)[0]
        script = """import assert from 'node:assert/strict';
let revision=4, reply={revision:5}, sent=[];
const api=async (route,body)=>{sent.push([route,body]);return reply};
const save=async library=>{""" + body + """};
assert.equal(await save({versions:[]}),true);
assert.equal(revision,5);assert.equal(sent[0][1].revision,4);
reply={revision:7};await assert.rejects(save({versions:[]}),/not confirmed/);
assert.equal(revision,5);assert.equal(sent[1][1].revision,5);
reply={revision:6};assert.equal(await save({versions:[]}),true);
assert.equal(revision,6);assert.equal(sent[2][1].revision,5);
"""
        subprocess.run(["node", "--input-type=module", "-e", script], check=True)

    def test_channel_and_metrics(self):
        other = Journal(self.home / "data", "other")
        self.assertEqual(other.metrics(), [])
        other.db.close()
        self.j.add(
            "publication", dict(video="v", published=(now() - timedelta(days=29)).isoformat())
        )
        self.assertEqual(len(list(self.j.due())), 3)

        def fetch(job):
            return [
                dict(
                    observed=True,
                    at=now().isoformat(),
                    source="test",
                    kind="hook",
                    video="v",
                    experiment="length",
                    variant="A",
                    sample=200,
                    score=80,
                    outcome=60,
                    hours=job["hours"],
                )
            ]

        self.assertEqual(len(self.j.learn(fetch)), 3)
        self.assertEqual(self.j.learn(fetch), [])
        self.assertEqual(self.j.experiments()[0]["videos"], 1)
        with self.assertRaises(ValueError):
            self.j.add("metric", {"observed": False})

    def test_upload_reservation_is_not_repeatable(self):
        self.assertFalse(self.j.reserve_upload("demo", "a"*64)["uploaded"])
        other = Journal(self.j.dir.parent, self.j.channel)
        with self.assertRaisesRegex(ValueError, "already reserved"):
            other.reserve_upload("other-run", "a"*64)
        other.db.close()

    def test_unresolved(self):
        with self.assertRaises(ZeroDivisionError):
            self.j.once("job", lambda: 1 / 0)
        with self.assertRaisesRegex(ValueError, "reconcile"):
            self.j.once("job", lambda: "oops")

    def test_editorial(self):
        data = dict(
            lines=["Why 45?", "It took 45 years."],
            hook="Why 45?",
            payoff="It took 45 years.",
            words=[dict(word="Why", start=0, end=0.4), dict(word="45", start=0.5, end=1)],
            scenes=[
                dict(word=0, objects=[dict(id="car", palette="red")]),
                dict(word=1, objects=[dict(id="car", palette="blue")]),
            ],
            evidence=[
                dict(line=2, url="https://example.org", source_text="35 years", quote="35 years")
            ],
            scores={"hook": 80},
        )
        history = [dict(kind="hook", score=80, outcome=60, sample=100) for _ in range(5)]
        out = editorial.evaluate(data, history, [dict(video="a", hook="Why 45?")])
        self.assertEqual(out["scoring"]["hook"]["calibrated"], 70)
        self.assertTrue(out["continuity"] and out["similar"])
        self.assertEqual(out["timeline"][0]["seconds"], 0.5)
        self.assertEqual(out["citations"][1]["citations"][0]["missing_numbers"], ["45"])
        self.assertTrue(out["payoff"]["present_at_end"])

    def test_conflict_and_scope(self):
        path = self.root / "roles/02-hook.md"
        with path.open("a") as f:
            f.write("\nMust count all hooks.\nNever count all hooks.\n")
        self.assertIn("conflict", str(packets.lint(self.root)))
        chosen, omitted = packets.sections(
            "# Skill\n## Hooks\nDo this.\n## Export\nLater.", "hooks"
        )
        self.assertIn("Do this", chosen)
        self.assertEqual(omitted, ["## Export"])


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "requires FFmpeg")
class RenderTests(Sandbox):
    def test_resume_and_review(self):
        def color(name, color):
            path = self.home / name
            media.ff(
                "-f",
                "lavfi",
                "-i",
                f"color=c={color}:s=64x64:r=30:d=1.2",
                "-c:v",
                "libx264",
                "-y",
                path,
            )
            return str(path)

        blue = color("blue.mp4", "blue")
        white = color("white.mp4", "white")
        self.assertTrue(media.motion(blue, white)["regressions"])
        self.assertTrue(media.motion(blue)["static_intervals"])
        thumb = self.home / "test.png"
        media.ff("-i", blue, "-frames:v", 1, "-threads", 1, thumb)
        self.assertTrue(media.thumbnail(thumb, self.home / "preview")[0]["low_contrast"])
        wav = self.home / "voice.wav"
        media.ff("-f", "lavfi", "-i", "sine=d=2", "-af", "volume=3", wav)
        self.assertTrue(media.sound_review(wav, dict(script="one", recognized="two"))["transcript"])
        scenes = [dict(id="a", source=blue, seconds=1), dict(id="b", source=white, seconds=1)]

        def build(check=lambda: None, **kwargs):
            return render.render(
                scenes, self.home / "segments", {"channel": "demo"}, "short", check, **kwargs
            )

        with self.assertRaises(StopIteration):
            build(iter([True, True]).__next__)
        parts = build()["completed"]
        self.assertEqual([p["reused"] for p in parts], [True, False])
        scenes[1]["source"] = blue
        parts = build(output=self.home / "out.mp4", audio=wav)["completed"]
        self.assertEqual([p["reused"] for p in parts], [True, False])
        (self.home / "segments" / (parts[0]["key"] + ".mp4")).write_bytes(b"bad")
        self.assertFalse(build()["completed"][0]["reused"])


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "requires FFmpeg")
class LaneSimulation(Sandbox):
    """Disposable owner inputs, generated test media, no connector calls or uploads."""

    def test_all_three_formats(self):
        for fmt in ("short", "clip", "video"):
            with self.subTest(fmt=fmt):
                self.simulate(fmt)
                shutil.rmtree(self.root / "runs")

    def simulate(self, fmt):
        clip = fmt == "clip"
        self.run_cmd("init", "--format", fmt, "--agent", "Muse" if clip else "Gemini", *([] if clip else ["--direction", "default"]))
        wav = self.home / "tone.wav"
        video = self.home / "synthetic.mp4"
        thumb = self.home / "thumb.svg"
        thumb.write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
        words = self.home / "alignment.json"
        wf.jdump(words, {"words": [{"word": "sample", "start": 0.1, "end": 0.9}]})
        media.ff(
            "-f",
            "lavfi",
            "-i",
            "sine=duration=" + ("15.1" if clip else "1"),
            "-af",
            "volume=3",
            "-y",
            wav,
        )
        size = "1920x1080" if fmt == "video" else "1080x1920"
        media.ff(
            "-f",
            "lavfi",
            "-i",
            "color=s=" + size + ":r=30",
            "-i",
            wav,
            "-threads",
            1,
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-c:a",
            "aac",
            "-shortest",
            "-y",
            video,
        )
        for sid, step in self.run_state().steps.items():
            run = self.run_state()
            if run.st(sid)["state"] == "skipped":
                continue
            if not run.gate_approved(step):
                gate = step["gate"]
                quote = {"final": "upload now", "render": "internal"}.get(gate, "synthetic yes")
                self.run_cmd(
                    "approve",
                    "--gate",
                    gate,
                    "--owner-authorized",
                    "--quote",
                    quote,
                    "--expect-revision",
                    str(run.state["revision"]),
                    *(["--backend", "internal"] if gate == "render" else []),
                )
            run = self.run_state()
            self.assertFalse(run.blockers(step))
            self.assertEqual(packets.packet(run, sid)["step"], sid)
            flags = ("--agent", step["agent"], "--step", sid)
            self.run_cmd("claim", *flags)
            if sid == "06-art":
                plan = wf.jload(ROOT / "codevideo/examples/plan.json")
                plan["format"] = fmt
                plan.update(wf.plan_controls(run.state["creative"]), character="Scout", environment="Harbor")
                (run.dir / "art").mkdir()
                wf.jdump(run.dir / "art/plan.json", plan)
            for kind in step.get("produces", []):
                f = dict(narration=wav, thumbnail=thumb, timestamps=words, final_video=video)[kind]
                args = ("--id", kind, "--agent", step["agent"])
                self.run_cmd(
                    "artifact",
                    "add",
                    *args,
                    "--file",
                    f.name,
                    "--type",
                    kind,
                    "--location",
                    "https://example.invalid/" + kind,
                )
                self.run_cmd("artifact", "verify", *args, "--path", str(f))
            (run.dir / step["report"]).write_text(
                "Simulation only\nVerdict: PASS\nStyle review: PASS\nStyle evidence: 0s simulated review\n## Handoff\n- Character: Scout\n- Environment: Harbor\n- Audience: Curious viewers\n- Hook: Why?\n- Emotion: Surprise\n- Voice: Measured\n- Promise: Journey"
            )
            self.run_cmd("complete", *flags)
        self.assertEqual(self.run_state().st("12-upload")["state"], "done")
        self.assertEqual(wf.validate(self.root), ([], []))
class CreativeFlow(Sandbox):
    def test_no_implicit_direction(self):
        with contextlib.redirect_stderr(io.StringIO()) as err:
            rc = wf.main(["--root", str(self.root), "init", "--run", "demo", "--agent", "Gemini"])
        self.assertEqual(rc, 2)
        self.assertIn("Do you have a reference video?", err.getvalue())
        self.assertFalse((self.root / "runs/demo").exists())

    def test_reference_first_and_shared_brief(self):
        self.run_cmd("init", "--format", "video", "--agent", "Gemini",
                     "--reference", "https://youtu.be/abcdefghijk?si=drop")
        run = self.run_state()
        self.assertEqual([s["id"] for s in run.available()], ["05-reference"])
        self.assertIn("dependency 05-reference not done", run.blockers(run.step("01")))
        self.assertFalse(run.step("05")["gate"])
        self.assertNotIn("si=", run.state["reference"])
        self.run_cmd("claim", "--agent", "Muse", "--step", "05")
        ids = wf.jload(self.root / "codevideo/presets/index.json")["defaults"]
        receipt = f"- Codevideo {'a'*40} {ids['motion']} {ids['style']}"
        (run.dir / "05-reference.md").write_text(
            "## Handoff\n- Look: Backlit harbor\n- Decision: Rim light | Reason: clarity\n" + receipt)
        self.run_cmd("complete", "--agent", "Muse", "--step", "05")
        run = self.run_state()
        self.assertEqual([s["id"] for s in run.available()], ["01-research"])
        self.assertEqual(run.state["creative"]["presets"], ids)
        self.assertIn("Rim light", packets.packet(run, "01")["packet"])
        self.assertIn("Backlit harbor", packets.packet(run, "03")["packet"])
        self.assertIn("03-script", packets.impact(run, ["05"])["steps"])
        self.run_cmd("recover", "--step", "05", "--owner-authorized", "--quote", "redo",
                     "--reason", "incorrect analysis", "--expect-revision", str(run.state["revision"]))
        self.assertNotIn("Backlit harbor", wf.creative_brief(self.run_state()))
        self.assertEqual(self.run_state().state["creative"], {"mode": "reference"})

    def test_original_and_waiver(self):
        self.assertEqual(wf.direction(self.root, "original")["captionPreset"], "brand")
        self.run_cmd("init", "--agent", "Gemini", "--reference", "https://youtu.be/abcdefghijk")
        self.run_cmd("skip-reference", "--owner-authorized", "--quote", "skip",
                     "--reason", "access", "--expect-revision", str(self.run_state().state["revision"]))
        run = self.run_state()
        self.assertEqual(run.state["creative"]["mode"], "default")
        self.assertEqual(run.available()[0]["id"], "01-research")

    def test_independent_caption_archive_and_retained_run(self):
        from codevideo import library, learn
        controls = dict(palette=["#112233", "#F0F0F0"],
                        captionEstimate=dict(baseline=.79, letterHeight=.03))
        ids, updates = learn.prepare(self.root, {"style": controls}, 12)
        learn.install(self.root, updates)
        donor = ids["style"]
        selection = dict(presets=library.listing(self.root)["defaults"], captionPreset=donor,
                         name="private name", palette=["#000000", "#FFFFFF"])
        path = self.home / "pick.json"
        wf.jdump(path, selection)
        self.run_cmd("init", "--agent", "Gemini", "--direction", "saved", "--selection", str(path))
        run = self.run_state()
        self.assertNotIn("private name", wf.creative_brief(run))
        self.assertEqual(run.state["creative"]["caption"]["baseline"], .79)
        library.change(self.root, "archive", donor, donor)
        self.assertNotIn(donor, library.listing(self.root)["entries"])
        self.assertEqual(wf.codevideo_pair(run), selection["presets"])
        with self.assertRaisesRegex(wf.Err, "archived"):
            wf.direction(self.root, "saved", selection)
        with self.assertRaisesRegex(ValueError, "Retained usage"):
            library.change(self.root, "delete", donor, donor)
        key = selection["presets"]["motion"]
        with self.assertRaises(ValueError):
            library.change(self.root, "archive", key, key)
        library.change(self.root, "restore", donor, donor)
        self.assertIn(donor, library.listing(self.root)["entries"])

    def test_private_versions_and_measured_outcomes(self):
        self.j.save_library({"favorite": "", "versions": []}, 0)
        with self.assertRaises(ValueError):
            self.j.save_library({}, 0)
        c = wf.plan_controls(wf.direction(self.root, "default"))
        self.j.add("publication", dict(published=now().isoformat(), video="v", controls=c))
        for hours, value in ((24, 49), (24, 62), (168, 67)):
            self.j.add("metric", dict(video="v", kind="retention", hours=hours, score=99,
                                      observed=True, at=now().isoformat(), sample=10,
                                      outcome=value, source="fixture"))
        group, = self.j.style_report()
        self.assertEqual(group["uploads"], 1)
        self.assertEqual(group["metrics"]["retention · 24h"], dict(meanPct=62, videos=1))
        self.assertEqual(group["metrics"]["retention · 168h"]["meanPct"], 67)
        # Both reports share the exact observation retrieval but retain their
        # distinct window semantics, even when data arrives via learning.
        self.assertEqual(self.j.metrics()[0]["outcome"], 67)
        row = dict(video="v", kind="retention", hours=24, score=99,
                   observed=True, at=now().isoformat(), sample=10,
                   outcome=64, source="fixture-learning")
        self.j.add("learning", dict(video="v", hours=24, metrics=[row]))
        self.assertEqual(self.j.metrics()[0]["outcome"], 64)
        group, = self.j.style_report()
        self.assertEqual(group["metrics"]["retention · 24h"]["meanPct"], 64)
        self.assertEqual(group["metrics"]["retention · 168h"]["meanPct"], 67)


    def test_handoff_ownership(self):
        with self.assertRaisesRegex(wf.Err, "Hook"):
            wf.decisions("02-hooks", "## Handoff\n- Audience: families\n")
        fields = wf.decisions("10-package", "## Handoff\n- Hook: wrong\n- Promise: a reveal\n")
        self.assertEqual(fields, {"Promise": "a reveal"})

    def test_measured_style_from_decoded_frames(self):
        import hashlib
        from codevideo.analysis.extract import extract
        try:
            import cv2  # noqa: F401
        except ImportError:
            self.skipTest("Optional learning environment required")
        video = self.home / "motion.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                        "testsrc2=size=320x180:duration=2:rate=12", "-c:v", "libx264",
                        str(video)], check=True)
        report = dict(schema="rea_video.breakdown.v1", source=dict(
            width=320, height=180, fps=12, duration=2,
            sha256_head=hashlib.sha256(video.read_bytes()).hexdigest()),
            shots=[dict(start=0, end=1), dict(start=1, end=2)])
        recipes, count = extract(video, report, "both")
        self.assertEqual(count, 24)
        metrics = recipes["style"]["composition"]
        self.assertEqual(set(metrics), {"luma","contrast","saturation","edgeDensity","edgeX","edgeY"})
        self.assertTrue(all(0 < v < 1 for v in metrics.values()))
        check = wf.style_check(video, 2, dict(palette=recipes["style"]["palette"],
                                             composition=metrics, beatSeconds=1))
        self.assertEqual(check["samples"], 8)
        self.assertAlmostEqual(check["luma"], metrics["luma"], delta=.1)
        self.assertGreater(check["meanFrameChange"], 0)
