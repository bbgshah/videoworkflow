import hashlib
import pathlib
import sqlite3
import unittest
from drive_rotation import rotate_pending

class Fake:
    def __init__(self):
        self.db=sqlite3.connect(":memory:")
        self.db.row_factory=sqlite3.Row
        self.db.executescript("""
        CREATE TABLE drive_access_keys(profile TEXT PRIMARY KEY,email TEXT,verifier TEXT,folder_id TEXT,key_file_id TEXT,created TEXT);
        CREATE TABLE drive_access_sessions(id TEXT,profile TEXT);
        INSERT INTO drive_access_keys VALUES('googledrive_a','a@example.test','old-verifier','folder','key','old');
        INSERT INTO drive_access_sessions VALUES('old-session','googledrive_a'),('other-session','other');
        """)
        self.db.executescript((pathlib.Path(__file__).parent.parent/"migrations/0008_drive_key_rotation.sql").read_text())
        self.db.execute("INSERT INTO drive_key_rotations(id,profile,email,folder_id,key_file_id,key_created,status,created,updated) VALUES(?,?,?,?,?,?,'pending','now','now')",("job","googledrive_a","a@example.test","folder","key","old"))
        self.db.commit()
        self.key_name="auth.subhajitkey";self.mime="text/plain";self.raw="old-key";self.edits=0;self.lost=False;self.shared=False
        self.roster=[{"id":"googledrive_a","email":"a@example.test"}]
    def call(self,slug,a,acct):
        if slug=="CLOUDFLARE_EXECUTE_D1_QUERY":
            results=[]
            with self.db:
                for item in a.get("batch",[a]):
                    cursor=self.db.execute(item["sql"],item.get("params",[]))
                    results.append({"success":True,"results":[dict(x) for x in cursor]})
            return {"success":True,"result":results}
        self.assert_account(acct)
        if slug=="GOOGLEDRIVE_GET_FILE_METADATA":
            if a["fileId"]=="root":return {"id":"root"}
            root=a["fileId"]=="folder"
            return {"id":a["fileId"],"mimeType":"application/vnd.google-apps.folder" if root else self.mime,"name":"subhajit-workflow" if root else self.key_name,"parents":["root" if root else "folder"],"ownedByMe":True,"shared":self.shared,"trashed":False,"md5Checksum":hashlib.md5(self.raw.encode()).hexdigest(),"size":str(len(self.raw))}
        if slug=="GOOGLEDRIVE_FIND_FILE":
            return {"files":[{"id":"folder" if "subhajit-workflow" in a["q"] else "key"}]}
        if slug=="GOOGLEDRIVE_LIST_PERMISSIONS":
            return {"permissions":[{"type":"user","role":"owner","emailAddress":"a@example.test"}]}
        if slug=="GOOGLEDRIVE_EDIT_FILE":
            assert a["file_id"]=="key"
            self.raw=a["content"];self.mime=a["mime_type"];self.edits+=1
            if self.lost:self.lost=False;raise RuntimeError("response lost")
            return {"id":"key"}
        raise ValueError("unknown tool")
    def assert_account(self,acct):
        assert acct=="googledrive_a"
    def run(self):return rotate_pending(self.roster,self.call,"cf","account","database")
    def status(self):return self.db.execute("SELECT status FROM drive_key_rotations WHERE id='job'").fetchone()[0]

class RotationTest(unittest.TestCase):
    def test_rotate_and_revoke_exact_account(self):
        f=Fake();self.assertEqual(f.run()[0]["status"],"completed")
        self.assertEqual(f.status(),"completed");self.assertEqual(f.edits,1)
        self.assertNotEqual(f.raw,"old-key");self.assertEqual(f.mime,"application/octet-stream")
        self.assertEqual(f.db.execute("SELECT profile FROM drive_access_sessions").fetchone()[0],"other")
        self.assertNotEqual(f.db.execute("SELECT verifier FROM drive_access_keys").fetchone()[0],"old-verifier")
        self.assertIsNone(f.db.execute("SELECT next_verifier FROM drive_key_rotations").fetchone()[0])
        self.assertEqual(f.run(),[])
    def test_legacy_filename_blocked(self):
        for legacy in ("key.txt","key.subhajitkey"):
            f=Fake();f.key_name=legacy
            self.assertEqual(f.run()[0]["status"],"pending");self.assertEqual(f.edits,0)
            self.assertEqual(f.raw,"old-key")
            self.assertEqual(f.db.execute("SELECT verifier FROM drive_access_keys").fetchone()[0],"old-verifier")
            self.assertEqual(f.db.execute("SELECT COUNT(*) FROM drive_access_sessions").fetchone()[0],2)
    def test_retry_lost_response_without_overwriting(self):
        f=Fake();f.lost=True
        self.assertEqual(f.run()[0]["status"],"pending");self.assertEqual(f.edits,1)
        first=f.raw
        self.assertEqual(f.run()[0]["status"],"completed");self.assertEqual(f.edits,1)
        self.assertEqual(f.raw,first)
    def test_account_mismatch_and_shared_block(self):
        f=Fake();f.roster[0]["email"]="other@example.test"
        self.assertEqual(f.run()[0]["status"],"pending");self.assertEqual(f.edits,0)
        f=Fake();f.shared=True
        self.assertEqual(f.run()[0]["status"],"pending");self.assertEqual(f.edits,0)
    def test_external_edit_blocks_retry(self):
        f=Fake();f.lost=True;f.run();f.raw="externally replaced key"
        self.assertEqual(f.run()[0]["status"],"pending");self.assertEqual(f.edits,1)
        self.assertEqual(f.raw,"externally replaced key")

if __name__=="__main__":unittest.main()
