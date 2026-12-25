import json, shutil, sys, tempfile, unittest, wave, io, contextlib
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "scripts"))
import workflow as W

class WorkflowTests(unittest.TestCase):
    def setUp(self):
        self.t = Path(tempfile.mkdtemp()); self.addCleanup(shutil.rmtree, self.t)
        for f in ("workflow.json", "AGENTS.md"): shutil.copy(ROOT / f, self.t / f)
        for d in ("roles", "skills"): shutil.copytree(ROOT / d, self.t / d, ignore=lambda p, n: [x for x in n if x == "assets"])
        self.assertEqual(self.run_("init", "--agent", "Gemini"), 0)
    def run_(self, cmd, *a):
        with contextlib.redirect_stdout(io.StringIO()) as o, contextlib.redirect_stderr(io.StringIO()) as e:
            rc = W.main(["--root", str(self.t), cmd, "--run", "r1", *a])
        self.out, self.err = o.getvalue(), e.getvalue(); return rc
    def report(self, sid): (self.t / "runs/r1" / f"{sid}.md").write_text("x\n## Handoff\n- y\n")
    def finish(self, sid, agent):
        self.assertEqual(self.run_("claim", "--step", sid, "--agent", agent), 0, self.err); self.report(sid)
        self.assertEqual(self.run_("complete", "--step", sid, "--agent", agent), 0, self.err)
    def approve(self, g): self.assertEqual(self.run_("approve", "--gate", g, "--owner-authorized", "--quote", "yes"), 0, self.err)
    def test_ownership_dependencies_gates(self):
        self.assertEqual(self.run_("claim", "--step", "01", "--agent", "Claude"), 2); self.assertIn("Please report", self.err)
        self.assertEqual(self.run_("claim", "--step", "02", "--agent", "ChatGPT"), 2)
        self.finish("01-research", "Gemini")
        self.assertEqual(self.run_("claim", "--step", "02", "--agent", "ChatGPT"), 2); self.assertIn("topic", self.err)
        self.assertEqual(self.run_("approve", "--gate", "topic"), 2)
        self.assertEqual(self.run_("approve", "--gate", "topic", "--owner-authorized"), 2); self.assertIn("quote", self.err)
        self.approve("topic"); self.finish("02-hooks", "ChatGPT")
    def test_only_first_agent_starts(self):
        shutil.rmtree(self.t / "runs")
        for a in ("Claude", "ChatGPT", "Muse", ""): self.assertEqual(self.run_("init", "--agent", a), 2)
        self.assertEqual(self.run_("init", "--format", "clip", "--agent", "Muse"), 0, self.err)
        p = self.t / "runs/r1/state.json"; d = json.loads(p.read_text()); d["steps"]["01-research"] = {"state": "done", "agent": "Claude"}; p.write_text(json.dumps(d))
        self.assertTrue(W.validate(self.t)[0])
    def test_claims_stale_release(self):
        self.assertEqual(self.run_("claim", "--step", "01", "--agent", "Gemini", "--expect-revision", "9"), 2)
        self.assertEqual(self.run_("claim", "--step", "01", "--agent", "Gemini"), 0)
        self.assertEqual(self.run_("claim", "--step", "01", "--agent", "Gemini"), 2)
        self.assertEqual(self.run_("release", "--step", "01", "--owner-authorized"), 2)
        self.assertEqual(self.run_("release", "--step", "01", "--owner-authorized", "--force"), 0)
    def test_parallel_and_artifacts(self):
        self.finish("01-research", "Gemini"); self.approve("topic")
        for s, a in (("02-hooks", "ChatGPT"), ("03-script", "Gemini"), ("04-critic", "ChatGPT")): self.finish(s, a)
        self.approve("storyline"); self.run_("next")
        self.assertIn("05-reference", self.out); self.assertNotIn("07-voice", self.out)
        self.finish("05-reference", "Muse"); self.run_("claim", "--step", "06", "--agent", "Claude"); self.report("06-art")
        png = self.t / "t.svg"; png.write_bytes(b"x")
        self.run_("artifact", "add", "--id", "t", "--agent", "Claude", "--type", "thumbnail", "--file", "t.svg", "--location", "http://x")
        self.assertEqual(self.run_("artifact", "verify", "--id", "t", "--agent", "Claude", "--path", str(png)), 0, self.err)
        self.assertEqual(self.run_("complete", "--step", "06", "--agent", "Claude"), 0, self.err)
        self.assertIn("07-voice", self.out)
        wav = self.t / "v.wav"
        with wave.open(str(wav), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000); w.writeframes(b"\0\0" * 16000)
        self.run_("claim", "--step", "07", "--agent", "Gemini"); self.report("07-voice")
        self.run_("artifact", "add", "--id", "n", "--agent", "Gemini", "--type", "narration", "--file", "v.wav", "--location", "http://x")
        self.assertEqual(self.run_("complete", "--step", "07", "--agent", "Gemini"), 2)
        self.assertEqual(self.run_("artifact", "verify", "--id", "n", "--agent", "Gemini", "--path", str(wav)), 0, self.err)
        self.assertEqual(self.run_("complete", "--step", "07", "--agent", "Gemini"), 0, self.err)
        self.assertEqual(self.run_("claim", "--step", "08", "--agent", "Claude"), 2, self.err)
        self.assertEqual(self.run_("claim", "--step", "08", "--agent", "Muse"), 0, self.err)
        self.assertEqual(self.run_("context", "--step", "08"), 0); self.assertIn("From 06-art", self.out); self.assertNotIn("yt_viral", self.out)
    def test_quality_check_and_finish(self):
        self.finish("01-research", "Gemini"); self.approve("topic")
        for s, a in (("02-hooks", "ChatGPT"), ("03-script", "Gemini"), ("04-critic", "ChatGPT")): self.finish(s, a)
        self.assertEqual(self.run_("block", "--step", "11", "--agent", "Muse", "--reason", "early"), 2)
        p = self.t / "runs/r1/state.json"; d = json.loads(p.read_text())
        for k, v in d["steps"].items():
            if k not in ("11-quality-check", "12-upload"): v["state"] = "done"
        p.write_text(json.dumps(d))
        (self.t / "runs/r1/artifacts.json").write_text(json.dumps({"artifacts": [{"id": "f", "type": "final_video", "verified": True, "file": "f.mp4", "location": "x"}]}))
        self.assertEqual(self.run_("block", "--step", "11", "--agent", "Muse", "--reason", "bad audio"), 0, self.err)
        self.assertEqual(json.loads(p.read_text())["steps"]["09-render-qa"]["state"], "pending")
        self.assertEqual(self.run_("finish", "--owner-authorized"), 2)
        d = json.loads(p.read_text())
        for v in d["steps"].values(): v["state"] = "done"
        d["steps"]["12-upload"]["state"] = "pending"
        p.write_text(json.dumps(d)); self.approve("final")
        self.assertEqual(self.run_("finish", "--owner-authorized"), 2)
        d = json.loads(p.read_text()); d["steps"]["12-upload"]["state"] = "done"
        p.write_text(json.dumps(d)); self.approve("final")
        self.assertEqual(self.run_("finish", "--owner-authorized"), 0, self.err)
        self.assertFalse((self.t / "runs/r1").exists())
    def test_owner_reject_and_upload_handoff(self):
        p = self.t / "runs/r1/state.json"; d = json.loads(p.read_text())
        for k, v in d["steps"].items():
            if k != "12-upload": v["state"] = "done"
        p.write_text(json.dumps(d))
        self.assertEqual(self.run_("next"), 0); self.assertIn("go to Claude", self.out)
        self.approve("final")
        self.assertEqual(self.run_("reject", "--reason", "x"), 2)
        self.assertEqual(self.run_("reject", "--reason", "x", "--owner-authorized"), 0, self.err)
        d = json.loads(p.read_text())
        self.assertEqual(d["steps"]["09-render-qa"]["state"], "pending"); self.assertEqual(d["approvals"]["final"], "pending")
    def test_run_scoped_claude_cover(self):
        self.assertEqual(self.run_("reassign", "--step", "06", "--agent", "Muse", "--quote", "yes"), 2)
        self.assertEqual(self.run_("reassign", "--step", "06", "--agent", "Muse", "--owner-authorized", "--quote", "yes"), 0, self.err)
        self.assertEqual(self.run_("reassign", "--step", "08", "--agent", "Muse", "--owner-authorized", "--quote", "yes"), 0, self.err)
        self.assertEqual(self.run_("reassign", "--step", "12", "--agent", "ChatGPT", "--owner-authorized", "--quote", "yes"), 0, self.err)
        r = W.Run(self.t, "r1").load()
        self.assertEqual(r.step("06")["agent"], "Muse/Subhajit")
        self.assertEqual(r.step("08")["agent"], "Muse/Subhajit")
        self.assertEqual(r.step("12")["agent"], "ChatGPT")
        self.assertEqual(r.state["approvals"]["final"], "pending")
        self.assertEqual(W.validate(self.t)[0], [])
        self.assertEqual(self.run_("reassign", "--step", "08", "--agent", "Claude", "--owner-authorized", "--quote", "yes"), 0, self.err)
        self.assertEqual(W.Run(self.t, "r1").load().step("08")["agent"], "Claude")
        self.assertEqual(self.run_("reassign", "--step", "08", "--agent", "Muse", "--owner-authorized", "--quote", "yes"), 0, self.err)
        self.assertNotIn("08-motion", W.Run(self.t, "r1").load().state["agent_overrides"])
        self.assertEqual(W.Run(self.t, "r1").load().step("08")["agent"], "Muse/Subhajit")
        self.assertEqual(json.loads((self.t / "workflow.json").read_text())["steps"][5]["agent"], "Claude")
        self.finish("01-research", "Gemini"); self.approve("topic")
        for sid, agent in (("02-hooks", "ChatGPT"), ("03-script", "Gemini"), ("04-critic", "ChatGPT")): self.finish(sid, agent)
        self.approve("storyline"); self.finish("05-reference", "Muse")
        self.assertEqual(self.run_("claim", "--step", "06", "--agent", "Claude"), 2)
        self.assertEqual(self.run_("claim", "--step", "06", "--agent", "Muse"), 0, self.err)
        self.assertEqual(self.run_("reassign", "--step", "06", "--agent", "Claude", "--owner-authorized", "--quote", "yes"), 2)
        self.assertEqual(W.validate(self.t)[0], [])

    def seed_render_ready(self, fmt="short", legacy=False):
        if fmt != "short":
            shutil.rmtree(self.t / "runs")
            self.assertEqual(self.run_("init", "--format", fmt, "--agent", "Muse" if fmt == "clip" else "Gemini"), 0, self.err)
        r = W.Run(self.t, "r1").load()
        if legacy:
            r.state["version"] = 2
            r.state["approvals"].pop("render", None)
        for sid, step in r.steps.items():
            if sid == "09-render-qa": break
            r.state["steps"][sid] = {"state": "done", "agent": step["agent"]}
            self.report(sid)
        r.state["approvals"].update(topic="approved", storyline="approved")
        r.arts = {"artifacts": [
            {"id": "n", "type": "narration", "verified": True, "file": "n.wav", "location": "x"},
            {"id": "t", "type": "thumbnail", "verified": True, "file": "t.png", "location": "x"}]}
        W.jdump(r.dir / "artifacts.json", r.arts); r.save()
        return W.Run(self.t, "r1").load()

    def test_render_choice_is_required_short_and_video(self):
        for fmt, backend in (("short", "internal"), ("video", "colab")):
            with self.subTest(fmt=fmt):
                self.seed_render_ready(fmt)
                self.assertEqual(self.run_("next"), 0); self.assertIn("Owner must choose", self.out)
                self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 2); self.assertIn("render", self.err)
                self.assertEqual(self.run_("artifact", "add", "--agent", "Muse", "--id", "f", "--type", "final_video", "--file", "f.mp4", "--location", "x"), 2)
                self.assertEqual(self.run_("approve", "--gate", "render", "--owner-authorized", "--quote", "yes"), 2)
                self.assertEqual(self.run_("approve", "--gate", "render", "--backend", backend, "--quote", backend), 2)
                self.assertEqual(self.run_("approve", "--gate", "render", "--backend", backend, "--owner-authorized", "--quote", ""), 2)
                self.assertEqual(self.run_("approve", "--gate", "render", "--backend", backend, "--owner-authorized", "--quote", "Choose " + backend), 0, self.err)
                r = W.Run(self.t, "r1").load()
                self.assertEqual(r.state["render_backend"], backend)
                self.assertEqual(r.state["approval_log"][-1]["quote"], "Choose " + backend)
                self.assertEqual(r.state["approval_log"][-1]["backend"], backend)
                self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 0, self.err)
                self.assertEqual(self.run_("approve", "--gate", "render", "--backend", backend, "--owner-authorized", "--quote", "switch"), 2)
                self.assertEqual(W.validate(self.t)[0], [])

    def test_render_gate_no_bypass_and_legacy(self):
        r = self.seed_render_ready(legacy=True)
        self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 2)
        r.state["approvals"]["render"] = "approved"
        r.save()
        self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 2)
        r = W.Run(self.t, "r1").load()
        r.state["steps"]["09-render-qa"] = {"state": "done", "agent": "Muse"}
        self.report("09-render-qa")
        r.save(); self.assertTrue(any("without render approval" in e for e in W.validate(self.t)[0]))
        r.state["approvals"].pop("render"); r.save()
        self.assertEqual(W.validate(self.t)[0], [])  # pre-existing v2 completed render
        r.state["version"] = 3; r.save()
        self.assertTrue(any("without render approval" in e for e in W.validate(self.t)[0]))

    def test_clip_render_choice_exempt(self):
        r = self.seed_render_ready("clip")
        self.assertNotIn("render", r.state["approvals"])
        self.assertEqual(self.run_("approve", "--gate", "render", "--backend", "colab", "--owner-authorized", "--quote", "Colab"), 2)
        self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 0, self.err)

    def test_render_choice_reset_on_rerender(self):
        r = self.seed_render_ready()
        self.assertEqual(self.run_("approve", "--gate", "render", "--backend", "colab", "--owner-authorized", "--quote", "Colab"), 0)
        r = W.Run(self.t, "r1").load()
        for sid in ("09-render-qa", "10-package", "11-quality-check"):
            r.state["steps"][sid] = {"state": "done", "agent": r.steps[sid]["agent"]}
            self.report(sid)
        r.save()
        self.assertEqual(self.run_("reject", "--reason", "fix", "--owner-authorized"), 0)
        r = W.Run(self.t, "r1").load()
        self.assertEqual(r.state["approvals"]["render"], "pending")
        self.assertNotIn("render_backend", r.state)
        self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 2)
        self.assertEqual(self.run_("approve", "--gate", "render", "--backend", "internal", "--owner-authorized", "--quote", "Internal"), 0)
        self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 0)

    def test_qc_fail_resets_backend(self):
        r = self.seed_render_ready()
        self.assertEqual(self.run_("approve", "--gate", "render", "--backend", "internal", "--owner-authorized", "--quote", "Internal"), 0)
        r = W.Run(self.t, "r1").load()
        for sid in ("09-render-qa", "10-package"):
            r.state["steps"][sid] = {"state": "done", "agent": r.steps[sid]["agent"]}
            self.report(sid)
        r.arts["artifacts"].append({"id": "f", "type": "final_video", "verified": True, "file": "f.mp4", "location": "x"})
        W.jdump(r.dir / "artifacts.json", r.arts); r.save()
        self.assertEqual(self.run_("block", "--step", "11", "--agent", "Muse", "--reason", "fix"), 0)
        r = W.Run(self.t, "r1").load()
        self.assertEqual(r.state["approvals"]["render"], "pending")
        self.assertNotIn("render_backend", r.state)
        self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 2)

    def test_rerender_invalidates_package_and_render_outputs(self):
        r = self.seed_render_ready()
        self.assertEqual(self.run_("approve", "--gate", "render", "--backend", "internal", "--owner-authorized", "--quote", "Internal"), 0)
        r = W.Run(self.t, "r1").load()
        for sid in ("09-render-qa", "10-package", "11-quality-check"):
            r.state["steps"][sid] = {"state": "done", "agent": r.steps[sid]["agent"]}
            self.report(sid)
        for kind in ("timestamps", "final_video"):
            r.arts["artifacts"].append({"id": kind, "type": kind, "verified": True, "file": "test", "location": "x"})
        W.jdump(r.dir / "artifacts.json", r.arts); r.save()
        before = W.Run(self.t, "r1").load()
        self.assertEqual(self.run_("reject", "--reason", "test reset", "--owner-authorized", "--expect-revision", str(before.state["revision"])), 0)
        after = W.Run(self.t, "r1").load()
        for sid in list(after.steps)[:8]:
            self.assertEqual(before.st(sid), after.st(sid))
        for sid in list(after.steps)[8:]:
            self.assertEqual(after.st(sid)["state"], "pending")
        self.assertEqual(set(a["type"] for a in after.arts["artifacts"]), {"thumbnail", "narration"})
        self.assertEqual(after.state["approvals"]["render"], "pending")
        self.assertEqual(after.state["approvals"]["final"], "pending")
        self.assertEqual(self.run_("claim", "--step", "09", "--agent", "Muse"), 2)
        self.assertTrue((after.dir / "09-render-qa.md").exists())  # no deletion of prior files

    def test_render_card_order(self):
        import cards
        wf = json.loads((ROOT / "workflow.json").read_text())
        for fmt in ("short", "video"):
            step = next(x for x in cards.lane(wf, fmt) if x["id"] == "09-render-qa")
            self.assertLess(step["done"].index("Ask the owner"), step["done"].index("then present references/render-status-card.html"))
            self.assertEqual(step["gate"], "render")
        self.assertIn("ONLY AFTER that, present", cards.card(wf, "muse"))
        card = (ROOT / "references/render-status-card.html").read_text()
        self.assertIn('data-render-backend=""', card)
        self.assertIn("if(!Object.prototype.hasOwnProperty.call(labels,backend))", card)
        self.assertIn("Google Colab", card)

    def test_agent_cards_current(self):
        import cards
        wf = json.loads((ROOT / "workflow.json").read_text())
        for n in cards.AGENTS: self.assertEqual((ROOT / "agents" / f"{n}.md").read_text(), cards.card(wf, n), n)
    def test_validate(self):
        self.assertEqual(W.validate(self.t), ([], []))

class ExistingRunTests(unittest.TestCase):
    def test_repo_valid(self):
        self.assertEqual(W.validate(ROOT)[0], [])

if __name__ == "__main__": unittest.main()
