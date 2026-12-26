import unittest
from datetime import datetime, timezone
from drive_key_lifecycle import process_key_lifecycle
from test_drive_onboarding import Fake

class LifecycleFake(Fake):
    def __init__(self):
        super().__init__()
        self.roster=[dict(x,active=True,private=True) for x in self.roster]
        self.run()
        self.trashes=0
        self.lost_trash=False
        self.lost_create=False
        self.disconnect_before_commit=False
        for r in self.roster:
            self.db.execute("INSERT INTO drive_profiles(id,email,label,payload,active,updated) VALUES(?,?,?,'{}',1,?)",
                (r["id"],r["email"],r["id"],self.now()))
        self.db.execute("INSERT INTO workspace(id,payload,updated) VALUES('drive_roster','{}',?)",(self.now(),))
        self.db.commit()
    def now(self):
        return datetime.now(timezone.utc).isoformat()
    def call(self,slug,a,acct):
        if slug=="GOOGLEDRIVE_FIND_FILE":
            data=super().call(slug,a,acct)
            data["files"]=[x for x in data["files"] if not x.get("trashed")]
            return data
        if slug=="GOOGLEDRIVE_TRASH_FILE":
            self.assert_scope(acct,a["file_id"])
            self.files[acct][a["file_id"]]["trashed"]=True
            self.trashes+=1
            if self.lost_trash:
                self.lost_trash=False
                raise RuntimeError("lost response")
            return {"id":a["file_id"],"trashed":True}
        return super().call(slug,a,acct)
    def assert_scope(self,acct,kid):
        assert acct=="drive-a"
        assert self.files[acct][kid]["name"]=="auth.subhajitkey"
    def revoke(self):
        k=self.db.execute("SELECT * FROM drive_access_keys WHERE profile='drive-a'").fetchone()
        self.db.execute("INSERT INTO drive_access_sessions VALUES('old','drive-a',?,?,9999999999)",(k["email"],k["created"]))
        self.db.execute("INSERT INTO monitor_permissions VALUES('drive-a',?,'full',?)",(k["email"],self.now()))
        self.db.execute("INSERT INTO drive_key_lifecycle(email,profile,folder_id,key_file_id,key_created,job,status,updated) VALUES(?,?,?,?,?,'revoke','revoke_pending',?)",(k["email"],k["profile"],k["folder_id"],k["key_file_id"],k["created"],self.now()))
        self.db.commit()
        return k
    def generate(self):
        self.db.execute("UPDATE drive_key_lifecycle SET status='generate_pending',job='generate' WHERE email='a@example.test' AND status='revoked'")
        self.db.commit()
    def process(self):
        return process_key_lifecycle(self.roster,self.call,"cf","a","db")
    def status(self):
        return self.db.execute("SELECT status FROM drive_key_lifecycle").fetchone()[0]

class TestLifecycle(unittest.TestCase):
    def test_revoke_immediate_and_regenerate_exact_account(self):
        f=LifecycleFake();old=f.revoke()
        self.assertEqual(f.db.execute("SELECT profile FROM drive_access_keys").fetchone()[0],"drive-b")
        self.assertEqual(f.db.execute("SELECT COUNT(*) FROM drive_access_sessions").fetchone()[0],0)
        self.assertEqual(f.run()[0]["status"],"owner-revoked")
        self.assertEqual(f.process()[0]["status"],"revoked")
        self.assertTrue(f.files["drive-a"][old["key_file_id"]]["trashed"])
        self.assertEqual(f.run()[0]["status"],"owner-revoked")
        f.generate()
        self.assertEqual(f.process()[0]["status"],"generated")
        new=f.db.execute("SELECT * FROM drive_access_keys WHERE profile='drive-a'").fetchone()
        self.assertNotEqual(new["key_file_id"],old["key_file_id"])
        self.assertNotEqual(new["verifier"],old["verifier"])
        self.assertEqual(f.db.execute("SELECT mode FROM monitor_permissions").fetchone()[0],"full")
        self.assertIsNone(f.db.execute("SELECT next_verifier FROM drive_key_lifecycle").fetchone()[0])
        self.assertEqual(f.process(),[])
    def test_lost_trash_and_create_responses_recover(self):
        f=LifecycleFake();f.revoke();f.lost_trash=True
        self.assertEqual(f.process()[0]["status"],"revoke_pending")
        self.assertEqual(f.process()[0]["status"],"revoked")
        self.assertEqual(f.trashes,1)
        f.generate();f.fail_after_create=True
        self.assertEqual(f.process()[0]["status"],"generate_pending")
        self.assertEqual(f.process()[0]["status"],"generated")
        self.assertEqual(f.count,5)
    def test_shared_or_stale_or_disconnected_block(self):
        for mode in ("shared","stale","disconnected"):
            f=LifecycleFake();old=f.revoke()
            if mode=="shared": f.files["drive-a"][old["key_file_id"]]["shared"]=True
            if mode=="stale": f.db.execute("UPDATE workspace SET updated='2000-01-01T00:00:00Z' WHERE id='drive_roster'")
            if mode=="disconnected": f.db.execute("UPDATE drive_profiles SET active=0 WHERE id='drive-a'")
            f.db.commit()
            self.assertEqual(f.process()[0]["status"],"revoke_pending")
            self.assertEqual(f.trashes,0)
    def test_reconnect_tombstone_blocks_onboarding_and_insert(self):
        f=LifecycleFake();old=f.revoke();f.process()
        f.roster[0]["id"]="drive-new"
        f.files["drive-new"]=f.files.pop("drive-a")
        self.assertEqual(f.run()[0]["status"],"owner-revoked")
        with self.assertRaises(Exception):
            f.db.execute("INSERT INTO drive_access_keys VALUES('drive-new',?,?,?,?,?)",(old["email"],old["verifier"],old["folder_id"],old["key_file_id"],old["created"]))
    def test_generation_disconnection_race_does_not_register(self):
        f=LifecycleFake();f.revoke();f.process();f.generate()
        original=f.call
        def call(slug,a,acct):
            r=original(slug,a,acct)
            if slug=="GOOGLEDRIVE_CREATE_FILE_FROM_TEXT":
                f.db.execute("UPDATE drive_profiles SET active=0 WHERE id='drive-a'");f.db.commit()
            return r
        f.call=call
        self.assertEqual(f.process()[0]["status"],"generate_pending")
        self.assertIsNone(f.db.execute("SELECT profile FROM drive_access_keys WHERE profile='drive-a'").fetchone())
        self.assertIsNone(f.db.execute("SELECT profile FROM monitor_permissions WHERE profile='drive-a'").fetchone())

if __name__=="__main__":unittest.main()
