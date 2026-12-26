"""Run in Composio workbench with its verified roster and explicit accounts.
Only outputs non-secret onboarding status; no provider credentials in code.
"""
import base64
import collections
import contextlib
import datetime
import hashlib
import io
import re
import secrets

ROOT = "subhajit-workflow"
FOLDER = "application/vnd.google-apps.folder"
KEY = "key.subhajitkey"
LEGACY_KEY = "key.txt"
KEY_NAMES = (KEY, LEGACY_KEY)
META = "id,name,mimeType,parents,ownedByMe,shared,trashed,md5Checksum,size"

class OnboardingBlocked(Exception):
    pass

def require(condition, reason):
    if not condition:
        raise OnboardingBlocked(reason)

def key_material(email):
    key = secrets.token_urlsafe(32)
    salt = hashlib.sha256(("Pidailey Drive key v1:" + email).encode()).hexdigest()
    proof = base64.urlsafe_b64encode(hashlib.pbkdf2_hmac(
        "sha256", key.encode(), ("Pidailey Studio key v1:" + salt).encode(),
        600000, 32)).decode().rstrip("=")
    return key, hashlib.sha256(proof.encode()).hexdigest(), hashlib.md5(key.encode()).hexdigest(), len(key.encode())

def onboard(roster, invoke, cf_account, account_id, database_id):
    """invoke(slug, args, account) -> provider data or sanitized error."""
    def sql(statement, params=()):
        result = invoke("CLOUDFLARE_EXECUTE_D1_QUERY", {
            "account_id": account_id, "database_id": database_id,
            "sql": statement, "params": [str(x) for x in params]}, cf_account)
        require(result.get("success") is True and len(result.get("result", [])) == 1
                and result["result"][0].get("success") is True, "database operation failed")
        return result["result"][0].get("results", [])
    def batch(statements):
        result = invoke("CLOUDFLARE_EXECUTE_D1_QUERY", {
            "account_id": account_id, "database_id": database_id,
            "batch": [{"sql": q, "params": [str(x) for x in a]} for q,a in statements]}, cf_account)
        require(result.get("success") is True and len(result.get("result",[]))==len(statements)
                and all(x.get("success") is True for x in result["result"]), "database batch failed")
    def meta(account, file_id):
        m = invoke("GOOGLEDRIVE_GET_FILE_METADATA", {"fileId": file_id, "fields": META}, account)
        require(m.get("id") == file_id or file_id=="root" and m.get("id"), "file metadata mismatch")
        return m
    def find(account, name, parent):
        require(re.fullmatch(r"[A-Za-z0-9_-]+", parent), "invalid parent")
        names = (name,) if isinstance(name, str) else name
        clause = "(" + " or ".join(f"name = '{n}'" for n in names) + ")"
        d = invoke("GOOGLEDRIVE_FIND_FILE", {"q": f"trashed = false and {clause} and '{parent}' in parents",
                     "fields": "nextPageToken,incompleteSearch,files(id,name,mimeType,parents,ownedByMe,shared,trashed,md5Checksum,size)",
                     "pageSize": 100, "corpora":"user"}, account)
        require("files" in d and not d.get("nextPageToken") and not d.get("incompleteSearch"), "incomplete folder search")
        require(len(d["files"]) <= 1, "duplicate managed folder or key")
        return d["files"][0] if d["files"] else None
    def private(account, email, file_id, name, parent, mime):
        m = meta(account,file_id)
        require(m.get("name")==name and m.get("mimeType")==mime and m.get("parents")==[parent]
                and m.get("ownedByMe") is True and m.get("trashed") is False and m.get("shared") is False,
                "unexpected owner, parent or sharing")
        p = invoke("GOOGLEDRIVE_LIST_PERMISSIONS", {"fileId":file_id,
                  "fields":"nextPageToken,permissions(id,type,role,emailAddress)","pageSize":100}, account)
        rows=p.get("permissions",[])
        require(not p.get("nextPageToken") and len(rows)==1 and rows[0].get("role")=="owner"
                and rows[0].get("type")=="user" and rows[0].get("emailAddress","").lower()==email,
                "folder or key is not owner-only")
        return m
    def normalize_key(account,email,fid,existing):
        require(existing and existing.get("name") in KEY_NAMES,"registered key name not recognized")
        kid=existing["id"]
        before=private(account,email,kid,existing["name"],fid,"text/plain")
        require(isinstance(before.get("md5Checksum"),str) and re.fullmatch(r"[0-9a-f]{32}",before["md5Checksum"]) and str(before.get("size"))=="43","key integrity metadata absent")
        if before["name"]==LEGACY_KEY:
            # Metadata only: keep exact ID, permissions, bytes, and verifier.
            invoke("GOOGLEDRIVE_UPDATE_FILE_PUT",{"fileId":kid,"name":KEY},account)
            after=private(account,email,kid,KEY,fid,"text/plain")
            require(after.get("md5Checksum")==before["md5Checksum"] and str(after.get("size"))==str(before.get("size")),"rename integrity not verified")
            unique=find(account,KEY_NAMES,fid)
            require(unique and unique["id"]==kid and unique["name"]==KEY,"renamed key is not unique")
            return after
        return before
    # The caller supplies the current successful authoritative active roster ONLY.
    require(isinstance(roster,list) and all(isinstance(x,dict) and isinstance(x.get("id"),str) for x in roster),
            "unverified roster")
    ids = [x["id"] for x in roster]
    require(len(set(ids))==len(ids),"duplicate connection IDs")
    emails = collections.Counter(str(x.get("email","")).strip().lower() for x in roster)
    known = sql("SELECT profile,email,folder_id,key_file_id FROM drive_access_keys")
    statuses = []
    for item in roster:
        pid,email=item["id"],str(item.get("email","")).strip().lower()
        try:
            require(re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+",email) and len(email)<=254 and emails[email]==1,
                    "missing or duplicate verified email")
            same=[k for k in known if k["profile"]==pid]
            if same:
                require(same[0]["email"]==email,"connection identity changed")
                previous=same[0]
                current=meta(pid,previous["key_file_id"])
                require(current.get("name") in KEY_NAMES,"registered key name not recognized")
                if current["name"]==LEGACY_KEY:
                    root_id=meta(pid,"root")["id"]
                    root=find(pid,ROOT,root_id)
                    require(root and root["id"]==previous["folder_id"],"registered root missing")
                    fid=root["id"]
                    private(pid,email,fid,ROOT,root_id,FOLDER)
                    existing=find(pid,KEY_NAMES,fid)
                    require(existing and existing["id"]==previous["key_file_id"],"registered key differs or missing")
                    normalize_key(pid,email,fid,existing)
                    statuses.append({"profile":pid,"status":"already-registered","key_filename":"renamed"})
                else:
                    statuses.append({"profile":pid,"status":"already-registered"})
                continue
            old=[k for k in known if k["email"]==email]
            require(len(old)<=1 and all(k["profile"] not in ids for k in old), "ambiguous existing account")
            root_id=meta(pid,"root")["id"]
            root=find(pid,ROOT,root_id)
            if root is None:
                require(not old,"registered root missing")
                invoke("GOOGLEDRIVE_CREATE_FOLDER",{"name":ROOT},pid)
                root=find(pid,ROOT,root_id)
                require(root is not None,"root creation not verified")
            fid=root["id"]
            private(pid,email,fid,ROOT,root_id,FOLDER)
            existing=find(pid,KEY_NAMES,fid)
            if old:
                previous=old[0]
                require(fid==previous["folder_id"] and existing and existing["id"]==previous["key_file_id"],
                        "reconnected account root or key differs")
                normalize_key(pid,email,fid,existing)
                before=previous["profile"]
                # Move only this account's verified registration and scoped folder IDs;
                # old sessions cease matching. Never transfer data between email identities.
                batch([
                    ("UPDATE drive_access_keys SET profile=? WHERE profile=? AND email=? AND folder_id=? AND key_file_id=? AND NOT EXISTS (SELECT 1 FROM drive_access_keys WHERE profile=?)",
                     (pid,before,email,fid,existing["id"],pid)),
                    ("UPDATE managed_drive_run_folders SET profile=? WHERE profile=? AND root_id=? AND EXISTS (SELECT 1 FROM drive_access_keys WHERE profile=? AND email=? AND folder_id=?)",
                     (pid,before,fid,pid,email,fid))])
                rows=sql("SELECT profile,email,folder_id,key_file_id FROM drive_access_keys WHERE profile=? AND email=?",(pid,email))
                require(len(rows)==1 and rows[0]["key_file_id"]==existing["id"],"reconnect not registered")
                statuses.append({"profile":pid,"status":"reconnected"})
                continue
            stage=sql("SELECT profile,email,folder_id,content_md5,content_size,created FROM drive_onboarding WHERE profile=?",(pid,))
            timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
            if stage:
                require(stage[0]["email"]==email and stage[0]["folder_id"]==fid,"pending setup identity changed")
            if not existing:
                # Generate inside workbench only; store one-way verifier and MD5 before
                # creation so a lost response is recoverable without reading the key.
                raw,verifier,md5,size=key_material(email)
                try:
                    sql("INSERT INTO drive_onboarding(profile,email,folder_id,verifier,content_md5,content_size,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(profile) DO UPDATE SET verifier=excluded.verifier,content_md5=excluded.content_md5,content_size=excluded.content_size,created=excluded.created WHERE drive_onboarding.email=excluded.email AND drive_onboarding.folder_id=excluded.folder_id",
                        (pid,email,fid,verifier,md5,size,timestamp))
                    journal=sql("SELECT content_md5,content_size FROM drive_onboarding WHERE profile=? AND email=? AND folder_id=?",(pid,email,fid))
                    require(len(journal)==1 and journal[0]["content_md5"]==md5,"journal write not verified")
                    require(find(pid,KEY_NAMES,fid) is None,"key appeared during setup")
                    invoke("GOOGLEDRIVE_CREATE_FILE_FROM_TEXT",{"file_name":KEY,"text_content":raw,"mime_type":"text/plain","parent_id":fid},pid)
                finally:
                    del raw,verifier
                existing=find(pid,KEY_NAMES,fid)
                require(existing is not None,"key creation not verified")
                stage=sql("SELECT profile,email,folder_id,content_md5,content_size,created FROM drive_onboarding WHERE profile=?",(pid,))
            require(len(stage)==1 and stage[0]["email"]==email and stage[0]["folder_id"]==fid,"unregistered pre-existing key; do not overwrite")
            m=private(pid,email,existing["id"],existing["name"],fid,"text/plain")
            require(m.get("md5Checksum")==stage[0]["content_md5"] and str(m.get("size"))==str(stage[0]["content_size"]),
                    "key bytes differ from setup journal")
            m=normalize_key(pid,email,fid,existing)
            sql("INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) SELECT profile,email,verifier,folder_id,?,created FROM drive_onboarding WHERE profile=? AND email=? AND folder_id=? AND content_md5=? AND NOT EXISTS (SELECT 1 FROM drive_access_keys WHERE profile=? OR email=?)",
                (m["id"],pid,email,fid,m["md5Checksum"],pid,email))
            rows=sql("SELECT profile,email,folder_id,key_file_id FROM drive_access_keys WHERE profile=? AND email=?",(pid,email))
            require(len(rows)==1 and rows[0]["folder_id"]==fid and rows[0]["key_file_id"]==m["id"],"registration not verified")
            sql("DELETE FROM drive_onboarding WHERE profile=? AND email=? AND EXISTS (SELECT 1 FROM drive_access_keys WHERE profile=? AND email=? AND key_file_id=?)",(pid,email,pid,email,m["id"]))
            statuses.append({"profile":pid,"status":"registered"})
        except OnboardingBlocked as e:
            statuses.append({"profile":pid,"status":"pending","reason":str(e)})
        except Exception:
            # Raw provider responses or error strings can contain secrets.
            statuses.append({"profile":pid,"status":"pending","reason":"provider or database operation failed; retry safely"})
    return statuses

def composio_invoke(slug, arguments, account):
    # Suppress any verbose helper output, especially the file-create arguments.
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        result,error=run_composio_tool(slug,arguments,account=account)
    require(not error and isinstance(result,dict) and result.get("successful",True) is not False,
            "provider request failed")
    data=result.get("data")
    require(isinstance(data,dict),"unexpected provider response")
    return data
