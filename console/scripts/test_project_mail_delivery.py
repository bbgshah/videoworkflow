from pathlib import Path
import sqlite3
import unittest
from project_mail_delivery import send_verified_event

class Provider:
    def __init__(self):
        self.db=sqlite3.connect(":memory:");self.db.row_factory=sqlite3.Row
        self.db.executescript("CREATE TABLE drive_access_keys(profile TEXT PRIMARY KEY,email TEXT);INSERT INTO drive_access_keys VALUES('drive-a','a@example.test');")
        self.db.executescript((Path(__file__).parent.parent/"migrations/0010_project_mail.sql").read_text())
        self.emails=[];self.fail=False;self.from_email="project@example.test"
    def call(self,slug,args,account):
        if slug=="CLOUDFLARE_EXECUTE_D1_QUERY":
            with self.db:
                cur=self.db.execute(args["sql"],args.get("params",[]))
                data=[dict(x) for x in cur]
            return {"success":True,"result":[{"success":True,"results":data,"meta":{"changes":max(0,cur.rowcount)}}]}
        if slug=="GMAIL_GET_PROFILE":return {"emailAddress":self.from_email}
        if slug=="GMAIL_SEND_EMAIL":
            self.emails.append(args)
            if self.fail:raise RuntimeError("response lost")
            return {"id":"provider-message-1"}
        raise AssertionError(slug)
    def run(self,**overrides):
        args=dict(kind="welcome",event_id="verified-setup-a",profile="drive-a",context={},
            roster=[{"id":"drive-a","email":"a@example.test","private":True,"active":True}],
            sender_email="project@example.test",sender_account="gmail-a",owner_approved=True,
            allowed_kinds={"welcome","key_replaced"},invoke=self.call,cf_account="cf",account_id="a",database_id="db")
        args.update(overrides)
        return send_verified_event(**args)

class DeliveryTests(unittest.TestCase):
    def test_only_approved_and_deduplicated(self):
        p=Provider()
        self.assertEqual(p.run(owner_approved=False)["status"],"not_authorized")
        self.assertEqual(p.run(allowed_kinds=set())["status"],"not_authorized")
        self.assertFalse(p.emails)
        self.assertEqual(p.run()["status"],"sent")
        self.assertEqual(p.run()["status"],"previous_sent")
        self.assertEqual(len(p.emails),1)
        self.assertTrue(p.emails[0]["is_html"])
        self.assertEqual(p.emails[0]["recipient_email"],"a@example.test")
    def test_recipients_and_sender(self):
        p=Provider()
        self.assertEqual(p.run(roster=[])["status"],"recipient_not_active")
        self.assertEqual(p.run(roster=[{"id":"drive-a","email":"b@example.test","private":True,"active":True}])["status"],"recipient_not_registered")
        p.from_email="different@example.test";self.assertEqual(p.run()["status"],"sender_mismatch")
        self.assertFalse(p.emails)
    def test_lost_send_response_is_never_retried(self):
        p=Provider();p.fail=True
        self.assertEqual(p.run()["status"],"uncertain")
        self.assertEqual(p.run()["status"],"previous_uncertain")
        self.assertEqual(len(p.emails),1)
    def test_duplicate_email_and_team_connection(self):
        p=Provider()
        self.assertEqual(p.run(roster=[{"id":"drive-a","email":"a@example.test","private":False,"active":True}])["status"],"recipient_not_active")
        r=[{"id":"drive-a","email":"a@example.test","private":True,"active":True},{"id":"other","email":"a@example.test","private":True,"active":True}]
        self.assertEqual(p.run(roster=r)["status"],"ambiguous_recipient")
        self.assertFalse(p.emails)

if __name__=="__main__":unittest.main()
