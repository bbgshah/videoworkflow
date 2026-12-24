import contextlib, io, json, os, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
for d in ("scripts", "templates/stickman"): sys.path.insert(0, str(ROOT / d))
import memory, render
FF, FP = os.environ.get("FFMPEG") or shutil.which("ffmpeg"), os.environ.get("FFPROBE") or shutil.which("ffprobe")

class Production(unittest.TestCase):
    def test_classification_covers_all_skills(self):
        c = json.loads((ROOT / "skills/classification.json").read_text())
        have = sorted(p.name for p in (ROOT / "skills").iterdir() if p.is_dir())
        self.assertEqual(sorted(c["core"] + c["specialist"] + c["archived"]), have)
    def test_captions(self):
        t = render.ass([{"word": "Wow", "start": 0, "end": 0.5}]); self.assertIn("0:00:00.50,c,Wow", t)
    def test_memory_pending(self):
        d = Path(tempfile.mkdtemp())
        with contextlib.redirect_stdout(io.StringIO()) as o:
            memory.main(["record", "--run", "x", "--source", "test", "--duration", "30", "--metrics", '{"viewed_pct":60}'], base=d)
        self.assertIn("pending", o.getvalue())
    @unittest.skipUnless(FF and FP, "ffmpeg/ffprobe not available")
    def test_render_end_to_end(self):
        d = Path(tempfile.mkdtemp())
        gen = lambda *a: subprocess.run([FF, "-y", "-v", "error", *a], check=True)
        gen("-f", "lavfi", "-i", "color=c=gray:s=270x480:d=1", str(d / "v.mp4"))
        gen("-f", "lavfi", "-i", "sine=d=2", str(d / "n.wav")); gen("-f", "lavfi", "-i", "sine=f=200:d=1", str(d / "m.wav"))
        (d / "w.json").write_text('[{"word":"Hi","start":0.1,"end":1.0}]')
        with contextlib.redirect_stdout(io.StringIO()):
            rc = render.main(["--video", str(d/"v.mp4"), "--narration", str(d/"n.wav"), "--words", str(d/"w.json"), "--music", str(d/"m.wav"), "--out", str(d/"o.mp4"), "--ffmpeg", FF, "--ffprobe", FP])
        self.assertEqual(rc, 0)

if __name__ == "__main__": unittest.main()
