"""Composio workbench executor for exact owner-confirmed Drive key rotation jobs.
Raw replacement keys exist only in memory until written to the owner's key.subhajitkey (or legacy key.txt).
Run alongside normal onboarding, using freshly verified private active roster.
"""
import base64
import contextlib
import datetime
import hashlib
import io
import re
import secrets

class RotationCheck(Exception):
    pass

def _require(ok, reason):
    if not ok:
        raise RotationCheck(reason)

def _key(email):
    raw=secrets.token_urlsafe(32)
    salt=hashlib.sha256(("Pidailey Drive key v1:"+email).encode()).hexdigest()
    proof=base64.urlsafe_b64encode(hashlib.pbkdf2_hmac("sha256",raw.encode(),
        ("Pidailey Studio key v1:"+salt).encode(),600000,32)).decode().rstrip("=")
    return raw,hashlib.sha256(proof.encode()).hexdigest(),hashlib.md5(raw.encode()).hexdigest(),len(raw)
def _iso():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def rotate_pending(roster,invoke,cf_account,account_id,database_id):
    def db(q,params=()):
        response=invoke("CLOUDFLARE_EXECUTE_D1_QUERY",{"account_id":account_id,"database_id":database_id,
                            "sql":q,"params":[str(x) for x in params]},cf_account)
        _require(response.get("success") is True and len(response.get("result",[]))==1 and response["result"][0].get("success") is True,"database operation failed")
        return response["result"][0].get("results",[])
    def batch(queries):
        response=invoke("CLOUDFLARE_EXECUTE_D1_QUERY",{"account_id":account_id,"database_id":database_id,
          "batch":[{"sql":q,"params":[str(x) for x in params]} for q,params in queries]},cf_account)
        _require(response.get("success") is True and len(response.get("result",[]))==len(queries)
                 and all(x.get("success") is True for x in response["result"]),"database batch failed")
    def private(profile,email,id,name,mime,parent):
        m=invoke("GOOGLEDRIVE_GET_FILE_METADATA",{"fileId":id,"fields":"id,name,mimeType,parents,ownedByMe,shared,trashed,md5Checksum,size"},profile)
        _require(m.get("id")==id and m.get("name")==name and m.get("mimeType")==mime and m.get("parents")==[parent]
                and m.get("ownedByMe") is True and m.get("shared") is False and m.get("trashed") is False,"folder or key identity changed")
        p=invoke("GOOGLEDRIVE_LIST_PERMISSIONS",{"fileId":id,"fields":"nextPageToken,permissions(type,role,emailAddress)","pageSize":100},profile)
        rows=p.get("permissions",[])
        _require(not p.get("nextPageToken") and len(rows)==1 and rows[0].get("type")=="user"
                 and rows[0].get("role")=="owner" and rows[0].get("emailAddress","").lower()==email,"folder or key is shared")
        return m
    def unique(profile,parent,name,id):
        _require(re.fullmatch(r"[A-Za-z0-9_-]+",parent),"invalid folder id")
        names=("key.txt","key.subhajitkey") if name in ("key.txt","key.subhajitkey") else (name,)
        clause="("+" or ".join(f"name = '{n}'" for n in names)+")"
        r=invoke("GOOGLEDRIVE_FIND_FILE",{"q":f"trashed = false and {clause} and '{parent}' in parents",
            "fields":"nextPageToken,incompleteSearch,files(id)","pageSize":100,"corpora":"user"},profile)
        _require(not r.get("nextPageToken") and not r.get("incompleteSearch") and [x.get("id") for x in r.get("files",[])]==[id],"managed folder/key is not unique")
    _require(isinstance(roster,list) and all(isinstance(x,dict) and isinstance(x.get("id"),str) for x in roster),"invalid roster")
    ids=[x["id"] for x in roster]
    _require(len(set(ids))==len(ids),"duplicate roster IDs")
    active={x["id"]:str(x.get("email","")).strip().lower() for x in roster}
    jobs=db("SELECT id,profile,email,folder_id,key_file_id,key_created,status,old_md5,next_md5,next_size,next_created FROM drive_key_rotations WHERE status IN ('pending','processing') ORDER BY created LIMIT 20")
    results=[]
    for j in jobs:
        profile,email,jid=j["profile"],j["email"],j["id"]
        try:
            _require(active.get(profile)==email and list(active.values()).count(email)==1,"profile disconnected or ambiguous")
            key=db("SELECT profile,email,folder_id,key_file_id,created FROM drive_access_keys WHERE profile=? AND email=?",(profile,email))
            _require(len(key)==1 and key[0]["folder_id"]==j["folder_id"] and key[0]["key_file_id"]==j["key_file_id"] and key[0]["created"] in (j["key_created"],j["next_created"]),"key registration changed")
            fid,kid=j["folder_id"],j["key_file_id"]
            root=invoke("GOOGLEDRIVE_GET_FILE_METADATA",{"fileId":"root","fields":"id"},profile)["id"]
            unique(profile,root,"subhajit-workflow",fid);private(profile,email,fid,"subhajit-workflow","application/vnd.google-apps.folder",root)
            key_name=invoke("GOOGLEDRIVE_GET_FILE_METADATA",{"fileId":kid,"fields":"id,name"},profile).get("name")
            _require(key_name in ("key.subhajitkey","key.txt"),"unrecognized key filename")
            unique(profile,fid,key_name,kid);m=private(profile,email,kid,key_name,"text/plain",fid)
            current=m.get("md5Checksum")
            _require(isinstance(current,str) and re.fullmatch(r"[0-9a-f]{32}",current),"file integrity metadata absent")
            if j["next_md5"] and current==j["next_md5"] and str(m.get("size"))==str(j["next_size"]):
                pass  # upload was already successful; resume registration without reading key
            else:
                _require(key[0]["created"]==j["key_created"],"key already changed")
                _require(not j["old_md5"] or current==j["old_md5"],"key modified outside rotation")
                raw,verifier,md5,size=_key(email)
                try:
                    generation=_iso()
                    db("UPDATE drive_key_rotations SET status='processing',old_md5=?,next_md5=?,next_size=?,next_verifier=?,next_created=?,updated=? WHERE id=? AND status IN ('pending','processing') AND key_created=?",
                       (current,md5,size,verifier,generation,generation,jid,j["key_created"]))
                    journal=db("SELECT next_md5,next_created FROM drive_key_rotations WHERE id=? AND status='processing'",(jid,))
                    _require(len(journal)==1 and journal[0]["next_md5"]==md5,"journal write not confirmed")
                    _require(private(profile,email,kid,key_name,"text/plain",fid).get("md5Checksum")==current,"file changed before rotation")
                    invoke("GOOGLEDRIVE_EDIT_FILE",{"file_id":kid,"content":raw,"mime_type":"text/plain"},profile)
                finally:
                    del raw,verifier
                m=private(profile,email,kid,key_name,"text/plain",fid)
                _require(m.get("md5Checksum")==md5 and str(m.get("size"))==str(size),"replacement not verified")
                j.update({"next_md5":md5,"next_size":size,"next_created":generation})
            at=_iso()
            # D1 batched transaction: replace verifier, invalidate old sessions, mark
            # job completed only when the expected new generation is present.
            batch([
              ("UPDATE drive_access_keys SET verifier=(SELECT next_verifier FROM drive_key_rotations WHERE id=?),created=? WHERE profile=? AND email=? AND folder_id=? AND key_file_id=? AND created=? AND EXISTS (SELECT 1 FROM drive_key_rotations WHERE id=? AND status='processing' AND next_md5=? AND next_verifier IS NOT NULL)",
               (jid,j["next_created"],profile,email,fid,kid,j["key_created"],jid,j["next_md5"])),
              ("DELETE FROM drive_access_sessions WHERE profile=? AND EXISTS (SELECT 1 FROM drive_access_keys WHERE profile=? AND created=?)",(profile,profile,j["next_created"])),
              ("UPDATE drive_key_rotations SET status='completed',result='Replacement verified; previous sessions revoked',updated=?,next_verifier=NULL,next_md5=NULL,next_size=NULL,old_md5=NULL WHERE id=? AND status='processing' AND EXISTS (SELECT 1 FROM drive_access_keys WHERE profile=? AND created=?)",
               (at,jid,profile,j["next_created"]))])
            confirmed=db("SELECT status FROM drive_key_rotations WHERE id=?",(jid,))
            _require(confirmed==[{"status":"completed"}],"rotation registration not confirmed")
            results.append({"profile":profile,"status":"completed"})
        except Exception as exc:
            # Failure may be an ambiguous remote write. Keep the recovery journal.
            # Only emit our own bounded fixed validation messages, never provider errors.
            reason=str(exc) if isinstance(exc,RotationCheck) else "provider or database operation not verified"
            try:
                db("UPDATE drive_key_rotations SET result=?,updated=? WHERE id=? AND status IN ('pending','processing')",(reason,_iso(),jid))
            except Exception:
                pass
            results.append({"profile":profile,"status":"pending","reason":reason})
    return results
