"""Derive and deliver only owner-approved, verified project notification events."""
import datetime as dt
import hashlib
import re
try:
    send_verified_event
except NameError:
    from project_mail_delivery import send_verified_event
    from project_mail import exact_email, short, VERSION

IMPORTANT={"03-script":"Script","04-critic":"Script review","08-motion":"Motion","09-render-qa":"Render and QA","11-quality-check":"Quality check","12-upload":"Upload"}
STAGES={"01-research":"Topic research","02-hooks":"Hooks","03-script":"Script","04-critic":"Script review","05-reference":"Optional visual reference","06-art":"Art","07-voice":"Voice","08-motion":"Motion","09-render-qa":"Render and QA","10-package":"Packaging","11-quality-check":"Quality check","12-upload":"Upload"}
GATES={"Topic approval required":"topic","Storyline approval required":"storyline","Choose rendering backend":"render","Final approval required":"final"}
def stamp(v):
    try:
        t=dt.datetime.fromisoformat(v.replace("Z","+00:00"))
        return t.astimezone(dt.timezone.utc) if t.tzinfo else None
    except (ValueError,AttributeError):return None
def plan_updates(events,runs,stages,approved_at):
    """Only retained active-generation events created after explicit policy approval.
    Completed significant stages, current blocked states, current owner reviews.
    """
    threshold=stamp(approved_at)
    if threshold is None:raise ValueError("approval time required")
    threshold=max(threshold,dt.datetime.now(dt.timezone.utc)-dt.timedelta(hours=48))
    current={r["run"]:r for r in runs if isinstance(r.get("run"),str) and r.get("active")==1 and isinstance(r.get("generation"),int)}
    stage_map={(s["run"],s["step"]):s.get("state") for s in stages}
    planned=[]
    for e in events:
        t=stamp(e.get("created"))
        if not t or t<threshold:continue
        r=current.get(e.get("run"))
        if not r:continue
        try:
            run=short(r["run"],120);topic=short(r["topic"])
            revision=e["revision"]
            if type(revision) is not int or revision>r["revision"]:continue
            prefix=run+(f":g{r['generation']}" if r["generation"]>1 else "")+f":{revision}:"
            if not isinstance(e.get("id"),str) or not e["id"].startswith(prefix):continue
            suffix=e["id"][len(prefix):]
            kind="run_update";status=None;stage=None
            if suffix in IMPORTANT and e.get("title","").endswith(" completed") and stage_map.get((run,suffix))=="done":
                status="Completed";stage=IMPORTANT[suffix]
            elif suffix=="handoff" and revision==r["revision"]:
                # The generated handoff title maps to known labels; never mail
                # arbitrary notes or artifact references.
                title=e.get("title","")
                detail=e.get("detail","")
                gate=next((g for label,g in GATES.items() if detail.endswith(" · "+label)),None)
                if gate and r.get("approval_"+gate)!="approved":
                    kind="owner_review";status="Owner review pending";stage={"topic":"Topic","storyline":"Storyline","render":"Render backend","final":"Final review"}[gate]
                elif title.endswith(" · blocked"):
                    blocked=[s for (rid,s),v in stage_map.items() if rid==run and v=="blocked" and s in STAGES]
                    if len(blocked)==1:status="Blocked";stage=STAGES[blocked[0]]
            if status and stage:planned.append({"kind":kind,"event_id":e["id"],"context":{"run":run,"topic":topic,"stage":stage,"status":status},"when":e["created"]})
        except (KeyError,ValueError,TypeError):continue
    # Newest actionable owner-review/blocked notices before milestones.
    return sorted(planned,key=lambda e:(e["context"]["status"]=="Completed",-(stamp(e["when"]).timestamp())))
def scheduled_notifications(*,roster,sender_email,sender_account,approved_at,owner_approved,invoke,cf_account,account_id,database_id,
                            login_owner_approved=False,login_approved_at=None,login_sender_email=None):
    """Call only from the verified owner-authorized scheduled notification job."""
    if owner_approved is not True or stamp(approved_at) is None:return []
    def db(q,p=()):
        d=invoke("CLOUDFLARE_EXECUTE_D1_QUERY",{"account_id":account_id,"database_id":database_id,"sql":q,"params":[str(v) for v in p]},cf_account)
        if not d.get("success") or len(d.get("result",[]))!=1 or not d["result"][0].get("success"):raise RuntimeError("notification database read failed")
        return d["result"][0].get("results",[])
    if not isinstance(roster,list) or not all(isinstance(x,dict) for x in roster):return []
    active=[x for x in roster if x.get("active") is True and x.get("private") is True]
    active_ids={x["id"] for x in active}
    if len(active_ids)!=len(active):return []
    registered=db("SELECT k.profile,k.email FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email")
    registered_map={x["profile"]:x["email"] for x in registered}
    safe_targets=[x for x in active if registered_map.get(x["id"])==x.get("email","").lower()]
    previously_welcomed={x["recipient"] for x in db("SELECT DISTINCT recipient FROM project_mail_events WHERE kind='welcome' AND status IN ('sent','sending','uncertain')")}
    rotations=db("SELECT id,profile,email,updated FROM drive_key_rotations WHERE status='completed' AND updated>=? ORDER BY updated DESC LIMIT 30",(approved_at,))
    runs=db("""SELECT json_extract(r.value,'$.run') run,json_extract(r.value,'$.topic') topic,json_extract(r.value,'$.revision') revision,
        json_extract(r.value,'$.approvals.topic') approval_topic,json_extract(r.value,'$.approvals.storyline') approval_storyline,
        json_extract(r.value,'$.approvals.render') approval_render,json_extract(r.value,'$.approvals.final') approval_final,
        l.generation,l.active FROM workspace w,json_each(json_extract(w.payload,'$.runs')) r
        JOIN run_lifecycle l ON l.run=json_extract(r.value,'$.run') WHERE w.id='workflow' AND l.active=1""")
    stages=db("""SELECT json_extract(r.value,'$.run') run,s.key step,json_extract(s.value,'$.state') state FROM workspace w,
        json_each(json_extract(w.payload,'$.runs')) r,json_each(json_extract(r.value,'$.steps')) s WHERE w.id='workflow'""")
    events=db("SELECT id,run,revision,title,detail,created FROM handoffs WHERE created>=? ORDER BY created DESC LIMIT 100",(approved_at,))
    updates=plan_updates(events,runs,stages,approved_at)
    existing={x["event_key"]:x["status"] for x in db("SELECT event_key,status FROM project_mail_events WHERE created>=? ORDER BY created DESC LIMIT 500",(approved_at,))}
    out=[]
    def already_handled(kind,event_id,profile):
        reference="pm-"+hashlib.sha256(f"{VERSION}\0{kind}\0{event_id}\0{profile}".encode()).hexdigest()[:24]
        return existing.get(reference) in ("sending","sent","uncertain","cancelled")
    def send(kind,event_id,target,context):
        result=send_verified_event(kind=kind,event_id=event_id,profile=target["id"],context=context,roster=active,
          sender_email=sender_email,sender_account=sender_account,owner_approved=True,allowed_kinds={"welcome","key_replaced","run_update","owner_review"},
          invoke=invoke,cf_account=cf_account,account_id=account_id,database_id=database_id)
        return {"kind":kind,"profile":target["id"],**result}
    # Login notices have their own authorization, independently of welcome
    # and production-event approval. Never backfill pre-approval events.
    login_start=stamp(login_approved_at)
    try:login_enabled=login_owner_approved is True and login_start is not None and exact_email(login_sender_email)==exact_email(sender_email)
    except ValueError:login_enabled=False
    if login_enabled:
        now=dt.datetime.now(dt.timezone.utc)
        login_start=max(login_start,now-dt.timedelta(hours=48))
        # Only definitive age/approval cancellation; an interrupted send is
        # never cancelled or retried automatically, and a temporarily absent
        # account cannot cause destructive journal changes. Bound each sweep.
        db("UPDATE project_mail_events SET status='cancelled',updated=? WHERE status='pending' AND event_key IN (SELECT event_key FROM project_mail_events WHERE kind='drive_login' AND status='pending' AND julianday(created)<julianday(?) ORDER BY created LIMIT 500)",(now.isoformat(),login_start.isoformat()))
        for target in safe_targets[:20]:
            rows=db("SELECT event_key,profile,recipient,created FROM project_mail_events WHERE kind='drive_login' AND status='pending' AND profile=? AND recipient=? AND julianday(created)>=julianday(?) AND julianday(created)<=julianday(?) ORDER BY created DESC,event_key LIMIT 3",(target["id"],target["email"].lower(),login_start.isoformat(),now.isoformat()))
            for event in rows:
                result=send_verified_event(kind="drive_login",event_id=event["event_key"],profile=target["id"],context={"authenticated_at":event["created"]},roster=roster,
                  sender_email=sender_email,sender_account=sender_account,owner_approved=True,allowed_kinds={"drive_login"},login_owner_approved=True,
                  login_approved_at=login_approved_at,login_sender_email=login_sender_email,invoke=invoke,cf_account=cf_account,account_id=account_id,database_id=database_id)
                out.append({"kind":"drive_login","profile":target["id"],**result})
    # Owners already welcomed before a reconnect do not get another welcome.
    # Security notifications have priority; avoid burst of stale production mail.
    for target in safe_targets[:20]:
        if target["email"].lower() not in previously_welcomed:
            out.append(send("welcome","drive-account-welcome",target,{}))
        for job in rotations:
            if job["profile"]==target["id"] and job["email"]==target["email"].lower() and not already_handled("key_replaced",job["id"],target["id"]):
                out.append(send("key_replaced",job["id"],target,{}))
        attempted=0
        for event in updates:
            if attempted>=3:break
            # Never repeatedly query/send old accepted or ambiguous events.
            if already_handled(event["kind"],event["event_id"],target["id"]):continue
            attempted+=1
            result=send(event["kind"],event["event_id"],target,event["context"])
            if result["status"] not in ("previous_sent","previous_uncertain"):out.append(result)
    return out
