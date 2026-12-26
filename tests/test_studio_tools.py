import contextlib
import io
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import studio_tools as studio

NOW = "2026-01-01T12:00:00Z"
CHECKED = "2026-01-01T11:45:00Z"
URL = "https://example.org/evidence"


class StudioTools(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name).resolve()

    def tearDown(self):
        self.tmp.cleanup()

    def test_templates_safe_overrides(self):
        self.assertEqual(len(studio.templates({}, self.root)["templates"]), 4)
        s = studio.templates({"id": "short-explainer", "overrides": {"fps": 60}}, self.root)
        self.assertEqual(s["template"]["fps"], 60)
        self.assertTrue(s["template"]["reference_optional"])
        self.assertFalse(s["creates_run"])
        for overrides in ({"reference_optional": False}, {"width": 719}, {"fps": True}):
            with self.assertRaises(ValueError):
                studio.templates({"id": "short-explainer", "overrides": overrides}, self.root)

    def test_evidence_first_idea_ranking(self):
        r = {"audience_fit": 4, "novelty": 5, "visual_potential": 4, "feasibility": 4}
        high = dict.fromkeys(r, 5)
        d = {"ideas": [
            {"id": "no-evidence", "topic": "untested", "ratings": high, "evidence": [], "risk": "unverified"},
            {"id": "source-backed", "topic": "demonstration", "ratings": r, "evidence": [{"url": URL, "note": "source"}],
             "risk": "check dates", "observed_outlier": {"video_views": 3000, "comparable_median_views": 1000,
             "sample_size": 10, "source": URL, "checked_at": CHECKED}}]}
        out = studio.ideas(d, self.root)
        self.assertEqual(out["recommendation"], "source-backed")
        self.assertEqual(out["ranked"][0]["observed_outlier_ratio"], 3)
        self.assertIsNone(out["ranked"][1]["observed_outlier_ratio"])
        self.assertTrue(out["owner_selection_required"])
        d["ideas"][1]["observed_outlier"]["comparable_median_views"] = 0
        with self.assertRaises(ValueError):
            studio.ideas(d, self.root)

    def test_calendar_collision_timezone(self):
        items = [
            {"id": "a", "topic": "a", "platform": "youtube-shorts", "at": "2026-01-01T05:30:00+05:30"},
            {"id": "b", "topic": "b", "platform": "youtube-shorts", "at": "2026-01-01T00:00:00Z"},
            {"id": "c", "topic": "c", "platform": "tiktok", "at": "2026-01-01T00:00:00Z"},
        ]
        out = studio.calendar({"items": items}, self.root)
        self.assertEqual(len(out["collisions"]), 1)
        self.assertFalse(out["items"][0]["publishes"])
        items[0]["at"] = "2026-01-01T06:00:00"
        with self.assertRaises(ValueError):
            studio.calendar({"items": items}, self.root)

    def test_assets_metadata_dedupe_and_path(self):
        (self.root / "original.txt").write_text("original art notes")
        (self.root / "copy.txt").write_text("original art notes")
        d = {"assets":[
            {"id":"a","path":"original.txt","kind":"art","rights":"original","rights_evidence":"created by author"},
            {"id":"b","path":"copy.txt","kind":"art","rights":"original","rights_evidence":"created by author"},
        ]}
        out = studio.assets(d, self.root)
        self.assertEqual(out["duplicates"], [["a", "b"]])
        self.assertEqual(len(out["assets"][0]["sha256"]), 64)
        d["assets"][0]["path"] = "../outside.txt"
        with self.assertRaises(ValueError):
            studio.assets(d, self.root)
        d["assets"][0]["path"] = "original.txt"
        d["assets"][0]["rights"] = "unknown"
        with self.assertRaises(ValueError):
            studio.assets(d, self.root)

    def test_compare_uses_existing_hook_score(self):
        d = {"duration_s": 5, "variants":[
            {"id":"intro","hook":"Hey guys welcome to my channel today","script":"Hey guys welcome to my channel today"},
            {"id":"visual","hook":"Why did the signal vanish?", "script":"Why did the signal vanish?", "visual":"radio telescope", "evidence":[URL]}
        ]}
        out = studio.compare(d, self.root)
        self.assertEqual(out["variants"][0]["id"], "visual")
        self.assertTrue(out["owner_approval_required"])
        self.assertTrue(any("evidence" in x for x in out["variants"][1]["review_notes"]))

    def test_storyboard_gaps_and_overlap(self):
        d = {"duration_s": 10, "shots":[
            {"id":"a","start_s":0,"end_s":4,"visual":"wide"},
            {"id":"b","start_s":5,"end_s":10,"visual":"close", "asset_requirements":["original diagram"]}
        ]}
        out = studio.storyboard(d, self.root)
        self.assertEqual(out["gaps"], [[4,5]])
        self.assertEqual(out["shots"][1]["timeline_left_pct"], 50)
        d["shots"][1]["start_s"] = 3
        with self.assertRaises(ValueError):
            studio.storyboard(d, self.root)
        d["shots"][1]["start_s"] = 4
        self.assertEqual(studio.storyboard(d, self.root)["status"], "ready-for-review")

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg unavailable")
    def test_real_silent_render_probe(self):
        # Synthetic silent local visual fixture, not a user run or external media.
        file = self.root / "fixture.mp4"
        subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","color=c=black:s=64x96:r=24:d=1",
                        "-c:v","mpeg4","-an","-y",str(file)], check=True, capture_output=True, timeout=15)
        d = {"path":"fixture.mp4", "spec":{"width":64,"height":96,"fps":24,"duration_s":1,"requires_audio":False}}
        out = studio.render_check(d, self.root)
        self.assertEqual(out["status"],"pass",str(out))
        self.assertEqual(out["artifact"]["bytes"],file.stat().st_size)
        d["spec"]["requires_audio"] = True
        self.assertEqual(studio.render_check(d, self.root)["status"], "fail")
        d["spec"]["requires_audio"] = False
        d["spec"]["fps"] = 30
        self.assertEqual(studio.render_check(d, self.root)["status"], "fail")

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg unavailable")
    def test_measured_audio_loudness(self):
        file = self.root / "diagnostic.mp4"
        # A local diagnostic calibration tone, not a song or protected recording.
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=black:s=64x96:r=24:d=1",
                        "-f", "lavfi", "-i", "sine=frequency=500:sample_rate=48000:duration=1",
                        "-c:v", "mpeg4", "-c:a", "aac", "-shortest", "-y", str(file)],
                        check=True, capture_output=True, timeout=15)
        d = {"path":"diagnostic.mp4", "spec":{"width":64,"height":96,"fps":24,"duration_s":1,
             "requires_audio":True,"audio_codec":"aac","channels":1,"sample_rate":48000,
             "lufs_range":[-50,-5],"max_true_peak_db":0}}
        out = studio.render_check(d, self.root)
        self.assertEqual(out["status"],"pass",str(out))
        self.assertTrue(any(c["name"]=="integrated loudness LUFS" and c["pass"] for c in out["checks"]))

    def test_review_player_escapes_markers_and_path(self):
        # Player generation only, no render assumption.
        (self.root / "MARKERS <video>.mp4").write_bytes(b"fixture")
        r=studio.review_player({"path":"MARKERS <video>.mp4","duration_s":5,
          "markers":[{"s":1,"kind":"qa","text":"<script>alert(1)</script>"}]},self.root)
        self.assertIn('src="MARKERS%20%3Cvideo%3E.mp4"', r["html"])
        self.assertIn("&lt;script&gt;alert(1)&lt;/script&gt;", r["html"])
        self.assertNotIn("<script>alert(1)</script>", r["html"])

    def test_package_claim_review(self):
        d = {"topic":"radio signal","evidence":"The radio signal was not confirmed. The telescope detected a brief transmission.",
             "sources":[URL],"candidates":[
             {"id":"bad","title":"Aliens confirmed","description":"Review this title"},
             {"id":"good","title":"Why did the radio signal vanish?","thumbnail_text":"TELESCOPE","description":"Review this title"}
             ]}
        out=studio.packages(d,self.root)
        self.assertEqual(out["recommended"],"good")
        self.assertEqual(out["candidates"][1]["checks"]["status"],"error")
        self.assertFalse(out["publishes"])
        d["sources"]=[]
        self.assertIsNone(studio.packages(d,self.root)["recommended"])

    def test_retention_only_actual_observations(self):
        d={"observed":True,"source":"Studio export, supplied to tool","checked_at":CHECKED,"duration_s":30,"sample_size":20,
           "points":[{"s":0,"pct":100},{"s":1,"pct":95},{"s":3,"pct":70},{"s":10,"pct":65},{"s":30,"pct":50}]}
        out=studio.retention_feedback(d,self.root)
        self.assertEqual(out["analysis"]["early"]["3s"],70)
        self.assertTrue(out["hypotheses"])
        d["observed"]=False
        with self.assertRaises(ValueError):
            studio.retention_feedback(d,self.root)

    def test_provider_zero_cost_and_freshness(self):
        provider={"id":"free","capabilities":["render"],"enabled":True,"authorized":True,"healthy":True,
                  "actual_cost_per_unit_usd":0,"free_remaining_units":10,"quota_source":"supplied account metrics","checked_at":CHECKED}
        d={"operation":"render","units":5,"as_of":NOW,"providers":[provider,
            {**provider,"id":"paid","actual_cost_per_unit_usd":.01,"priority":0},
            {**provider,"id":"stale","checked_at":"2025-01-01T00:00:00Z","priority":0}]}
        out=studio.provider_plan(d,self.root)
        self.assertEqual(out["selected"],"free")
        self.assertEqual(out["actual_cost_ceiling_usd"],0)
        self.assertFalse(out["executes"])
        provider["free_remaining_units"]=2
        self.assertIsNone(studio.provider_plan(d,self.root)["selected"])

    def test_queue_exact_approval_and_capacity(self):
        j={"run_id":"run","revision":4,"created":CHECKED,"backend":"internal",
           "approval":{"owner_approved":True,"revision":4,"backend":"internal"}}
        d={"backends":[{"id":"internal","healthy":True,"authorized":True,"cost_verified_zero":True,"free_slots":1}],
           "jobs":[{**j,"id":"first","priority":1},{**j,"id":"second","priority":2},
                   {**j,"id":"wrong-rev","priority":0,"approval":{"owner_approved":True,"revision":3,"backend":"internal"}}]}
        out=studio.render_queue(d,self.root)
        self.assertEqual([x["status"] for x in out["jobs"]],["blocked","planned","blocked"])
        self.assertFalse(out["executes_render"])

    def test_publish_draft_never_publishes(self):
        out=studio.publish_draft({"platform":"youtube-shorts","title":"Draft","caption":"Caption","hashtags":["#topic"],
                                  "planned_at":NOW,"sources":[URL]},self.root)
        self.assertFalse(out["publishes"])
        self.assertEqual(out["visibility"],"private-draft")
        self.assertTrue(out["owner_final_approval_required"])

    def test_cli_entrypoint(self):
        p=subprocess.run([sys.executable,str(ROOT/"scripts/studio_tools.py"),"templates","--root",str(self.root)],
                         input='{"id":"short-story"}',text=True,capture_output=True)
        self.assertEqual(p.returncode,0,p.stderr)
        self.assertEqual(json.loads(p.stdout)["template"]["duration_s"],60)
        p=subprocess.run([sys.executable,str(ROOT/"scripts/studio_tools.py"),"ideas","--root",str(self.root)],
                         input='{"ideas":[]}',text=True,capture_output=True)
        self.assertEqual(p.returncode,2)

if __name__=="__main__":
    unittest.main()
