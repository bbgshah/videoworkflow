import contextlib
import datetime as dt
import http.server
import io
import json
import os
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from pidailey import fcc as F

MODEL = "nvidia_nim/fixture/synthetic-model"
TOKEN = "synthetic-only-fixture-abcdefghijklmnopqrstuvwxyz-0123456789"

def config():
    return dict(schema=1, enabled=True, provider="nvidia_nim", model=MODEL,
                cost_cap_usd=0, attestation={"checked_at": F.utcnow().isoformat(),
                    **{k: True for k in F.ATTESTATIONS}})

def response(model=MODEL, usage=None, tool=False):
    message = {"role": "assistant", "content": json.dumps({"draft": "Synthetic draft", "caveat": "Unverified"})}
    if tool:
        message["tool_calls"] = [{"type": "function"}]
    return json.dumps({"model": model, "choices": [{"finish_reason": "stop", "message": message}],
                       "usage": usage}).encode()

class SyntheticServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    def __init__(self, status=200, body=None, headers=None):
        super().__init__(("127.0.0.1", 0), Handler)
        self.seen = []
        self.status = status
        self.body = response() if body is None else body
        self.headers = headers or {}

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_POST(self):
        length = int(self.headers["Content-Length"])
        self.server.seen.append((self.path, self.headers["Authorization"], json.loads(self.rfile.read(length))))
        self.send_response(self.server.status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(self.server.body)))
        for key, value in self.server.headers.items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(self.server.body)

@contextlib.contextmanager
def fake_server(**kwargs):
    server = SyntheticServer(**kwargs)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with patch.object(F, "PORT", server.server_port):
            yield server
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=2)

class FCCTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.private = Path(self.temp.name)/"fcc-benchmark.json"
        self.cfg = config()
        self.private.write_text(json.dumps(self.cfg))
        self.private.chmod(0o600)

    def authorize_fixture(self):
        # Only tests substitute a synthetic approved catalog. Shipped source empty.
        expiry = (F.utcnow()+dt.timedelta(hours=1)).isoformat()
        return patch.object(F, "APPROVED_MODEL_CATALOG", {("nvidia_nim", MODEL): expiry})

    def invoke(self, task="hook_ideas", digest=None, authorized=True):
        if digest is None:
            digest = F.plan(self.cfg, task)["request_sha256"]
        return F.run(self.cfg, task, self.private, digest, authorized)

    def test_offline_default_and_empty_reviewed_catalog(self):
        self.assertEqual(F.APPROVED_MODEL_CATALOG, {})
        self.assertEqual(F.status(F.default_config())["status"], "disabled")
        self.assertIsNone(F.status(F.default_config())["provider_available"])
        with patch.object(F, "post") as post:
            self.assertEqual(F.status(self.cfg)["status"], "reviewed_model_not_enabled")
            self.assertFalse(F.status(self.cfg)["real_workflows_enabled"])
            self.assertIsNotNone(F.plan(self.cfg, "hook_ideas")["request_sha256"])
            with self.assertRaises(F.Blocked):
                self.invoke()
            post.assert_not_called()
        with contextlib.redirect_stdout(io.StringIO()) as out:
            self.assertEqual(F.main(["status"]), 0)
        self.assertEqual(json.loads(out.getvalue())["status"], "disabled")

    def test_provider_and_config_fail_closed(self):
        self.assertTrue(F.valid_model("openrouter_free", "open_router/fixture/model:free"))
        for model in ("open_router/openrouter/free", "open_router/openrouter/auto:free",
                      "open_router/a/b", "https://evil.example/model", "open_router/a/../b:free"):
            self.assertFalse(F.valid_model("openrouter_free", model), model)
        self.assertFalse(F.valid_model("unknown", MODEL))
        for bad in ({**self.cfg, "endpoint": "https://example.invalid"}, {**self.cfg, "cost_cap_usd": 1},
                    {**self.cfg, "token": TOKEN}, {**self.cfg, "schema": True}):
            with self.assertRaises(F.Blocked):
                F.validate_config(bad)
        self.assertEqual(F.read_config(self.private), self.cfg)
        if os.name == "posix":
            self.private.chmod(0o644)
            with self.assertRaises(F.Blocked):
                F.read_config(self.private)
            self.private.chmod(0o600)
        self.private.write_text('{"schema":1,"schema":1}')
        with self.assertRaises(F.Blocked):
            F.read_config(self.private)

    def test_expiry_and_exact_request_confirmation(self):
        with self.authorize_fixture(), patch.object(F, "post") as post:
            old = {**self.cfg["attestation"], "checked_at": (F.utcnow()-dt.timedelta(days=2)).isoformat()}
            self.assertEqual(F.readiness({**self.cfg, "attestation": old}), "local_checklist_expired")
            missing = {**self.cfg["attestation"], "fallback_disabled": False}
            self.assertEqual(F.readiness({**self.cfg, "attestation": missing}), "local_checklist_incomplete")
            self.assertNotEqual(F.plan(self.cfg, "hook_ideas")["request_sha256"], F.plan(self.cfg, "script_draft")["request_sha256"])
            with self.assertRaises(F.Blocked):
                self.invoke(digest="0"*64)
            with self.assertRaises(F.Blocked):
                self.invoke(authorized=False)
            post.assert_not_called()

    def test_fixed_loopback_single_synthetic_request(self):
        with self.authorize_fixture(), patch.dict(os.environ, {F.TOKEN_ENV: TOKEN, "http_proxy": "http://127.0.0.1:1"}):
            with fake_server(body=response(usage={"prompt_tokens": 11, "completion_tokens": 6, "total_tokens": 17})) as server:
                result = self.invoke()
                self.assertEqual(result["status"], "synthetic_draft")
                self.assertEqual(result["observed_usage"]["total_tokens"], 17)
                self.assertFalse(result["production_verified"])
                self.assertTrue(result["human_review_required"])
                self.assertEqual(len(server.seen), 1)
                path, auth, payload = server.seen[0]
                self.assertEqual(path, "/v1/chat/completions")
                self.assertEqual(auth, "Bearer "+TOKEN)
                self.assertEqual(payload, F.payload("hook_ideas", MODEL))
                self.assertNotIn("tools", payload)
                self.assertFalse(payload["stream"])
            with fake_server(status=302, headers={"Location": "https://example.invalid"}, body=b"") as server:
                self.assertEqual(self.invoke()["http_status"], 302)
                self.assertEqual(len(server.seen), 1)

    def test_weak_token_rejected_before_transport(self):
        with patch.object(F.http.client, "HTTPConnection") as connection:
            with self.assertRaises(F.Blocked):
                F.post(F.payload("hook_ideas", MODEL), "a"*32)
            connection.assert_not_called()

    def test_429_persists_and_no_auto_retry(self):
        with self.authorize_fixture(), patch.dict(os.environ, {F.TOKEN_ENV: TOKEN}):
            with fake_server(status=429, headers={"Retry-After": "3600"}, body=b"") as server:
                first = self.invoke()
                self.assertEqual(first["status"], "cooldown")
                self.assertGreaterEqual(first["not_before"], int(time.time())+3599)
                self.assertEqual(F.cooldown_until(F.cooldown_path(self.private)), first["not_before"])
                self.assertEqual(self.invoke(), first)
                self.assertEqual(len(server.seen), 1)

    def test_uncertain_dispatch_requires_reconciliation(self):
        with self.authorize_fixture(), patch.object(F, "post", return_value=(0, None)) as post:
            result = self.invoke()
            self.assertEqual(result["status"], "outcome_unverified")
            self.assertTrue(F.cooldown_path(self.private).with_suffix(".lock").exists())
            with self.assertRaisesRegex(F.Blocked, "reconciliation"):
                self.invoke()
            post.assert_called_once()

    def test_json_shape_and_actual_usage_only(self):
        self.assertEqual(F.normalize(response(), MODEL)["observed_usage"], None)
        self.assertEqual(F.normalize(response(model="another/model"), MODEL)["status"], "invalid_response")
        self.assertEqual(F.normalize(response(tool=True), MODEL)["status"], "invalid_response")
        self.assertEqual(F.normalize(b'{"model":"bad","model":"bad"}', MODEL)["status"], "invalid_response")
        self.assertEqual(F.normalize(response(usage={"prompt_tokens": 5, "completion_tokens": 4, "total_tokens": 1}), MODEL)["observed_usage"], None)

if __name__ == "__main__":
    unittest.main()
