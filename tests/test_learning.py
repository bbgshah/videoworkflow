import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from codevideo import learn
from codevideo.analysis.extract import analysis_size, movement, style

PALETTE = {"style": {"palette": ["#101010", "#F0F0F0"], "captionEstimate": None}}


class Learning(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name).resolve()
        self.index = self.root / learn.INDEX
        self.index.parent.mkdir(parents=True)
        self.index.write_text(
            learn.encoded({"schema": "pidailey.catalog.v1", "presets": {}})
        )

    def test_default_cli_publishes_both_after_checks_and_bundle_is_pending(self):
        import io
        from contextlib import redirect_stdout

        report = self.root / "breakdown.json"
        video = self.root / "private.mp4"
        video.write_bytes(b"not public")
        report.write_text(
            json.dumps(
                {
                    "schema": "rea_video.breakdown.v1",
                    "source": {
                        "width": 1080,
                        "height": 1920,
                        "duration": 2,
                        "fps": 30,
                        "path": "private.mp4",
                    },
                    "shots": [{"start": 0, "end": 2}],
                }
            )
        )
        index = json.loads((learn.ROOT / learn.INDEX).read_text())
        ids = index["defaults"]
        recipes = {
            kind: json.loads((learn.ROOT / index["presets"][key]["path"]).read_text())[
                "controls"
            ]
            for kind, key in ids.items()
        }

        def invoke(*flags):
            out = io.StringIO()
            with redirect_stdout(out):
                learn.main([str(video), *flags])
            self.assertNotIn("private.mp4", out.getvalue())
            return json.loads(out.getvalue())

        with (
            patch.object(learn, "analyze", return_value=report),
            patch.object(learn, "extract", return_value=(recipes, 60)) as extract,
            patch.object(learn.subprocess, "run") as verify,
            patch.object(learn, "publish", return_value=(ids, [], "b" * 40)) as publish,
        ):
            verify.side_effect = ValueError("render failed")
            with self.assertRaisesRegex(ValueError, "render failed"):
                invoke()
            publish.assert_not_called()
            verify.side_effect = None
            result = invoke()
            self.assertEqual(extract.call_args.args[-1], "both")
            self.assertEqual(publish.call_args.args[1:], (recipes, 60))
            self.assertEqual(
                result["handoff"],
                f"- Codevideo {'b' * 40} {ids['motion']} {ids['style']}",
            )
            bundle = self.root / "connector.json"
            pending = invoke("--bundle", str(bundle))
            self.assertIsNone(pending["commit"])
            self.assertNotIn("handoff", pending)
            self.assertIn("pending", pending["status"])
            self.assertEqual(json.loads(bundle.read_text())["presets"], ids)
            self.assertEqual(publish.call_count, 1)
            publish.side_effect = RuntimeError("No access")
            with self.assertRaisesRegex(RuntimeError, "No access"):
                invoke()

    def test_measurement_size(self):
        self.assertEqual(analysis_size({"width": 1080, "height": 1920}), (480, 852))
        self.assertEqual(
            analysis_size({"width": 1920, "height": 1080, "rotation": 90}), (480, 852)
        )
        self.assertEqual(analysis_size({"width": 1920, "height": 1080}), (480, 270))
        self.assertEqual(analysis_size({"width": 320, "height": 180}), (320, 180))

    def test_committed_catalog(self):
        root = learn.ROOT
        index = json.loads((root / learn.INDEX).read_text())
        self.assertEqual(index["schema"], "pidailey.catalog.v1")
        self.assertEqual(set(index["defaults"]), {"motion", "style"})
        for kind, preset in index["defaults"].items():
            self.assertTrue(preset.startswith(kind + "-"))
            self.assertIn(preset, index["presets"])
        files = set()
        for key, meta in index["presets"].items():
            kind = key.partition("-")[0]
            self.assertIn(kind, ("motion", "style"))
            directory = "styles" if kind == "style" else "motion"
            path = root / "codevideo" / directory / "learned" / (key + ".json")
            self.assertIn(meta["sampledFrames"], range(2, 721))
            controls = json.loads(path.read_text())["controls"]
            expected = learn.entry(kind, controls, meta["sampledFrames"])
            self.assertEqual(expected, (key, meta, path.read_bytes().decode("utf8")))
            files.add(path)
        self.assertEqual(files, set((root / "codevideo").glob("*/learned/*.json")))

    def test_dedup_and_repair_guard(self):
        first, updates = learn.prepare(self.root, PALETTE, 20)
        learn.install(self.root, updates)
        for count in [20, 10]:
            self.assertEqual(learn.prepare(self.root, PALETTE, count), (first, {}))
        second, improved = learn.prepare(self.root, PALETTE, 40)
        self.assertEqual(first, second)
        self.assertEqual(list(improved), [learn.INDEX])
        learn.install(self.root, improved)
        self.assertEqual(
            json.loads(self.index.read_text())["presets"][first["style"]][
                "sampledFrames"
            ],
            40,
        )
        (self.root / next(path for path in updates if path != learn.INDEX)).write_text(
            "tampered"
        )
        with self.assertRaisesRegex(ValueError, "damaged"):
            learn.prepare(self.root, PALETTE, 50)

    def test_transition_allowlist_and_insufficient_motion(self):
        shots = [
            {
                "start": i,
                "end": i + 1,
                "features": {"zoom_per_s": 100, "text": "PRIVATE"},
                "transition_in": "PRIVATE",
            }
            for i in range(2)
        ]
        energy = [[i + 1] for i in range(8)]
        rec = movement(shots, energy)
        self.assertNotIn("PRIVATE", learn.encoded(rec))
        self.assertEqual(rec["transitions"], {"other": 1})
        self.assertEqual(rec["zoom"], 0.12)
        self.assertEqual(rec["curve"][-1], 1)
        with self.assertRaises(ValueError):
            movement(shots, [[0]] * 8)
        with self.assertRaises(ValueError):
            movement(shots, [[]] * 8)

    def test_color_and_caption_reduction(self):
        from collections import Counter

        rec = style(Counter({511: 40, 0: 50}), [(8, 0.75, 0.03)] * 4)
        self.assertEqual(rec["palette"], PALETTE["style"]["palette"])
        self.assertEqual(rec["captionEstimate"]["baseline"], 0.75)
        self.assertIsNone(style(Counter({511: 40, 0: 50}), [])["captionEstimate"])

    def test_verified_publish_isolated_and_idempotent(self):
        # A local bare repository is the only remote touched in this test.
        git = learn.git
        remote = self.root / "fixture.git"
        git(self.root, "init", "-q", "-b", "main")
        git(self.root, "add", learn.INDEX)
        git(
            self.root,
            "-c",
            "user.name=Test",
            "-c",
            "user.email=test@example.org",
            "commit",
            "-qm",
            "base",
        )
        git(self.root, "clone", "-q", "--bare", ".", str(remote))
        (self.root / "private.txt").write_text("not for publishing")
        git(self.root, "add", "private.txt")
        env = {
            f"GIT_{role}_{key}": value
            for role in ("AUTHOR", "COMMITTER")
            for key, value in [("NAME", "Test"), ("EMAIL", "test@example.org")]
        }
        with patch.object(learn, "REPO", remote.as_uri()), patch.dict(os.environ, env):
            for i in range(2):
                work = self.root / str(i)
                work.mkdir()
                ids, files, sha = learn.publish(work, PALETTE, 20)
                self.assertEqual(len(files), 2 if i == 0 else 0)
                self.assertEqual(git(remote, "rev-parse", "main"), sha)
                self.assertEqual(git(remote, "rev-list", "--count", "main"), "2")
                names = git(remote, "ls-tree", "--name-only", "-r", "main").splitlines()
                self.assertEqual(
                    set(names),
                    {learn.INDEX, "codevideo/styles/learned/" + ids["style"] + ".json"},
                )
        self.assertEqual(
            git(self.root, "diff", "--cached", "--name-only"), "private.txt"
        )
