import contextlib, io, json, re, subprocess, sys, tempfile, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
for d in ("scripts", "skills/yt_package", "skills/yt_script", "skills/yt_retention"): sys.path.insert(0, str(ROOT / d))
import title, hookscore, retention, setup

def cli(rel, *a): return subprocess.run([sys.executable, str(ROOT / rel), *a], capture_output=True, text=True)

class Title(unittest.TestCase):
    def test_negated_evidence(self):
        self.assertIn("confirmed", title.check("Aliens confirmed", topic="aliens", evidence="Aliens were not confirmed.")["review_flags"])
        self.assertEqual(title.check("Signal confirmed", topic="signal", evidence="The signal was confirmed.")["review_flags"], [])
    def test_empty_and_exit_code(self):
        self.assertIsNone(title.check("", topic="a", evidence="b")["score"])
        self.assertEqual(cli("skills/yt_package/title.py", "--title", "").returncode, 1)
        self.assertEqual(cli("skills/yt_package/title.py", "--title", "The Wow signal mystery").returncode, 0)
    def test_multilingual(self):
        for s in ("रहस्यमय रेडियो संकेत", "রহস্যময় সংকেত", "Señal misteriosa", "謎の電波信号"): self.assertTrue(title.words(s), s)
        self.assertEqual(title.words("संकेत"), ["संकेत"])
    def test_why_pairing_curiosity(self):
        r = title.check("Why did the 72 second Wow signal vanish?", "6EQUJ5", "Wow signal", "72 second Wow signal 6EQUJ5 did vanish")
        self.assertEqual(r["parts"]["curiosity"], 25); self.assertEqual(r["parts"]["pairing"], 15)
        self.assertEqual(title.check("Cooking rice at home", "6EQUJ5", "Wow signal", "6EQUJ5")["parts"]["pairing"], 0)

class Hook(unittest.TestCase):
    def test_filler_and_no_number_requirement(self):
        good = hookscore.score("A telescope heard something once, and never again.")
        self.assertGreaterEqual(good["verdict"], 50)
        self.assertGreater(good["verdict"], hookscore.score("Hey guys welcome to my channel today")["verdict"])
    def test_multilingual_and_empty(self):
        self.assertEqual(hookscore.score("रहस्यमय संकेत")["band"], "JUDGE MANUALLY")
        self.assertEqual(hookscore.score("")["verdict"], 0)

class Retention(unittest.TestCase):
    def csv(self, text):
        f = tempfile.NamedTemporaryFile("w", delete=False, suffix=".csv"); f.write(text); f.close(); return f.name
    def run_(self, *a):
        with contextlib.redirect_stdout(io.StringIO()) as o, contextlib.redirect_stderr(io.StringIO()):
            rc = retention.main([*a, "--json"])
        return rc, json.loads(o.getvalue()) if rc == 0 else None
    def test_seconds_under_100_and_transcript(self):
        p = self.csv("Time (seconds),Retention\n0,100\n1,95\n3,70\n10,65\n20,66\n30,50\n")
        s = self.csv("1\n00:00:01,000 --> 00:00:03,000\nthe hook line\n"); s2 = Path(s).rename(s + ".srt")
        rc, out = self.run_(p, "--transcript", str(s2))
        self.assertEqual(rc, 0); self.assertEqual(out["early"]["3s"], 70); self.assertIn("hook line", out["cliffs"][0]["said"])
    def test_percent_and_bad_input(self):
        p = self.csv("Video position (%),Retention\n0,100\n10,80\nbad,row\n50,70\n100,40\n")
        self.assertEqual(self.run_(p)[0], 2)
        rc, out = self.run_(p, "--duration", "40"); self.assertEqual((out["duration"], out["skipped_rows"]), (40, 1))
        self.assertEqual(self.run_(self.csv("a,b\n1,2\n"))[0], 2)

class Repo(unittest.TestCase):
    def test_setup(self):
        self.assertEqual(setup.version("ffmpeg version 6.1.1"), (6, 1))
        self.assertTrue(setup.pin("rea-video"))
        self.assertEqual(cli("scripts/setup.py", "--profile", "writing").returncode, 0)
    def test_legacy_recipe_is_scoped(self):
        entry = (ROOT / "skills/short/SKILL.md").read_text(encoding="utf-8")
        legacy = (ROOT / "skills/short/references/b2-colorful-handdrawn.md").read_text(encoding="utf-8")
        self.assertIn("both preset IDs", entry)
        self.assertIn("learned in 05 before 01", entry)
        self.assertIn("Earlier runs keep their recorded graph and pins", entry)
        for key in ("presets", "captionPreset", "palette", "character", "environment"):
            self.assertIn(f"`{key}`", entry)
        for fmt in ("short", "video"):
            template = (ROOT / f"templates/{fmt}/README.md").read_text(encoding="utf-8")
            for key in ("captionPreset", "palette", "character", "environment"):
                self.assertIn(f"`{key}`", template)
            self.assertIn("skipped 05 keeps the pinned selection", template)
        self.assertIn("previously approved B2 storyboard", entry)
        self.assertNotIn("## B2 watercolor recipe", entry)
        self.assertIn("## B2 watercolor recipe", legacy)
        self.assertIn("Transitions: ~0.9 s crossfade-zoom morphs", legacy)
        self.assertIn("Never publish, post, schedule, upload", entry)
        self.assertLess(len(entry), 6000)
        clip = (ROOT / "templates/clip/README.md").read_text(encoding="utf-8")
        self.assertIn("no hooks, critic, reference study, art, motion or voiceover steps", clip)
        self.assertNotIn("Claude's motion step", clip)
    def test_no_broken_references(self):
        files = [ROOT / "README.md", ROOT / "AGENTS.md", *ROOT.glob("docs/*.md"), *ROOT.glob("roles/*.md")]
        for f in files:
            t = f.read_text(encoding="utf-8")
            self.assertNotRegex(t, r"INSTRUCTIONS\.md|WORKFLOW\.md", f.name)
            for ref in re.findall(r"`((?:docs|scripts|references|roles)/[\w./-]+)`", t):
                self.assertTrue((ROOT / ref).exists(), f"{f.name}: {ref}")

if __name__ == "__main__": unittest.main()
