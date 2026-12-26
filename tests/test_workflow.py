import json, shutil, sys, tempfile, unittest, wave, io, contextlib, subprocess, math
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "scripts"))
import workflow as W

class WorkflowTests(unittest.TestCase):
    def setUp(self):
        self.t = Path(tempfile.mkdtemp()); self.addCleanup(shutil.rmtree, self.t)
        for f in ("workflow.json", "AGENTS.md"): shutil.copy(ROOT / f, self.t / f)
        for d in ("roles", "skills"): shutil.copytree(ROOT / d, self.t / d, ignore=lambda p, n: [x for x in n if x == "assets"])
        # Preserve the original suite as backward-compatibility tests. v4 uses
        # a different optional graph and strict review revision binding.
        f=self.t/"workflow.json"; wf=json.loads(f.read_text()); wf["version"]=3; f.write_text(json.dumps(wf))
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

    def test_delegated_legacy_render_receipt_and_scope(self):
        r = self.seed_render_ready()
        rev = r.state["revision"]
        args = ("approve", "--gate", "render", "--backend", "internal", "--delegated-full")
        receipt = W.delegated_receipt("render_backend", "internal", rev)
        self.assertEqual(self.run_(*args, "--quote", receipt, "--expect-revision", str(rev)), 2)
        self.assertEqual(self.run_(*args, "--owner-authorized", "--quote", receipt), 2)
        self.assertEqual(self.run_(*args, "--owner-authorized", "--quote", "yes", "--expect-revision", str(rev)), 2)
        self.assertEqual(self.run_(*args, "--owner-authorized", "--quote", receipt, "--expect-revision", str(rev-1)), 2)
        self.assertEqual(self.run_("approve", "--gate", "topic", "--delegated-full", "--owner-authorized", "--quote", receipt, "--expect-revision", str(rev)), 2)
        self.assertEqual(self.run_(*args, "--owner-authorized", "--quote", receipt, "--expect-revision", str(rev)), 0, self.err)
        r = W.Run(self.t, "r1").load()
        self.assertEqual(r.state["approval_log"][-1]["authorization_scope"], "delegated_full")
        self.assertIn("Full Access on render:", r.status())
        self.assertTrue(r.gate_approved(r.step("09")))
        r.state["approval_log"][-1]["quote"] = "unverified"
        self.assertFalse(r.gate_approved(r.step("09")))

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

class ModernWorkflowTests(unittest.TestCase):
    run_=WorkflowTests.run_
    report=WorkflowTests.report
    finish=WorkflowTests.finish
    def setUp(self):
        self.t=Path(tempfile.mkdtemp());self.addCleanup(shutil.rmtree,self.t)
        for f in ("workflow.json","AGENTS.md"):shutil.copy(ROOT/f,self.t/f)
        for d in ("roles","skills"):shutil.copytree(ROOT/d,self.t/d,ignore=lambda p,n:[x for x in n if x=="assets"])
        for f in [ROOT/"codevideo/presets/index.json", *(ROOT/"codevideo").glob("*/learned/*.json")]:
            dest = self.t / f.relative_to(ROOT)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(f, dest)
        self.presets = W.jload(self.t/"codevideo/presets/index.json")["defaults"]
        # Keep this suite on the original, parallel v4 graph for in-flight runs.
        path = self.t / "workflow.json"
        cfg = W.jload(path)
        cfg.pop("creative_flow")
        W.jdump(path, cfg)
        self.assertEqual(self.run_("init","--agent","Gemini"),0,self.err)
        shutil.copy(ROOT/"workflow.json", path)
    def state(self):return W.Run(self.t,"r1").load()
    def approve(self,gate,*extra,expected=None):
        rev=self.state().state["revision"] if expected is None else expected
        self.assertEqual(self.run_("approve","--gate",gate,"--owner-authorized","--quote","upload now" if gate=="final" else "exact approval words","--expect-revision",str(rev),*extra),0,self.err)
    def scripts(self):
        self.finish("02-hooks","ChatGPT");self.finish("03-script","Gemini");self.finish("04-critic","ChatGPT")
    def test_delegated_reassign_receipt_and_root_compatibility(self):
        rev = self.state().state["revision"]
        receipt = W.delegated_receipt("reassign", "06-art:Muse", rev)
        args = ("reassign", "--step", "06", "--agent", "Muse", "--delegated-full", "--owner-authorized")
        self.assertEqual(self.run_(*args, "--quote", receipt), 2)
        self.assertEqual(self.run_(*args, "--quote", receipt+" raw", "--expect-revision", str(rev)), 2)
        self.assertEqual(self.run_(*args, "--quote", receipt, "--expect-revision", str(rev)), 0, self.err)
        r = self.state()
        entry = r.state["assignment_log"][-1]
        self.assertEqual(entry["authorization_scope"], "delegated_full")
        self.assertEqual(entry["revision"], rev)
        self.assertEqual(entry["quote"], receipt)
        self.assertEqual(W.validate(self.t)[0], [])
        self.assertEqual(self.run_("reassign", "--step", "06", "--agent", "Claude", "--owner-authorized", "--quote", "owner exact words", "--expect-revision", str(rev+1)), 0, self.err)
        self.assertNotIn("authorization_scope", self.state().state["assignment_log"][-1])

    def test_packet_plan_needs_only_state_and_workflow(self):
        state = self.t / "runs/r1/state.json"
        before = state.read_bytes()
        for folder in ("roles", "skills", "codevideo"):
            shutil.rmtree(self.t / folder)
        (self.t / "AGENTS.md").unlink()
        (state.parent / "artifacts.json").unlink()
        self.assertEqual(self.run_("context", "--step", "02", "--files-only"), 0, self.err)
        plan = json.loads(self.out)
        self.assertEqual(plan["instructions"], ["AGENTS.md", "agents/chatgpt.md", "roles/02-hook.md"])
        self.assertEqual(plan["inputs"], {"runs/r1/01-research.md": "full"})
        self.assertEqual(plan["skills"], ["skills/yt_script/SKILL.md", "skills/vyral_hooks/SKILL.md"])
        self.assertEqual(plan["verify_only"], [])
        self.assertEqual(state.read_bytes(), before)

    def test_packet_plan_includes_gate_evidence_and_resolves_cover(self):
        r = self.state()
        plan = W.context_files(r, "10")
        self.assertEqual(plan["verify_only"], ["runs/r1/03-script.md"])
        self.assertEqual(plan["inputs"]["runs/r1/04-critic.md"], "full")
        self.assertEqual(plan["inputs"]["runs/r1/02-hooks.md"], "handoff")
        self.assertNotIn("05-reference", json.dumps(W.context_files(r, "06")))
        render = W.context_files(r, "09")
        self.assertIn("runs/r1/art/plan.json", render["verify_only"])
        self.assertEqual(render["presets"], "codevideo/presets/index.json")
        self.assertEqual(render["evidence_trees"], ["runs/r1/art/", "runs/r1/motion/"])
        r.state["agent_overrides"] = {"12-upload": "ChatGPT"}
        r.use("video")
        upload = W.context_files(r, "12")
        self.assertEqual(upload["agent"], "ChatGPT")
        self.assertIn("agents/chatgpt.md", upload["instructions"])
        r.use("clip")
        clip = W.context_files(r, "10")
        self.assertEqual(clip["inputs"], {"runs/r1/03-script.md": "full"})
        self.assertEqual(clip["verify_only"], ["runs/r1/09-render-qa.md"])
        self.assertNotIn("presets", W.context_files(r, "09"))

    def test_cached_policy_only_removes_exact_duplicate(self):
        self.finish("01-research", "Gemini")
        self.approve("topic")
        policy = self.t / "AGENTS.md"
        sha = W.git_blob(policy)
        args = ("context", "--step", "02")
        self.assertEqual(self.run_(*args), 0, self.err)
        full = self.out
        self.assertIn(policy.read_text(), full)
        self.assertIn("exact approval words", full)
        self.assertIn("x\n## Handoff", full)
        self.assertEqual(self.run_(*args, "--known-policy", sha), 0, self.err)
        self.assertEqual(self.out, full.replace(policy.read_text(), f"Using previously read AGENTS.md ({sha})."))
        self.assertEqual(self.run_(*args, "--known-policy", sha[:12]), 0, self.err)
        self.assertEqual(self.out, full)
        policy.write_text("Updated instructions\n")
        self.assertEqual(self.run_(*args, "--known-policy", sha), 0, self.err)
        self.assertIn("Updated instructions", self.out)

    def test_no_reference_is_skipped_not_blocking(self):
        self.assertEqual(self.state().st("05-reference")["state"],"skipped")
        self.finish("01-research","Gemini");self.approve("topic")
        self.assertEqual(self.run_("claim","--agent","Muse","--step","05"),2)
        self.assertEqual(self.run_("block","--agent","Muse","--step","05","--reason","unexpected"),2)
        self.scripts();self.approve("storyline")
        self.assertEqual(self.run_("next"),0);self.assertIn("06-art",self.out);self.assertNotIn("05-reference",self.out)
        self.assertEqual(self.run_("context","--step","06"),0)
        self.assertIn("Optional reference skipped",self.out)
        for key in self.presets.values(): self.assertIn(key,self.out)
        self.assertEqual(W.validate(self.t)[0],[])
    def test_reference_parallel_and_gate_scope(self):
        self.finish("01-research","Gemini")
        self.approve("topic","--reference","https://youtu.be/abcdefghijk?si=removed")
        self.assertEqual(self.state().state["reference"],"https://www.youtube.com/watch?v=abcdefghijk")
        self.assertEqual(self.run_("next"),0);self.assertIn("02-hooks",self.out);self.assertIn("05-reference",self.out)
        self.assertEqual(self.run_("claim","--step","05","--agent","Muse"),0,self.err)
        self.scripts();self.approve("storyline")
        self.assertEqual(self.run_("claim","--step","06","--agent","Claude"),2)
        self.report("05-reference")
        complete = ("complete","--step","05","--agent","Muse")
        self.assertEqual(self.run_(*complete),2)
        self.assertIn("Codevideo handoff",self.err)
        # A distinct indexed pair must override the defaults for this run.
        from codevideo import learn
        controls = json.loads(next((self.t/"codevideo/styles/learned").glob("*.json")).read_text())["controls"]
        controls["palette"] = ["#101010", "#D09010"]
        learned, delta = learn.prepare(self.t, {"style": controls}, 20)
        learn.install(self.t, delta)
        pair = {**self.presets, **learned}
        line = f"- Codevideo {'a'*40} {pair['motion']} {pair['style']}"
        src = self.t/"handoff.md"
        for bad in [line.replace("a"*40, "pending"), line.replace(pair["motion"],"motion-"+"f"*16),line+"\n"+line]:
            src.write_text("## Handoff\n"+bad+"\n")
            self.assertEqual(self.run_(*complete,"--report",str(src)),2)
            self.assertEqual(self.state().st("05-reference")["state"],"claimed")
        src.write_text("## Handoff\n"+line+"\n")
        self.assertEqual(self.run_(*complete,"--report",str(src)),0,self.err)
        self.assertEqual(self.run_("context","--step","06"),0)
        self.assertIn(json.dumps({"presets":pair}),self.out)
        plan=self.t/"runs/r1/art/plan.json"
        W.jdump(plan, {"format":"short","style":"pidailey-ink-v1","presets":self.presets})
        with self.assertRaisesRegex(W.Err, "preset IDs"):
            W.codevideo_pair(self.state(),check_plan=True)
        W.jdump(plan, {"format":"short","style":"pidailey-ink-v1","presets":pair})
        self.assertEqual(W.codevideo_pair(self.state(),check_plan=True),pair)
        self.assertEqual(W.validate(self.t)[0],[])
        record = self.t/"codevideo/styles/learned"/(pair["style"]+".json")
        original=record.read_bytes()
        record.write_bytes(original+b" ")
        self.assertEqual(self.run_("claim","--step","06","--agent","Claude"),2)
        self.assertIn("damaged Codevideo",self.err)
        self.assertTrue(any("damaged Codevideo" in e for e in W.validate(self.t)[0]))
        record.write_bytes(original)
        r=self.state()
        self.assertTrue(r.gate_approved(r.step("06")))
        self.assertEqual(self.run_("claim","--step","06","--agent","Claude"),0,self.err)
    def test_waiver_and_reference_security(self):
        self.finish("01-research","Gemini")
        args=("approve","--gate","topic","--owner-authorized","--quote","yes","--expect-revision",str(self.state().state["revision"]))
        self.assertEqual(self.run_(*args,"--reference","https://elsewhere.invalid/video"),2)
        self.approve("topic","--reference","https://www.youtube.com/shorts/abcdefghijk")
        self.assertEqual(self.run_("claim","--step","05","--agent","Muse"),0)
        args=("skip-reference","--reason","plugin unavailable","--quote","skip it","--expect-revision",str(self.state().state["revision"]))
        self.assertEqual(self.run_(*args),2)
        self.assertEqual(self.run_(*args,"--owner-authorized"),0,self.err)
        self.scripts();self.approve("storyline")
        self.assertIn("06-art",self.out)
    def test_exact_review_revision_and_changed_content(self):
        self.finish("01-research","Gemini")
        self.assertEqual(self.run_("approve","--gate","topic","--owner-authorized","--quote","yes"),2)
        self.assertEqual(self.run_("approve","--gate","topic","--owner-authorized","--quote","yes","--expect-revision","1"),2)
        reviewed=self.state().state["revision"]
        self.approve("topic",expected=reviewed)
        entry=self.state().state["approval_log"][-1]
        self.assertEqual(entry["revision"],reviewed);self.assertRegex(entry["scope_sha256"],r"^[0-9a-f]{64}$")
        self.scripts();self.approve("storyline")
        (self.t/"runs/r1/04-critic.md").write_text("replaced unreviewed report\n## Handoff\n")
        self.assertEqual(self.run_("claim","--step","06","--agent","Claude"),2)
        self.assertTrue(any("report changed" in e for e in W.validate(self.t)[0]))
    def test_stale_handoff_inspection_and_safe_recovery(self):
        self.finish("01-research","Gemini");self.approve("topic")
        self.finish("02-hooks","ChatGPT")
        self.assertEqual(self.run_("claim","--step","03","--agent","Gemini"),0)
        r=self.state();r.st("03-script")["claimed_at"]="2000-01-01T00:00:00+00:00";r.save()
        self.assertEqual(self.run_("inspect"),0)
        d=json.loads(self.out);self.assertTrue(d["needs_recovery_review"])
        self.assertTrue(next(x for x in d["steps"] if x["step"]=="03-script")["stale"])
        self.report("03-script")
        self.assertEqual(self.run_("complete","--step","03","--agent","Gemini"),0,self.err)
        self.finish("04-critic","ChatGPT");self.approve("storyline")
        rev=self.state().state["revision"]
        args=("recover","--step","03","--quote","redo script","--reason","research updated","--expect-revision",str(rev))
        self.assertEqual(self.run_(*args),2)
        self.assertEqual(self.run_(*args,"--owner-authorized"),0,self.err)
        r=self.state();self.assertEqual(r.st("02-hooks")["state"],"done")
        self.assertEqual(r.st("03-script")["state"],"pending")
        self.assertEqual(r.st("05-reference")["state"],"skipped")
        self.assertEqual(r.state["approvals"]["storyline"],"pending")
        self.assertEqual(r.state["approvals"]["topic"],"approved")
        self.assertEqual(r.state["recovery_log"][-1]["from_revision"],rev)
        self.assertEqual(r.state["revision_log"][-1]["revision"],rev+1)
        self.assertEqual(self.run_(*args,"--owner-authorized"),2)  # stale recovery request
    def test_restore_verified_checkpoint_does_not_replay_claims_or_approval(self):
        self.finish("01-research","Gemini");self.approve("topic");self.finish("02-hooks","ChatGPT")
        historical=self.state()
        old_state=self.t/"historical-state.json"; old_artifacts=self.t/"historical-artifacts.json"
        W.jdump(old_state,historical.state); W.jdump(old_artifacts,historical.arts)
        self.finish("03-script","Gemini");self.finish("04-critic","ChatGPT");self.approve("storyline")
        rev=self.state().state["revision"]
        args=("restore-checkpoint","--state",str(old_state),"--artifacts",str(old_artifacts),"--quote","restore reviewed checkpoint",
              "--reason","try alternate script","--expect-revision",str(rev),"--owner-authorized")
        old=json.loads(old_state.read_text());old["brief"]="tampered checkpoint";W.jdump(old_state,old)
        self.assertEqual(self.run_(*args),2);self.assertIn("digest",self.err)
        W.jdump(old_state,historical.state)
        self.assertEqual(self.run_(*args),0,self.err)
        r=self.state()
        self.assertEqual(r.st("01-research")["state"],"done");self.assertEqual(r.st("02-hooks")["state"],"done")
        self.assertEqual(r.st("03-script")["state"],"pending");self.assertEqual(r.st("05-reference")["state"],"skipped")
        self.assertEqual(r.state["approvals"]["topic"],"approved");self.assertEqual(r.state["approvals"]["storyline"],"pending")
        self.assertEqual(r.state["recovery_log"][-1]["checkpoint_revision"],historical.state["revision"])
        self.assertEqual(r.state["revision"],rev+1)
        self.assertEqual(W.validate(self.t)[0],[])
    def test_artifact_schema_actual_svg_and_tampering(self):
        self.finish("01-research","Gemini");self.approve("topic");self.scripts();self.approve("storyline")
        local=self.t/"runs/r1/art/original.svg";local.parent.mkdir();local.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>')
        args=("artifact","add","--id","t","--agent","Claude","--type","thumbnail","--file","original.svg","--location","runs/r1/art/original.svg")
        self.assertEqual(self.run_(*args),2) # must claim producer
        self.assertEqual(self.run_("claim","--agent","Claude","--step","06"),0)
        self.assertEqual(self.run_(*args),0,self.err)
        self.assertEqual(self.run_("artifact","verify","--id","t","--agent","Claude","--path",str(local)),0,self.err)
        r=self.state();self.assertTrue(r.ready("thumbnail"))
        self.report("06-art")
        self.assertEqual(self.run_("complete","--step","06","--agent","Claude"),2)
        self.assertIn("plan.json",self.err)
        shutil.copy(ROOT/"codevideo/examples/plan.json",local.parent/"plan.json")
        self.assertEqual(self.run_("complete","--step","06","--agent","Claude"),0,self.err)
        local.write_text("not an SVG")
        self.assertEqual(self.run_("artifact","verify","--id","t","--agent","Claude","--path",str(local)),2)
        self.assertIn("checksum mismatch",self.err)
    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),"ffmpeg/ffprobe required")
    def test_v4_real_entrypoint_render_quality_final_revision(self):
        self.finish("01-research","Gemini");self.approve("topic");self.scripts();self.approve("storyline")
        art=self.t/"runs/r1/art/t.svg";art.parent.mkdir();art.write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
        wav=self.t/"test.wav";mp4=self.t/"test.mp4";timestamps=self.t/"timestamps.json"
        # Synthetic media fixtures generated only inside this disposable test.
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-f","lavfi","-i","sine=frequency=600:duration=1","-af","volume=3",str(wav)],check=True,capture_output=True)
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-f","lavfi","-i","color=c=black:s=1080x1920:r=30:d=1","-i",str(wav),
               "-c:v","libx264","-preset","ultrafast","-threads","1","-c:a","aac","-shortest",str(mp4)],check=True,capture_output=True)
        def add(kind,file,location,agent):
            self.assertEqual(self.run_("artifact","add","--agent",agent,"--id",kind,"--type",kind,"--file",file.name,"--location",location),0,self.err)
        def verify(kind,file,agent,expected=0):
            self.assertEqual(self.run_("artifact","verify","--agent",agent,"--id",kind,"--path",str(file)),expected,self.err)
        self.assertEqual(self.run_("claim","--agent","Claude","--step","06"),0)
        add("thumbnail",art,"runs/r1/art/t.svg","Claude");verify("thumbnail",art,"Claude")
        shutil.copy(ROOT/"codevideo/examples/plan.json",art.parent/"plan.json")
        self.report("06-art");self.assertEqual(self.run_("complete","--agent","Claude","--step","06"),0,self.err)
        self.assertEqual(self.run_("claim","--agent","Gemini","--step","07"),0)
        add("narration",wav,"https://drive.google.com/example-test-audio","Gemini");verify("narration",wav,"Gemini")
        self.report("07-voice");self.assertEqual(self.run_("complete","--agent","Gemini","--step","07"),0,self.err)
        self.finish("08-motion","Muse")
        rev=self.state().state["revision"]
        receipt=W.delegated_receipt("render_backend","internal",rev)
        args=("approve","--gate","render","--backend","internal","--owner-authorized","--delegated-full","--quote",receipt,"--expect-revision",str(rev))
        self.assertEqual(self.run_(*args),0,self.err)
        r=self.state();self.assertTrue(r.gate_approved(r.step("09")))
        self.assertEqual(r.state["approval_log"][-1]["authorization_scope"],"delegated_full")
        self.assertIn("Full Access on render:",r.status())
        self.assertEqual(self.run_("claim","--agent","Muse","--step","09"),0,self.err)
        W.jdump(timestamps,{"words":[{"word":"bad","start":0.7,"end":0.8},{"word":"order","start":0.1,"end":0.9}]})
        add("timestamps",timestamps,"https://drive.google.com/example-test-timestamps","Muse")
        verify("timestamps",timestamps,"Muse",2);self.assertIn("ordered",self.err)
        W.jdump(timestamps,{"words":[{"word":"test","start":0.1,"end":0.9}]})
        verify("timestamps",timestamps,"Muse")
        add("final_video",mp4,"https://drive.google.com/example-test-video","Muse");verify("final_video",mp4,"Muse")
        self.report("09-render-qa");self.assertEqual(self.run_("complete","--agent","Muse","--step","09"),0,self.err)
        self.finish("10-package","ChatGPT")
        self.assertEqual(self.run_("claim","--agent","Muse","--step","11"),0,self.err)
        self.report("11-quality-check");self.assertEqual(self.run_("complete","--agent","Muse","--step","11"),2)
        (self.t/"runs/r1/11-quality-check.md").write_text("Verdict: PASS\n## Handoff\n- reviewed\n")
        self.assertEqual(self.run_("complete","--agent","Muse","--step","11"),0,self.err)
        self.assertEqual(self.run_("approve","--gate","final","--owner-authorized","--quote","yes","--expect-revision",str(self.state().state["revision"])),2)
        self.approve("final");r=self.state()
        self.assertTrue(r.gate_approved(r.step("12-upload")));self.assertTrue(r.ready("final_video"))
        self.assertEqual(W.validate(self.t)[0],[])
        # Changed packaging cannot reuse the user's earlier post approval.
        (self.t/"runs/r1/10-package.md").write_text("Changed title\n## Handoff\n")
        self.assertEqual(self.run_("claim","--agent","Claude","--step","12"),2)
        self.assertIn("approval",self.err)
    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),"ffmpeg/ffprobe required")
    def test_measured_final_quality_and_invalid_dimensions(self):
        valid=self.t/"valid.mp4";bad=self.t/"bad.mp4"
        for file,size in ((valid,"1080x1920"),(bad,"320x240")):
            # Synthetic frame + test tone only; no real run or user media.
            subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-f","lavfi","-i","color=c=black:s="+size+":r=30:d=1",
               "-f","lavfi","-i","sine=frequency=600:duration=1","-af","volume=3","-c:v","libx264","-preset","ultrafast","-threads","1","-c:a","aac","-shortest",str(file)],check=True,capture_output=True)
        qa=W.final_video_quality(valid,"short",1)
        self.assertEqual((qa["width"],qa["height"],qa["fps"]),(1080,1920,30))
        self.assertTrue(math.isfinite(qa["lufs"]))
        with self.assertRaisesRegex(W.Err,"wrong export dimensions"):W.final_video_quality(bad,"short",1)
        self.assertTrue(W.qc_pass("Verdict: PASS\n## Handoff\n"))
        self.assertFalse(W.qc_pass("Verdict: FAIL\n## Handoff\n"))

class InitializationSafetyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        shutil.copy(ROOT / "workflow.json", self.root / "workflow.json")

    def init(self, topic, *extra):
        return W.main(["--root", str(self.root), "init", "--run", "fixture-race",
                       "--format", "clip", "--agent", "Muse", "--topic", topic, *extra])

    def test_concurrent_same_run_init_has_exactly_one_winner(self):
        import concurrent.futures
        import threading
        from unittest.mock import patch
        barrier = threading.Barrier(2, timeout=5)
        original = W.check_agent
        def synchronized_check(*args, **kwargs):
            original(*args, **kwargs)
            barrier.wait()
        topics = ("first synthetic topic", "second synthetic topic")
        with patch.object(W, "check_agent", synchronized_check):
            with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
                results = list(pool.map(self.init, topics))
        self.assertEqual(sorted(results), [0, 2])
        run = self.root / "runs/fixture-race"
        state = W.jload(run / "state.json")
        self.assertEqual(state["topic"], topics[results.index(0)])
        self.assertEqual(state["revision"], 1)
        self.assertEqual(W.jload(run / "artifacts.json"), {"artifacts": []})
        self.assertEqual(self.init("must not overwrite"), 2)
        self.assertEqual(W.jload(run / "state.json"), state)

    def test_validation_does_not_reserve_and_partial_write_does_not_retry(self):
        from unittest.mock import patch
        run = self.root / "runs/fixture-race"
        self.assertEqual(self.init("bad minutes", "--minutes", "21"), 2)
        self.assertFalse(run.exists())
        with patch.object(W, "jdump", side_effect=OSError("synthetic write failure")):
            with contextlib.redirect_stderr(io.StringIO()) as err:
                self.assertEqual(self.init("interrupted"), 2)
            self.assertIn("initialization incomplete", err.getvalue())
        self.assertTrue(run.is_dir())
        self.assertFalse((run / "state.json").exists())
        self.assertEqual(self.init("must reconcile first"), 2)
        self.assertFalse((run / "state.json").exists())

class ExistingRunTests(unittest.TestCase):
    def test_repo_valid(self):
        self.assertEqual(W.validate(ROOT)[0], [])

if __name__ == "__main__": unittest.main()
