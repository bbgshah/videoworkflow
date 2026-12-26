import json
from pathlib import Path
import unittest
from codevideo.analysis.rea import summarize

ROOT = Path(__file__).resolve().parents[1]


class CodeVideo(unittest.TestCase):
    def test_analysis_allowlist(self):
        data = {
            "schema": "rea_video.breakdown.v1",
            "source": dict(width=1080, height=1920, fps=30, duration=3, path="PRIVATE"),
            "shots": [
                dict(start=0, end=1, features=dict(luma=20, moving_pair_ratio=0.8)),
                dict(
                    start=1, end=3, text="PRIVATE", features=dict(dup_ratio="PRIVATE")
                ),
            ],
        }
        result = summarize(data)
        self.assertNotIn("PRIVATE", json.dumps(result))
        self.assertEqual(result["detected_length_s"]["median"], 1.5)
        self.assertEqual(
            result["shot_feature_medians"]["moving_pair_ratio"]["shots"], 1
        )
        self.assertTrue(result["review_required"])
        for start in (float("nan"), -1, 0, 1.2, 3):
            data["shots"][1]["start"] = start
            with self.assertRaises(ValueError):
                summarize(data)

    def test_style_and_routing(self):
        spec = json.loads((ROOT / "workflow.json").read_text())
        style = json.loads((ROOT / "codevideo/styles/ink.json").read_text())
        self.assertEqual(style["fps"], 30)
        for fmt in style["design"]:
            self.assertIn(style["id"], spec["formats"][fmt]["note"])
        self.assertNotIn(style["id"], spec["formats"]["clip"]["note"])
        steps = {s["id"]: s for s in spec["steps"]}
        self.assertEqual(steps["05-reference"]["optional"], "reference")
        self.assertIn("05-reference", steps["06-art"]["inputs"])
        self.assertIn("06-art:full", steps["08-motion"]["inputs"])
        self.assertIn("09-render-qa", steps["10-package"]["inputs"])
        self.assertIn("08-motion", steps["11-quality-check"]["inputs"])
        self.assertEqual(steps["09-render-qa"]["gate"], "render")
        self.assertEqual(steps["12-upload"]["gate"], "final")
