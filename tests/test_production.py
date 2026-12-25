import contextlib, io, json, sys, tempfile, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
for d in ("scripts",): sys.path.insert(0, str(ROOT / d))
import memory

class Production(unittest.TestCase):
    def test_classification_covers_all_skills(self):
        c = json.loads((ROOT / "skills/classification.json").read_text())
        have = sorted(p.name for p in (ROOT / "skills").iterdir() if p.is_dir())
        self.assertEqual(sorted(c["core"] + c["specialist"] + c["archived"]), have)
    def test_memory_pending(self):
        d = Path(tempfile.mkdtemp())
        with contextlib.redirect_stdout(io.StringIO()) as o:
            memory.main(["record", "--run", "x", "--source", "test", "--duration", "30", "--metrics", '{"viewed_pct":60}'], base=d)
        self.assertIn("pending", o.getvalue())

if __name__ == "__main__": unittest.main()
