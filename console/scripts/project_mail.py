"""Branded, account-scoped Pidailey email notifications.

Pure rendering and provider request assembly. Actual sends require a fresh
verified roster, explicit owner approval for the event/template and recipient,
and an idempotent delivery journal. Never read raw Drive access keys.
"""
import datetime as dt
import html
import re
from urllib.parse import urlparse

STUDIO="https://console.pidailey.workers.dev/"
LOGO="https://console.pidailey.workers.dev/logo.png"
VERSION=1
KINDS={"welcome","key_replaced","run_update","owner_review","digest","drive_login"}

def escape(value):
    return html.escape(str(value),quote=True)

def exact_email(value):
    if not isinstance(value,str):raise ValueError("email must be verified")
    e=value.strip().lower()
    if len(e)>254 or not re.fullmatch(r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+",e):
        raise ValueError("invalid recipient email")
    return e

def short(value,maximum=180):
    if not isinstance(value,str) or len(value)>maximum or not value.strip() or any(c in value for c in "\r\n\x00"):
        raise ValueError("invalid notification text")
    return value.strip()

def rows(items):
    return "".join(f'<tr><td style="padding:10px 12px;color:#58616d;font-size:13px;border-bottom:1px solid #e8ebee">{escape(k)}</td><td style="padding:10px 12px;color:#161616;font-weight:600;font-size:13px;border-bottom:1px solid #e8ebee">{escape(v)}</td></tr>' for k,v in items)

def paragraph(text):
    return f'<p style="margin:0 0 14px;color:#333943;font-size:15px;line-height:1.65">{escape(text)}</p>'

def layout(category,title,intro,details,closing,reference,*,console=False):
    # A concise responsive, table-based HTML email. Logo is the public brand
    # file; no tracking pixel, scripts, forms, embedded credentials or private URLs.
    brand="Subhajit’s Console" if console else "Pidailey Studio"
    logo="https://console.pidailey.workers.dev/icon.png" if console else LOGO
    footer="Account-specific security notification" if console else "Account-specific project notification"
    safety="Subhajit’s Console" if console else "Pidailey"
    return f'''<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><meta charset="utf-8"><title>{escape(title)}</title></head>
<body style="margin:0;padding:0;background:#f1f3f5;color:#161616;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f3f5;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:580px;background:#ffffff;border:1px solid #e2e5e8;border-radius:16px;overflow:hidden">
<tr><td style="background:#161616;padding:24px 28px;color:#fff"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding-right:12px"><img src="{logo}" alt="" width="28" height="31" style="display:block;border:0"></td><td style="font-size:20px;font-weight:bold;letter-spacing:-.4px">{escape(brand)}<span style="color:#ffdf42"> •</span></td></tr></table></td></tr>
<tr><td style="height:4px;background:#ffdf42;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 12px"><div style="font-size:12px;color:#545d66;text-transform:uppercase;letter-spacing:1.2px;font-weight:bold;margin:0 0 10px">{escape(category)}</div><h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;color:#161616">{escape(title)}</h1>{paragraph(intro)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f9fa;border:1px solid #e8ebee;border-radius:8px;margin:18px 0 20px">{rows(details)}</table>
{paragraph(closing)}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td bgcolor="#ffdf42" style="border-radius:9px"><a href="{STUDIO}" style="display:inline-block;padding:14px 22px;font-size:14px;font-weight:bold;color:#161616;text-decoration:none">Open {escape(brand)} &nbsp;&#8594;</a></td></tr></table>
<p style="margin:16px 0 0;color:#58616d;font-size:12px;line-height:1.6">For security, {escape(safety)} will never ask you to reply with your access key or password.</p></td></tr>
<tr><td style="border-top:1px solid #e8ebee;padding:18px 28px;color:#66707a;font-size:12px;line-height:1.6">{escape(brand)} &middot; {escape(footer)}<br>Reference: {escape(reference)}</td></tr>
</table></td></tr></table></body></html>'''

def render(kind,recipient,context,reference):
    address=exact_email(recipient)
    if kind not in KINDS or not isinstance(context,dict):raise ValueError("unknown template")
    if not re.fullmatch(r"[A-Za-z0-9_-]{10,80}",reference):raise ValueError("invalid reference")
    # Context is explicitly whitelisted. Never accept free-form HTML or keys.
    if kind=="welcome":
        if context:raise ValueError("unexpected welcome context")
        subject="Welcome to Pidailey Studio"
        category,title="Account access","Your workspace is ready"
        intro="Your Google Drive account has been connected to Pidailey Studio. Its private workflow folder and individual access key are ready."
        details=[("Connected account",address),("Workspace","subhajit-workflow"),("Private access file","auth.subhajitkey")]
        closing="Download your private key file from your Google Drive, select Authenticate with Drive, enter your email, and choose the file. Never share it."
    elif kind=="drive_login":
        if set(context)!={"authenticated_at"}:raise ValueError("unexpected sign-in context")
        at=short(context["authenticated_at"],40)
        try:
            when=dt.datetime.fromisoformat(at.replace("Z","+00:00"))
            if when.tzinfo is None:raise ValueError
        except ValueError:raise ValueError("sign-in timestamp requires timezone") from None
        when=when.astimezone(dt.timezone.utc).strftime("%d %B %Y, %H:%M:%S UTC")
        subject="Subhajit’s Console | Successful Drive sign-in"
        category,title="Account security","Successful Drive authentication"
        intro="A Google Drive key sign-in to Subhajit’s Console was successful."
        details=[("Google Drive account",address),("Sign-in time",when),("Status","Authenticated")]
        closing="If this was you, no action is required. If you did not sign in, contact the console owner to review or replace your private access key. Do not share your key or reply with your password."
    elif kind=="key_replaced":
        if context:raise ValueError("unexpected key replacement context")
        subject="Pidailey Studio | Access key replaced"
        category,title="Account security","Your access key has been replaced"
        intro="The replacement for your account has been verified. The previous key and its signed-in sessions are no longer valid."
        details=[("Connected account",address),("Private access file","subhajit-workflow/auth.subhajitkey"),("Status","Replacement verified")]
        closing="Download the replacement file from your own Drive and choose it when authenticating again. Do not share it."
    elif kind in ("run_update","owner_review"):
        if set(context)!={"run","topic","stage","status"}:raise ValueError("unexpected run context")
        run=short(context["run"],120);topic=short(context["topic"]);stage=short(context["stage"],80);status=short(context["status"],80)
        if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,119}",run):raise ValueError("invalid run")
        allowed={"Ready","Completed","Blocked","Owner review pending"}
        if status not in allowed or (kind=="owner_review" and status!="Owner review pending"):raise ValueError("invalid update status")
        subject="Pidailey Studio | Owner review pending" if kind=="owner_review" else "Pidailey Studio | Production update"
        category,title="Workflow update","Owner review is pending" if kind=="owner_review" else "Production status updated"
        intro="The shared workflow has a new verified production status. Your Drive account remains isolated from other profiles."
        details=[("Run",run),("Topic",topic),("Stage",stage),("Status",status)]
        closing="Open Studio to view the workflow. Approval and publishing actions remain with the authorized owner or assigned agent."
    else:
        if set(context)!={"active","ready","blocked","checked_at"}:raise ValueError("unexpected digest context")
        counts=[]
        for k in ("active","ready","blocked"):
            v=context[k]
            if type(v) is not int or not 0<=v<=10000:raise ValueError("invalid count")
            counts.append(v)
        checked=short(context["checked_at"],40)
        try:
            parsed=dt.datetime.fromisoformat(checked.replace("Z","+00:00"))
            if parsed.tzinfo is None:raise ValueError
        except ValueError:raise ValueError("timestamp requires timezone") from None
        subject="Pidailey Studio | Workflow digest";category,title="Workflow digest","Your production overview"
        intro="Here is the latest verified shared workflow overview."
        details=[("Active runs",counts[0]),("Ready stages",counts[1]),("Blocked stages",counts[2]),("Checked at",checked)]
        closing="Open Studio for the current workflow. This overview contains no private files, credentials or other accounts' data."
    body=layout(category,title,intro,details,closing,reference,console=(kind=="drive_login"))
    plain="\n".join([title,intro,*[f"{k}: {v}" for k,v in details],closing,STUDIO,("Subhajit’s Console" if kind=="drive_login" else "Pidailey Studio")+" will never ask for your key or password.",f"Reference: {reference}"])
    return {"subject":subject,"html":body,"plain":plain,"recipient":address,"templateVersion":VERSION}

def provider_args(kind,recipient,context,reference,verified_sender):
    """Assemble exact Gmail HTML arguments. Does not send or verify authority."""
    sender=exact_email(verified_sender)
    msg=render(kind,recipient,context,reference)
    return {"user_id":"me","from_email":sender,"recipient_email":msg["recipient"],
            "subject":msg["subject"],"body":msg["html"],"is_html":True,"include_signature":False}
