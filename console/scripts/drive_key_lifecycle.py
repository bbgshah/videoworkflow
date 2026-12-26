"""Exact owner-confirmed Drive key lifecycle jobs, executed only via Composio.
No plaintext read; single authorized sync executor under existing sync lock.
"""
import datetime
import re
# Local tests import the existing key-creation primitives; workbench can
# load the exact onboarding source into an isolated module before this file.
from drive_onboarding import ROOT, FOLDER, KEY, KEY_MIME, KEY_EXISTING_MIMES, META, key_material

class LifecycleCheck(Exception):
    pass

def require(ok, msg):
    if not ok:
        raise LifecycleCheck(msg)

def iso():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def process_key_lifecycle(roster, invoke, cf_account, account_id, database_id):
    """Caller must discover a fresh complete active PRIVATE roster via Composio."""
    def sql(q, params=()):
        response = invoke("CLOUDFLARE_EXECUTE_D1_QUERY", {"account_id":account_id,
            "database_id":database_id,"sql":q,"params":[str(x) for x in params]},cf_account)
        require(response.get("success") is True and len(response.get("result",[]))==1
            and response["result"][0].get("success") is True,"database operation failed")
        return response["result"][0].get("results",[])
    def find(profile, parent, name=None):
        require(re.fullmatch(r"[A-Za-z0-9_-]+",parent),"invalid folder identity")
        condition=f"name = '{name}'" if name else f"mimeType != '{FOLDER}'"
        data=invoke("GOOGLEDRIVE_FIND_FILE",{"q":f"trashed = false and {condition} and '{parent}' in parents",
            "fields":"nextPageToken,incompleteSearch,files(id)","pageSize":100,"corpora":"user"},profile)
        require("files" in data and not data.get("nextPageToken") and not data.get("incompleteSearch"),"incomplete managed file search")
        return [x.get("id") for x in data["files"]]
    def private(profile,email,file_id,name,parent,mime,trashed=None):
        m=invoke("GOOGLEDRIVE_GET_FILE_METADATA",{"fileId":file_id,"fields":META},profile)
        require(m.get("id")==file_id and m.get("name")==name and m.get("mimeType") in mime
            and m.get("parents")==[parent] and m.get("ownedByMe") is True and m.get("shared") is False
            and type(m.get("trashed")) is bool and (trashed is None or m["trashed"] is trashed),"managed file identity or sharing changed")
        p=invoke("GOOGLEDRIVE_LIST_PERMISSIONS",{"fileId":file_id,"fields":"nextPageToken,permissions(type,role,emailAddress)","pageSize":100},profile)
        rows=p.get("permissions",[])
        require(not p.get("nextPageToken") and len(rows)==1 and rows[0].get("type")=="user" and rows[0].get("role")=="owner"
            and rows[0].get("emailAddress","").lower()==email,"managed file not owner-only")
        return m
    require(isinstance(roster,list) and all(isinstance(x,dict) and isinstance(x.get("id"),str) and x.get("active") is True and x.get("private") is True for x in roster),"unverified private roster")
    active={x["id"]:str(x.get("email","")).strip().lower() for x in roster}
    require(len(active)==len(roster),"duplicate roster identities")
    guard="""email=? AND job=? AND profile=? AND status=? AND EXISTS(
      SELECT 1 FROM drive_profiles p WHERE p.id=drive_key_lifecycle.profile AND lower(p.email)=drive_key_lifecycle.email AND p.active=1
      AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=drive_key_lifecycle.email)=1)
      AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday('now','-70 minutes') AND julianday('now','+5 seconds'))
      AND NOT EXISTS(SELECT 1 FROM drive_access_keys WHERE email=drive_key_lifecycle.email OR profile=drive_key_lifecycle.profile)"""
    def current(j):
        args=(j["email"],j["job"],j["profile"],j["status"])
        require(len(sql("SELECT 1 FROM drive_key_lifecycle WHERE "+guard,args))==1,"account, roster or request changed")
        return args
    jobs=sql("SELECT email,profile,folder_id,key_file_id,job,status,next_md5,next_size,next_created FROM drive_key_lifecycle WHERE status IN ('revoke_pending','generate_pending') ORDER BY updated LIMIT 20")
    results=[]
    for j in jobs:
        profile,email,fid,kid=j["profile"],j["email"],j["folder_id"],j["key_file_id"]
        try:
            require(active.get(profile)==email and list(active.values()).count(email)==1,"profile disconnected or ambiguous")
            current(j)
            root=invoke("GOOGLEDRIVE_GET_FILE_METADATA",{"fileId":"root","fields":"id"},profile).get("id","")
            require(find(profile,root,ROOT)==[fid],"managed root changed")
            private(profile,email,fid,ROOT,root,(FOLDER,),False)
            if j["status"]=="revoke_pending":
                old=private(profile,email,kid,KEY,fid,KEY_EXISTING_MIMES)
                if not old["trashed"]:
                    require(find(profile,fid,KEY)==[kid],"managed key is not unique")
                    current(j)
                    invoke("GOOGLEDRIVE_TRASH_FILE",{"file_id":kid,"fields":"id,trashed"},profile)
                private(profile,email,kid,KEY,fid,KEY_EXISTING_MIMES,True)
                require(not find(profile,fid,KEY),"unexpected active key remains")
                private(profile,email,fid,ROOT,root,(FOLDER,),False)
                sql("UPDATE drive_key_lifecycle SET status='revoked',result='Access revoked; managed key moved to Drive trash',updated=? WHERE "+guard,(iso(),*current(j)))
                expected="revoked"
            else:
                # Trash was verified before owner Generate was enabled. Only the exact
                # private root may receive a new file; never overwrite or untrash.
                found=find(profile,fid,KEY)
                require(len(found)<=1,"multiple managed keys found")
                if not found:
                    require(not j["next_md5"],"previous create not verified; waiting for its exact file")
                    require(not find(profile,fid),"unexpected regular file in managed root")
                    raw,verifier,md5,size=key_material(email)
                    try:
                        generation=iso()
                        sql("UPDATE drive_key_lifecycle SET next_md5=?,next_size=?,next_verifier=?,next_created=?,updated=? WHERE "+guard+" AND next_md5 IS NULL",
                            (md5,size,verifier,generation,generation,*current(j)))
                        journal=sql("SELECT next_md5 FROM drive_key_lifecycle WHERE "+guard,current(j))
                        require(journal==[{"next_md5":md5}],"creation journal not confirmed")
                        require(not find(profile,fid),"unexpected regular file before key creation")
                        current(j)
                        invoke("GOOGLEDRIVE_CREATE_FILE_FROM_TEXT",{"file_name":KEY,"text_content":raw,"mime_type":KEY_MIME,"parent_id":fid},profile)
                    finally:
                        del raw,verifier
                    found=find(profile,fid,KEY)
                    require(len(found)==1,"new key creation not verified")
                    j.update(next_md5=md5,next_size=size,next_created=generation)
                require(j["next_md5"] and found[0]!=kid,"existing file was not created for this request")
                require(find(profile,fid)==found,"unexpected regular file in managed root")
                m=private(profile,email,found[0],KEY,fid,KEY_EXISTING_MIMES,False)
                require(m.get("md5Checksum")==j["next_md5"] and str(m.get("size"))==str(j["next_size"]),"new key metadata does not match request")
                private(profile,email,fid,ROOT,root,(FOLDER,),False)
                sql("UPDATE drive_key_lifecycle SET status='generated',next_file_id=?,updated=?,result='New key verified and registered' WHERE "+guard+" AND next_md5=? AND next_created=?",
                    (m["id"],iso(),*current(j),j["next_md5"],j["next_created"]))
                expected="generated"
            confirmed=sql("SELECT status FROM drive_key_lifecycle WHERE email=? AND job=?",(email,j["job"]))
            require(confirmed==[{"status":expected}],"completion not confirmed")
            results.append({"profile":profile,"status":expected})
        except Exception as exc:
            reason=str(exc) if isinstance(exc,LifecycleCheck) else "provider or database operation not verified"
            try:
                sql("UPDATE drive_key_lifecycle SET result=?,updated=? WHERE email=? AND job=? AND profile=? AND status=?",(reason,iso(),email,j["job"],profile,j["status"]))
            except Exception:
                pass
            results.append({"profile":profile,"status":j["status"],"reason":reason})
    return results
