import datetime as dt
import unittest
from project_mail_events import plan_updates, scheduled_notifications
from project_mail_delivery import send_verified_event
from pathlib import Path
import sqlite3
class UpdateTests(unittest.TestCase):
    def test_only_active_generation_current_action_and_verified_completed(self):
        now=dt.datetime.now(dt.timezone.utc).isoformat()
        approved=(dt.datetime.now(dt.timezone.utc)-dt.timedelta(hours=1)).isoformat()
        runs=[{"run":"one","topic":"Original","revision":4,"generation":2,"active":1,"approval_final":"pending"}]
        stages=[{"run":"one","step":"09-render-qa","state":"done"},{"run":"one","step":"11-quality-check","state":"done"}]
        events=[
          {"id":"one:g2:3:09-render-qa","run":"one","revision":3,"title":"Render and QA completed","detail":"Muse","created":now},
          {"id":"one:g2:4:handoff","run":"one","revision":4,"title":"Upload · pending","detail":"Claude · Final approval required","created":now},
          {"id":"one:1:09-render-qa","run":"one","revision":1,"title":"Render completed","detail":"Muse","created":now},
          {"id":"deleted:4:handoff","run":"deleted","revision":4,"title":"Upload · blocked","detail":"Claude","created":now},
          {"id":"one:g2:1:handoff","run":"one","revision":1,"title":"Upload · pending","detail":"Claude · Final approval required","created":now},
        ]
        result=plan_updates(events,runs,stages,approved)
        self.assertEqual([x["kind"] for x in result],["owner_review","run_update"])
        self.assertEqual(result[1]["context"]["status"],"Completed")
    def test_completed_after_reset_and_preapproval_not_mailed(self):
        now=dt.datetime.now(dt.timezone.utc).isoformat();approved=(dt.datetime.now(dt.timezone.utc)-dt.timedelta(minutes=5)).isoformat()
        runs=[{"run":"one","topic":"Original","revision":3,"generation":1,"active":1}]
        stages=[{"run":"one","step":"09-render-qa","state":"pending"}]
        e={"id":"one:2:09-render-qa","run":"one","revision":2,"title":"Render completed","detail":"Muse","created":now}
        self.assertEqual(plan_updates([e],runs,stages,approved),[])
        stages[0]["state"]="done";e["created"]=(dt.datetime.now(dt.timezone.utc)-dt.timedelta(hours=1)).isoformat()
        self.assertEqual(plan_updates([e],runs,stages,approved),[])


class LoginProvider:
    def __init__(self):
        self.db=sqlite3.connect(":memory:");self.db.row_factory=sqlite3.Row
        for p in sorted((Path(__file__).parent.parent/"migrations").glob("*.sql")):self.db.executescript(p.read_text())
        self.now=dt.datetime.now(dt.timezone.utc)
        self.approved=(self.now-dt.timedelta(hours=1)).isoformat()
        self.roster=[{"id":"googledrive_a","email":"a@example.test","active":True,"private":True},{"id":"googledrive_b","email":"b@example.test","active":True,"private":True}]
        self.mails=[];self.fail=False;self.sender="project@example.test"
        for p in self.roster:
            self.db.execute("INSERT INTO drive_profiles(id,email,label,payload,updated,active) VALUES(?,?,?,?,?,1)",(p["id"],p["email"],"fixture","{}",self.now.isoformat()))
            self.db.execute("INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)",(p["id"],p["email"],"fixture-verifier","fixture-folder","fixture-key",self.now.isoformat()))
            self.db.execute("INSERT INTO project_mail_events(event_key,profile,recipient,kind,template_version,status,created,updated) VALUES(?,?,?,'welcome',1,'sent',?,?)",("welcome-"+p["id"],p["id"],p["email"],self.now.isoformat(),self.now.isoformat()))
        self.db.execute("INSERT INTO workspace(id,payload,updated) VALUES('workflow',?,?)",('{"runs":[]}',self.now.isoformat()))
        self.db.execute("INSERT INTO workspace(id,payload,updated) VALUES('drive_roster','{}',?)",(self.now.isoformat(),))
        self.db.commit()
    def event(self,i,p=None,created=None,recipient=None):
        p=p or self.roster[0];at=(created or self.now-dt.timedelta(minutes=1)).isoformat();ref=f"pm-{i:024x}"
        self.db.execute("INSERT INTO project_mail_events(event_key,profile,recipient,kind,template_version,status,created,updated) VALUES(?,?,?,'drive_login',1,'pending',?,?)",(ref,p["id"],recipient or p["email"],at,at));self.db.commit()
        return ref,at
    def call(self,slug,args,account):
        if slug=="CLOUDFLARE_EXECUTE_D1_QUERY":
            with self.db:
                cur=self.db.execute(args["sql"],args.get("params",[]))
                rows=[dict(x) for x in cur]
            return {"success":True,"result":[{"success":True,"results":rows,"meta":{"changes":max(0,cur.rowcount)}}]}
        if slug=="GMAIL_GET_PROFILE":return {"emailAddress":self.sender}
        if slug=="GMAIL_SEND_EMAIL":
            self.mails.append(args)
            if self.fail:raise RuntimeError("lost provider acceptance")
            return {"id":"fixture-message-"+str(len(self.mails))}
        raise AssertionError(slug)
    def schedule(self,**overrides):
        args=dict(roster=self.roster,sender_email="project@example.test",sender_account="fixture-mailbox",approved_at=self.approved,owner_approved=True,login_owner_approved=True,login_approved_at=self.approved,login_sender_email="project@example.test",invoke=self.call,cf_account="fixture",account_id="fixture",database_id="fixture")
        args.update(overrides)
        return scheduled_notifications(**args)
    def status(self,ref):
        return self.db.execute("SELECT status FROM project_mail_events WHERE event_key=?",(ref,)).fetchone()[0]

class LoginNotificationTests(unittest.TestCase):
    def test_scheduled_separate_approval_cutoff_limits_and_dedupe(self):
        p=LoginProvider()
        old,_=p.event(1,created=p.now-dt.timedelta(hours=2))
        wrong,_=p.event(2,recipient="b@example.test")
        a=[p.event(i)[0] for i in range(3,7)]
        b,_=p.event(7,p.roster[1])
        p.schedule(login_owner_approved=False);self.assertEqual(len(p.mails),0)
        p.schedule(login_approved_at=None);self.assertEqual(len(p.mails),0)
        p.schedule(login_sender_email="wrong@example.test");self.assertEqual(len(p.mails),0)
        p.sender="other@example.test";p.schedule();self.assertEqual(len(p.mails),0)
        p.sender="project@example.test";jobs=p.schedule()
        self.assertEqual(len(p.mails),4)
        self.assertEqual(sum(x["recipient_email"]=="a@example.test" for x in p.mails),3)
        self.assertEqual(sum(x["recipient_email"]=="b@example.test" for x in p.mails),1)
        self.assertTrue(all(x["from_email"]=="project@example.test" and x["is_html"] for x in p.mails))
        self.assertTrue(all("<table" in x["body"] and "Successful Drive authentication" in x["body"] for x in p.mails))
        self.assertEqual(p.status(b),"sent");self.assertEqual(p.status(old),"cancelled");self.assertEqual(p.status(wrong),"pending")
        p.schedule();self.assertEqual(len(p.mails),5);p.schedule();self.assertEqual(len(p.mails),5)
        self.assertTrue(all(p.status(ref)=="sent" for ref in a))
    def test_inactive_shared_ambiguous_stale_and_uncertain_no_resend(self):
        p=LoginProvider();ref,_=p.event(1)
        p.schedule(roster=[{**p.roster[0],"private":False},p.roster[1]]);self.assertEqual(len(p.mails),0)
        p.schedule(roster=[{**p.roster[0],"active":False},p.roster[1]]);self.assertEqual(len(p.mails),0)
        p.schedule(roster=p.roster+[{"id":"duplicate","email":"a@example.test","active":True,"private":False}]);self.assertEqual(len(p.mails),0)
        p.db.execute("UPDATE workspace SET updated=? WHERE id='drive_roster'",((p.now-dt.timedelta(minutes=71)).isoformat(),));p.db.commit()
        p.schedule();self.assertEqual(len(p.mails),0)
        p.db.execute("UPDATE workspace SET updated=? WHERE id='drive_roster'",(p.now.isoformat(),))
        p.db.execute("UPDATE drive_profiles SET active=0 WHERE id='googledrive_a'");p.db.commit()
        p.schedule();self.assertEqual(len(p.mails),0)
        p.db.execute("UPDATE drive_profiles SET active=1 WHERE id='googledrive_a'");p.db.commit()
        p.fail=True;p.schedule();self.assertEqual(p.status(ref),"uncertain")
        p.schedule();self.assertEqual(len(p.mails),1)
    def test_direct_delivery_cannot_fabricate_or_retarget_login(self):
        p=LoginProvider();ref,at=p.event(1)
        args=dict(kind="drive_login",event_id=ref,profile="googledrive_a",context={"authenticated_at":at},roster=p.roster,sender_email="project@example.test",sender_account="fixture-mailbox",owner_approved=True,allowed_kinds={"drive_login"},login_owner_approved=True,login_sender_email="project@example.test",login_approved_at=p.approved,invoke=p.call,cf_account="fixture",account_id="fixture",database_id="fixture")
        self.assertEqual(send_verified_event(**{**args,"event_id":"pm-"+"f"*24})["status"],"invalid_event")
        self.assertEqual(send_verified_event(**{**args,"profile":"googledrive_b"})["status"],"invalid_event")
        self.assertEqual(send_verified_event(**{**args,"login_owner_approved":False})["status"],"not_authorized")
        self.assertEqual(len(p.mails),0)

if __name__=="__main__":unittest.main()
