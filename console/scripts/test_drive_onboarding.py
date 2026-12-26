import base64
import hashlib
import pathlib
import sqlite3
import unittest
from drive_onboarding import onboard

class Fake:
    def __init__(self):
        self.db=sqlite3.connect(":memory:")
        self.db.row_factory=sqlite3.Row
        for p in sorted((pathlib.Path(__file__).parent.parent/"migrations").glob("*.sql")):
            self.db.executescript(p.read_text())
        self.files={}
        self.count=0
        self.fail_after_create=False
        self.renames=0
        self.lose_rename=False
        self.roster=[{"id":"drive-a","email":"a@example.test"},{"id":"drive-b","email":"b@example.test"}]
    def call(self,slug,a,acct):
        if slug=="CLOUDFLARE_EXECUTE_D1_QUERY":
            batch=a.get("batch",[a])
            records=[]
            with self.db:
                for q in batch:
                    r=self.db.execute(q["sql"],q.get("params",[]))
                    records.append({"success":True,"results":[dict(x) for x in r]})
            return {"success":True,"result":records}
        f=self.files.setdefault(acct,{})
        email=next(x["email"] for x in self.roster if x["id"]==acct)
        root="root-"+email.split("@")[0]
        if slug=="GOOGLEDRIVE_GET_FILE_METADATA":
            return {"id":root} if a["fileId"]=="root" else {k:v for k,v in f[a["fileId"]].items() if k!="raw"}
        if slug=="GOOGLEDRIVE_FIND_FILE":
            return {"files":[{k:v for k,v in x.items() if k!="raw"} for x in f.values() if "name = '"+x["name"]+"'" in a["q"] and "'"+x["parents"][0]+"' in parents" in a["q"]]}
        if slug=="GOOGLEDRIVE_LIST_PERMISSIONS":
            if f[a["fileId"]]["shared"]: return {"permissions":[{"role":"owner","type":"user","emailAddress":email},{"role":"reader","type":"anyone"}]}
            return {"permissions":[{"role":"owner","type":"user","emailAddress":email}]}
        if slug=="GOOGLEDRIVE_UPDATE_FILE_PUT":
            assert set(a)=={"fileId","name"}
            f[a["fileId"]]["name"]=a["name"]
            self.renames+=1
            if self.lose_rename:
                self.lose_rename=False
                raise RuntimeError("rename response lost")
            return {"id":a["fileId"]}
        if slug in ("GOOGLEDRIVE_CREATE_FOLDER","GOOGLEDRIVE_CREATE_FILE_FROM_TEXT"):
            self.count+=1
            id="file-"+str(self.count)
            is_folder=slug.endswith("FOLDER")
            raw=a.get("text_content")
            f[id]={"id":id,"name":a.get("name",a.get("file_name")),"mimeType":"application/vnd.google-apps.folder" if is_folder else "text/plain","parents":[a.get("parent_id",root)],"ownedByMe":True,"shared":False,"trashed":False,"raw":raw}
            if raw is not None:
                f[id].update({"md5Checksum":hashlib.md5(raw.encode()).hexdigest(),"size":str(len(raw))})
                if self.fail_after_create:
                    self.fail_after_create=False
                    raise RuntimeError("lost response after actual file creation")
            return {"id":id}
        raise AssertionError(slug)
    def run(self):
        return onboard(self.roster,self.call,"cf","a","db")

class Test(unittest.TestCase):
    def test_new_repeat_and_identity_isolation(self):
        f=Fake()
        self.assertEqual([x["status"] for x in f.run()],["registered","registered"])
        self.assertEqual(f.count,4)
        keys=f.db.execute("SELECT * FROM drive_access_keys ORDER BY profile").fetchall()
        raw_keys=[]
        for key in keys:
            m=f.files[key["profile"]][key["key_file_id"]]
            raw=m["raw"];raw_keys.append(raw)
            self.assertEqual(m["name"],"key.subhajitkey")
            salt=hashlib.sha256(("Pidailey Drive key v1:"+key["email"]).encode()).hexdigest()
            proof=base64.urlsafe_b64encode(hashlib.pbkdf2_hmac("sha256",raw.encode(),("Pidailey Studio key v1:"+salt).encode(),600000,32)).decode().rstrip("=")
            self.assertEqual(hashlib.sha256(proof.encode()).hexdigest(),key["verifier"])
            self.assertEqual(m["parents"],[key["folder_id"]])
        self.assertNotEqual(*raw_keys)
        self.assertEqual([x["status"] for x in f.run()],["already-registered","already-registered"])
        self.assertEqual(f.count,4)
        self.assertEqual(f.db.execute("SELECT COUNT(*) FROM drive_onboarding").fetchone()[0],0)
    def test_interrupted_create_recovers_without_replacing_key(self):
        f=Fake();f.roster=f.roster[:1];f.fail_after_create=True
        self.assertEqual(f.run()[0]["status"],"pending")
        self.assertEqual(f.count,2)
        self.assertEqual(f.run()[0]["status"],"registered")
        self.assertEqual(f.count,2)
    def test_unregistered_existing_key_is_preserved(self):
        f=Fake();f.roster=f.roster[:1]
        root=f.call("GOOGLEDRIVE_CREATE_FOLDER",{"name":"subhajit-workflow"},"drive-a")["id"]
        f.call("GOOGLEDRIVE_CREATE_FILE_FROM_TEXT",{"file_name":"key.txt","text_content":"existing","parent_id":root},"drive-a")
        self.assertEqual(f.run()[0]["status"],"pending")
        self.assertEqual(f.count,2)
    def test_shared_root_no_key(self):
        f=Fake();f.roster=f.roster[:1]
        root=f.call("GOOGLEDRIVE_CREATE_FOLDER",{"name":"subhajit-workflow"},"drive-a")["id"]
        f.files["drive-a"][root]["shared"]=True
        self.assertEqual(f.run()[0]["status"],"pending")
        self.assertEqual(f.count,1)
    def test_duplicate_identity_no_writes(self):
        f=Fake();f.roster[1]["email"]=f.roster[0]["email"]
        self.assertEqual([x["status"] for x in f.run()],["pending","pending"])
        self.assertEqual(f.count,0)
    def test_reconnect_preserves_key(self):
        f=Fake();f.roster=f.roster[:1];self.assertEqual(f.run()[0]["status"],"registered")
        f.roster[0]["id"]="drive-new";f.files["drive-new"]=f.files.pop("drive-a")
        self.assertEqual(f.run()[0]["status"],"reconnected")
        self.assertEqual(f.count,2)
        self.assertEqual(f.db.execute("SELECT profile FROM drive_access_keys").fetchone()[0],"drive-new")
    def test_rename_registered_legacy_without_reading_or_rotating(self):
        f=Fake();f.roster=f.roster[:1];f.run()
        before=dict(f.db.execute("SELECT * FROM drive_access_keys").fetchone())
        key=f.files["drive-a"][before["key_file_id"]]
        key["name"]="key.txt";raw=key["raw"];digest=key["md5Checksum"]
        self.assertEqual(f.run()[0]["key_filename"],"renamed")
        self.assertEqual(key["raw"],raw);self.assertEqual(key["md5Checksum"],digest)
        self.assertEqual(key["name"],"key.subhajitkey")
        self.assertEqual(before,dict(f.db.execute("SELECT * FROM drive_access_keys").fetchone()))
        self.assertEqual(f.renames,1);self.assertEqual(f.count,2)
        self.assertEqual(f.run()[0]["status"],"already-registered")
        self.assertEqual(f.renames,1)
    def test_rename_conflict_owner_or_ambiguous_response(self):
        for scenario in ("duplicate","shared","lost"):
            f=Fake();f.roster=f.roster[:1];f.run()
            before=dict(f.db.execute("SELECT * FROM drive_access_keys").fetchone())
            key=f.files["drive-a"][before["key_file_id"]];key["name"]="key.txt"
            if scenario=="duplicate":
                f.call("GOOGLEDRIVE_CREATE_FILE_FROM_TEXT",{"file_name":"key.subhajitkey","text_content":"not a key","parent_id":before["folder_id"]},"drive-a")
            if scenario=="shared":key["shared"]=True
            if scenario=="lost":f.lose_rename=True
            self.assertEqual(f.run()[0]["status"],"pending")
            self.assertEqual(before,dict(f.db.execute("SELECT * FROM drive_access_keys").fetchone()))
            if scenario=="lost":
                self.assertEqual(f.run()[0]["status"],"already-registered");self.assertEqual(f.renames,1)
            else:
                self.assertEqual(f.renames,0);self.assertEqual(key["name"],"key.txt")
    def test_existing_identity_change_is_blocked(self):
        f=Fake();f.roster=f.roster[:1];f.run()
        f.roster[0]["email"]="changed@example.test"
        self.assertEqual(f.run()[0]["status"],"pending")
        self.assertEqual(f.count,2)

if __name__=="__main__":
    unittest.main()
