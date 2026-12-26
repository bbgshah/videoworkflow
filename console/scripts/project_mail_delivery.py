"""Owner-approved transactional notification delivery for Composio workbench.

Load project_mail.py into the same namespace before this file, or import it
locally. Pass the exact fresh verified private roster and Gmail account
selector. No sending if policy/identity/event evidence is absent.
"""
import hashlib
import re
import datetime as datetime_module
try:
    provider_args
except NameError:
    from project_mail import provider_args, exact_email, VERSION, KINDS

def _mail_time():
    return datetime_module.datetime.now(datetime_module.timezone.utc).isoformat()

def send_verified_event(*,kind,event_id,profile,context,roster,sender_email,sender_account,
                        owner_approved,allowed_kinds,invoke,cf_account,account_id,database_id,
                        login_owner_approved=False,login_approved_at=None,login_sender_email=None):
    if owner_approved is not True or kind not in allowed_kinds or kind not in KINDS:
        return {"status":"not_authorized"}
    login=kind=="drive_login"
    if login:
        try:
            if login_owner_approved is not True or exact_email(login_sender_email)!=exact_email(sender_email):
                return {"status":"not_authorized"}
            threshold=datetime_module.datetime.fromisoformat(login_approved_at.replace("Z","+00:00"))
            if threshold.tzinfo is None:return {"status":"not_authorized"}
            now=datetime_module.datetime.now(datetime_module.timezone.utc)
            threshold=max(threshold,now-datetime_module.timedelta(hours=48))
        except (ValueError,TypeError,AttributeError):return {"status":"not_authorized"}
    if not isinstance(event_id,str) or not event_id or len(event_id)>200 or not isinstance(profile,str):
        return {"status":"invalid_event"}
    if not isinstance(roster,list) or not all(isinstance(x,dict) for x in roster):
        return {"status":"invalid_roster"}
    matches=[x for x in roster if x.get("id")==profile and x.get("private") is True and x.get("active") is True]
    if len(matches)!=1:
        return {"status":"recipient_not_active"}
    try:
        recipient=exact_email(matches[0].get("email"))
        sender=exact_email(sender_email)
        if len([x for x in roster if isinstance(x.get("email"),str) and x["email"].strip().lower()==recipient and x.get("active") is True])!=1:
            return {"status":"ambiguous_recipient"}
        if login:
            if not re.fullmatch(r"pm-[a-f0-9]{24}",event_id):return {"status":"invalid_event"}
            reference=event_id
        else:reference="pm-"+hashlib.sha256(f"{VERSION}\0{kind}\0{event_id}\0{profile}".encode()).hexdigest()[:24]
        args=provider_args(kind,recipient,context,reference,sender)
    except ValueError:
        return {"status":"invalid_event"}
    def db(q,p=()):
        r=invoke("CLOUDFLARE_EXECUTE_D1_QUERY",{"account_id":account_id,"database_id":database_id,"sql":q,"params":[str(x) for x in p]},cf_account)
        if not r.get("success") or len(r.get("result",[]))!=1 or not r["result"][0].get("success"):
            raise RuntimeError("database operation failed")
        return r["result"][0]
    try:
        # Registration and verified identity must match; no raw verifier read.
        key=db("SELECT profile,email FROM drive_access_keys WHERE profile=? AND email=?",(profile,recipient))["results"]
        if len(key)!=1:return {"status":"recipient_not_registered"}
        existing=db("SELECT status,recipient,profile,kind,template_version,created FROM project_mail_events WHERE event_key=?",(reference,))["results"]
        if login:
            # The successful unlock itself must already have persisted this
            # pending event. Do not manufacture a journal row during delivery.
            if len(existing)!=1:return {"status":"invalid_event","reference":reference}
            e=existing[0]
            if e["recipient"]!=recipient or e["profile"]!=profile or e["kind"]!="drive_login" or e["template_version"]!=VERSION or context!={"authenticated_at":e["created"]}:
                return {"status":"invalid_event","reference":reference}
            at=datetime_module.datetime.fromisoformat(e["created"].replace("Z","+00:00"))
            if at.tzinfo is None or not threshold<=at<=now:return {"status":"expired_or_unapproved","reference":reference}
            if e["status"]!="pending":return {"status":"previous_"+e["status"],"reference":reference}
            verified=db("SELECT k.profile FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND k.email=? AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?))",(profile,recipient,(now-datetime_module.timedelta(minutes=70)).isoformat(),now.isoformat()))["results"]
            if len(verified)!=1:return {"status":"recipient_not_registered","reference":reference}
        elif existing and (existing[0]["recipient"]!=recipient or existing[0]["status"]!="pending"):
            return {"status":"previous_"+existing[0]["status"],"reference":reference}
        actual=invoke("GMAIL_GET_PROFILE",{"user_id":"me"},sender_account)
        actual=actual.get("data",actual)
        if exact_email(actual.get("emailAddress"))!=sender:
            return {"status":"sender_mismatch"}
        at=_mail_time()
        if login:
            # Recheck current exact active identity and freshness at claim.
            current=datetime_module.datetime.now(datetime_module.timezone.utc)
            claim=db("UPDATE project_mail_events SET status='sending',updated=? WHERE event_key=? AND recipient=? AND profile=? AND kind='drive_login' AND template_version=? AND status='pending' AND EXISTS(SELECT 1 FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND k.email=?) AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?))",(_mail_time(),reference,recipient,profile,VERSION,profile,recipient,(current-datetime_module.timedelta(minutes=70)).isoformat(),current.isoformat()))
        else:
            db("INSERT OR IGNORE INTO project_mail_events(event_key,profile,recipient,kind,template_version,status,created,updated) VALUES(?,?,?,?,?,'pending',?,?)",(reference,profile,recipient,kind,VERSION,at,at))
            claim=db("UPDATE project_mail_events SET status='sending',updated=? WHERE event_key=? AND recipient=? AND status='pending'",(_mail_time(),reference,recipient))
        if claim.get("meta",{}).get("changes")!=1:
            return {"status":"already_claimed","reference":reference}
    except Exception:
        # No send attempted before this point. Do not expose raw provider data.
        return {"status":"setup_unverified","reference":reference}
    try:
        result=invoke("GMAIL_SEND_EMAIL",args,sender_account)
        found=result.get("data",result)
        message_id=found.get("id") or found.get("messageId") or found.get("message_id")
        if not isinstance(message_id,str) or not message_id:raise RuntimeError("acceptance not verified")
        db("UPDATE project_mail_events SET status='sent',updated=?,message_id=? WHERE event_key=? AND status='sending'",(_mail_time(),message_id,reference))
        return {"status":"sent","reference":reference}
    except Exception:
        # HTTP timeout or lost read-back can hide a successful send. Never retry
        # automatically. Owner can inspect the sent mailbox for exact reference.
        try:db("UPDATE project_mail_events SET status='uncertain',updated=? WHERE event_key=? AND status='sending'",(_mail_time(),reference))
        except Exception:pass
        return {"status":"uncertain","reference":reference}
