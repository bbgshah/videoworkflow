import copy
import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from blueprint import validate
class BlueprintTest(unittest.TestCase):
    def setUp(self):
        self.cfg=json.loads((Path(__file__).resolve().parents[1]/"workflow.json").read_text())
        self.draft={"type":"pidailey-studio-draft","version":1,"drafts":{"blueprint":{s["id"]:s.get("deps",[])[:] for s in self.cfg["steps"]}}}
    def test_identity_and_new_safe_edge(self):
        result=validate(self.cfg,self.draft)
        self.assertFalse(result["owner_approval"]);self.assertEqual(result["candidate"],self.cfg)
        self.draft["drafts"]["blueprint"]["12-upload"].append("01-research")
        result=validate(self.cfg,self.draft)
        self.assertEqual(len(result["changes"]),1)
        self.assertEqual(result["candidate"]["gates"],self.cfg["gates"])
    def test_cannot_remove_prerequisite_or_create_cycle(self):
        x=copy.deepcopy(self.draft);x["drafts"]["blueprint"]["12-upload"]=[]
        with self.assertRaises(ValueError):validate(self.cfg,x)
        x=copy.deepcopy(self.draft);x["drafts"]["blueprint"]["01-research"]=["12-upload"]
        with self.assertRaises(ValueError):validate(self.cfg,x)
    def test_optional_reference_parallel(self):
        if any(s.get("optional")=="reference" for s in self.cfg["steps"]):
            self.draft["drafts"]["blueprint"]["03-script"].append("05-reference")
            with self.assertRaises(ValueError):validate(self.cfg,self.draft)
