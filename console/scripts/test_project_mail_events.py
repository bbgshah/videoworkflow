import datetime as dt
import unittest
from project_mail_events import plan_updates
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
if __name__=="__main__":unittest.main()
