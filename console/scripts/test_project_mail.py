import unittest
from project_mail import render,provider_args

class MailTests(unittest.TestCase):
    def test_professional_welcome_no_raw_key(self):
        m=render("welcome","owner@example.test",{},"event-123456")
        self.assertIn("Your workspace is ready",m["html"])
        self.assertIn("subhajit-workflow",m["html"])
        self.assertIn("auth.subhajitkey",m["html"])
        self.assertIn("<table",m["html"])
        self.assertIn('href="https://console.pidailey.workers.dev/"',m["html"])
        self.assertIn('src="https://console.pidailey.workers.dev/logo.png"',m["html"])
        self.assertNotIn("bbgshah.github.io",m["html"])
        self.assertNotIn("<script",m["html"])
    def test_escaped_workflow_and_no_cross_account(self):
        m=render("run_update","owner@example.test",{"run":"run-test","topic":"<img src=x onerror=alert(1)>","stage":"Script","status":"Ready"},"event-123456")
        self.assertIn("&lt;img",m["html"])
        self.assertNotIn("<img src=x",m["html"])
        self.assertNotIn("other@example.test",m["html"])
        self.assertIn("Approval and publishing actions remain",m["html"])
    def test_exact_sender_flags(self):
        a=provider_args("welcome","recipient@example.test",{},"event-123456","mailbox@example.test")
        self.assertEqual(a["from_email"],"mailbox@example.test")
        self.assertEqual(a["recipient_email"],"recipient@example.test")
        self.assertTrue(a["is_html"])
        self.assertFalse(a["include_signature"])
        self.assertNotIn("cc",a)
        self.assertNotIn("bcc",a)
    def test_payload_rejects_credential_or_arbitrary_fields(self):
        with self.assertRaises(ValueError):render("welcome","owner@example.test",{"key":"secret"},"event-123456")
        with self.assertRaises(ValueError):render("key_replaced","bad\n@example.test",{},"event-123456")
        with self.assertRaises(ValueError):render("run_update","owner@example.test",{"run":"../run","topic":"Original","stage":"Art","status":"Ready"},"event-123456")
        with self.assertRaises(ValueError):render("owner_review","owner@example.test",{"run":"run-test","topic":"Original","stage":"Art","status":"Ready"},"event-123456")
    def test_boxed_console_login_and_plain_equivalent(self):
        m=render("drive_login","owner@example.test",{"authenticated_at":"2026-12-26T10:43:09Z"},"pm-123456789012345678901234")
        self.assertIn("Successful Drive authentication",m["html"])
        self.assertIn('href="https://console.pidailey.workers.dev/"',m["html"])
        self.assertIn('src="https://console.pidailey.workers.dev/icon.png"',m["html"])
        self.assertNotIn("bbgshah.github.io",m["plain"])
        self.assertIn("Subhajit’s Console",m["html"])
        self.assertIn("26 December 2026, 10:43:09 UTC",m["html"])
        self.assertIn("26 December 2026, 10:43:09 UTC",m["plain"])
        self.assertIn("<table",m["html"]);self.assertIn("If you did not sign in",m["plain"])
        self.assertNotIn("auth.subhajitkey",m["html"])
        with self.assertRaises(ValueError):render("drive_login","owner@example.test",{"authenticated_at":"2026-12-26T10:43:09","token":"secret"},"event-123456")
        with self.assertRaises(ValueError):render("drive_login","owner@example.test",{"authenticated_at":"2026-12-26T10:43:09"},"event-123456")
    def test_digest_measurement_inputs(self):
        m=render("digest","owner@example.test",{"active":0,"ready":0,"blocked":0,"checked_at":"2026-01-01T00:00:00Z"},"event-123456")
        self.assertIn("Active runs",m["html"])
        with self.assertRaises(ValueError):render("digest","owner@example.test",{"active":0,"ready":0,"blocked":0,"checked_at":"2026-01-01"},"event-123456")

if __name__=="__main__":unittest.main()
