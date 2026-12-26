"""Keep installation and workflow resources reachable from the root README."""

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
README = (ROOT / "README.md").read_text(encoding="utf-8")
LINKS = set(re.findall(r"\]\(([^)\n]+)\)", README))


class ReadmeTests(unittest.TestCase):
    def test_local_files_and_sections(self):
        for url in sorted(LINKS):
            if url.startswith("https://"):
                continue
            with self.subTest(link=url):
                name, _, anchor = url.partition("#")
                path = ROOT / (name or "README.md")
                self.assertTrue(path.exists(), url)
                if anchor:
                    headings = re.findall(
                        r"^#{1,6} (.+)$", path.read_text(encoding="utf-8"), re.MULTILINE
                    )
                    slugs = {
                        re.sub(r"[^\w -]", "", h.strip().lower()).replace(" ", "-")
                        for h in headings
                    }
                    self.assertIn(anchor, slugs)

    def test_installation_directory(self):
        # Index stable resources. Generated run reports and new individual
        # presets belong in their run folder and catalog respectively.
        patterns = (
            "*.md",
            "agents/*.md",
            "docs/*.md",
            "roles/*.md",
            "references/*.md",
            "*/README.md",
            "templates/*/README.md",
            "skills/*/SKILL.md",
            "skills/*/assets/*.md",
            "skills/*/references/*.md",
            "scripts/*.py",
            "scripts/*.sh",
            "codevideo/*.py",
            "codevideo/*.mjs",
            "codevideo/*/*.md",
            "codevideo/*/*.py",
            "codevideo/*/*.mjs",
            "codevideo/*/*.json",
        )
        required = {
            p.relative_to(ROOT).as_posix()
            for pattern in patterns
            for p in ROOT.glob(pattern)
            if p.name != "README.md" or p.parent != ROOT
        }
        required.update(
            {"workflow.json", "scripts/deps.json", "assets/Pidailey-logo.png.b64"}
        )
        index = json.loads((ROOT / "codevideo/presets/index.json").read_text())
        required.update(
            index["presets"][key]["path"] for key in index["defaults"].values()
        )
        self.assertEqual(sorted(required - LINKS), [])
        for path in [ROOT / "AGENTS.md", *ROOT.glob("agents/*.md")]:
            self.assertIn("README.md#fresh-install", path.read_text(), path.name)
