import {driveRosterBounds,technicalGuard,technicalBindings,technicalAllowed} from './monitor.js';
import {delegatedRequestGuard,delegatedPushGuard,cancelInvalidDelegatedRequests} from './console-roles.js';
import {eventNoticeStatement,policyReady} from './discord-notifications.js';
import {icon,assetBytes,iconPng,logoPng,icon512} from './studio-assets.js';
import {client,lockClient} from './studio-client.js';
import {page,manifest,sw} from './studio-page.js';
// MCP connection ID is the stable user key, never an email or a display alias.
const validProfileId=id=>typeof id==="string"&&/^googledrive_[a-zA-Z0-9_-]{1,128}$/.test(id);
const STEPS={
 "01-research":["Research","Gemini"],"02-hooks":["Hooks","ChatGPT"],"03-script":["Script","Gemini"],"04-critic":["Critic","ChatGPT"],
 "05-reference":["Reference","Muse"],"06-art":["Art","Claude"],"07-voice":["Voice","Gemini"],"08-motion":["Motion","Muse"],"09-render-qa":["Render / QA","Muse"],
 "10-package":["Packaging","ChatGPT"],"11-quality-check":["Quality check","Muse"],"12-upload":["Upload","Claude"]
};
const MAX=500000;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json;charset=utf-8","cache-control":"private, no-store","x-content-type-options":"nosniff"}});
const now=()=>new Date().toISOString();
function user(req){return req.headers.get("oai-authenticated-user-id")||null}
function sameOrigin(req){let o=req.headers.get("origin");return o===new URL(req.url).origin}
function parse(v,def){try{return JSON.parse(v)}catch{return def}}
function compact(v,len=200){return typeof v==="string"?v.slice(0,len):""}
async function body(req){let n=Number(req.headers.get("content-length")||0);if(n>MAX)throw Error("Request too large");let s=await req.text();if(s.length>MAX)throw Error("Request too large");return JSON.parse(s)}
async function row(db,id="workflow"){let r=await db.prepare("SELECT payload,updated FROM workspace WHERE id=?").bind(id).first();return r?{...parse(r.payload,{}),syncedAt:r.updated}:null}
async function profiles(db){const q=await db.prepare("SELECT p.id,p.email,p.label,p.payload,p.updated,k.profile IS NOT NULL AS accessKeyRegistered FROM drive_profiles p LEFT JOIN drive_access_keys k ON k.profile=p.id AND k.email=lower(p.email) WHERE p.active=1 ORDER BY p.label,p.id").all();return q.results.map(r=>({id:r.id,email:r.email,label:r.label||r.email||r.id,updated:r.updated||null,connected:true,status:parse(r.payload,{}).status||"pending",accessKeyRegistered:!!r.accessKeyRegistered}))}
async function isActive(db,id){return validProfileId(id)&&!!(await db.prepare("SELECT id FROM drive_profiles WHERE id=? AND active=1").bind(id).first())}
// Never include authentication file metadata in either account dashboard.
function visibleFiles(files){return (Array.isArray(files)?files:[]).filter(f=>f&&typeof f.name==='string'&&!/^(?:key[.]txt|.*[.]subhajitkey)$/i.test(f.name))}
function cleanInventory(payload){const data=parse(payload,{});return {...data,files:visibleFiles(data.files)}}
function validateRoster(roster,drives=[]){
 if(!Array.isArray(roster)||roster.length>50||!Array.isArray(drives))throw Error("Invalid connection roster");
 const seen=new Map();
 for(const p of roster){
   if(!validProfileId(p.id)||seen.has(p.id)||typeof p.email!=="string"||p.email.length>250||typeof p.label!=="string"||p.label.length>150)throw Error("Invalid or duplicate MCP account");
   seen.set(p.id,p);
 }
 const matched=new Set();
 for(const p of drives){
   if(!seen.has(p.id)||matched.has(p.id)||p.email!==seen.get(p.id).email||!Array.isArray(p.files)||p.files.length>250)throw Error("Drive snapshot does not match an active MCP account");
   matched.add(p.id);
 }
 return seen;
}
async function applyRoster(db,{roster,drives=[]}){
 const seen=validateRoster(roster,drives),t=now(),batch=[];
 const ids=[...seen.keys()];
 // Only authoritative successful MCP enumerations reach this endpoint. An empty roster revokes all cached access.
 const clear='UPDATE drive_profiles SET active=0,payload=?,updated=? WHERE active=1'+(ids.length?' AND id NOT IN ('+ids.map(()=>'?').join(',')+')':'');
 batch.push(db.prepare(clear).bind(JSON.stringify({files:[],status:"disconnected"}),t,...ids));
 for(const p of roster){
   batch.push(db.prepare("UPDATE requests SET status='cancelled',result='MCP connection identity changed',updated=? WHERE status='pending' AND profile=? AND EXISTS(SELECT 1 FROM drive_profiles WHERE id=? AND email!=?)").bind(t,p.id,p.id,p.email));
   // Clear the old inventory if credentials are re-associated with a different email.
   batch.push(db.prepare("INSERT INTO drive_profiles(id,email,label,payload,updated,active) VALUES(?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET payload=CASE WHEN drive_profiles.email!=excluded.email OR drive_profiles.active=0 THEN excluded.payload ELSE drive_profiles.payload END,updated=CASE WHEN drive_profiles.email!=excluded.email OR drive_profiles.active=0 THEN excluded.updated ELSE drive_profiles.updated END,email=excluded.email,label=excluded.label,active=1").bind(p.id,p.email,p.label,JSON.stringify({files:[],status:"pending"}),""));
 }
 for(const p of drives)batch.push(db.prepare("UPDATE drive_profiles SET payload=?,updated=? WHERE id=? AND active=1 AND email=?").bind(JSON.stringify({files:visibleFiles(p.files),status:p.status||"ok"}),t,p.id,p.email));
 batch.push(db.prepare("UPDATE requests SET status='cancelled',result='Drive connection disconnected in MCP',updated=? WHERE status='pending' AND profile!='workspace' AND profile NOT IN (SELECT id FROM drive_profiles WHERE active=1)").bind(t));
 batch.push(db.prepare("DELETE FROM drive_access_sessions WHERE NOT EXISTS(SELECT 1 FROM drive_profiles p WHERE p.id=drive_access_sessions.profile AND p.active=1 AND lower(p.email)=drive_access_sessions.email)"));
 batch.push(db.prepare("INSERT INTO workspace(id,payload,updated) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated").bind("drive_roster",JSON.stringify({count:ids.length}),t));
 await db.batch(batch);return {ok:true,checkedAt:t,profiles:await profiles(db)};
}
function statusFor(s){
 const ids=Object.keys(s?.steps||{}),modern=Number(s?.version)>=4||s?.steps?.["05-reference"]?.state==="skipped",clip=s?.format==="clip";
 const base=clip?["01-research","03-script","09-render-qa","10-package","11-quality-check","12-upload"]:Object.keys(STEPS);
 const deps=Object.fromEntries(base.map((x,i)=>[x,i?[base[i-1]]:[]]));
 if(!clip&&modern){deps["05-reference"]=["01-research"];deps["06-art"]=["04-critic","05-reference"]}
 const gates={"02-hooks":"topic","05-reference":modern?"topic":"storyline","07-voice":"storyline","09-render-qa":clip?null:"render","10-package":"storyline","12-upload":"final"};
 if(!clip&&s?.creative){deps["05-reference"]=[];deps["01-research"]=["05-reference"];gates["05-reference"]=null}
 if(modern)gates["06-art"]="storyline";if(clip)gates["03-script"]="topic";
 const resolved=x=>x==="done"||x==="skipped";
 const steps=Object.entries(s?.steps||{}).map(([id,v])=>{
  const required=(deps[id]||[]).filter(x=>ids.includes(x)),gate=gates[id]||null,unmet=required.filter(x=>!resolved(s.steps[x]?.state)),gateWaiting=gate&&s.approvals?.[gate]!=="approved";
  return {id,label:id==="05-reference"&&modern?"Optional visual brief":STEPS[id]?.[0]||id,agent:v.agent||s.agent_overrides?.[id]||(clip&&["01-research","03-script"].includes(id)?"Muse":STEPS[id]?.[1])||"Unassigned",state:v.state,claimed_at:v.claimed_at,updated:v.updated,note:v.note||"",deps:required,gate,unmet,gateWaiting:!!gateWaiting,ready:v.state==="pending"&&!unmet.length&&!gateWaiting};
 });
 const next=steps.find(x=>x.state==="claimed")||steps.find(x=>x.ready)||steps.find(x=>x.state==="pending"&&!x.unmet.length&&x.gateWaiting)||steps.find(x=>x.state==="blocked")||steps.find(x=>x.state==="pending");
 const stale=steps.filter(x=>x.state==="claimed"&&x.claimed_at&&Date.now()-Date.parse(x.claimed_at)>6*3600000);
 const waiting=next?.state==="pending"&&next.gateWaiting&&!next.unmet.length?({render:"Choose rendering backend",final:"Final approval required",topic:"Topic approval required",storyline:"Storyline approval required"}[next.gate]||null):null;
 const completed=steps.filter(x=>x.state==="done").length,skipped=steps.filter(x=>x.state==="skipped").length,done=completed+skipped;
 return {steps,next,stale,waiting,done,completed,skipped,total:steps.length,percent:steps.length?Math.round(done/steps.length*100):0};
}
function validateSnapshot(data){
 if(!data||!Array.isArray(data.runs)||data.runs.length>50||!data.runs.every(r=>r&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/.test(r.run)&&Number.isInteger(r.revision)&&r.steps&&Object.keys(r.steps).length<=12))throw Error("Invalid run snapshot");
 if(data.roster!==undefined)validateRoster(data.roster,data.drives||[]);else if(data.drives?.length)throw Error("Drive snapshots require authoritative MCP roster");
}
async function ingest(db,data,env={}){
 validateSnapshot(data);if(data.roster!==undefined)await applyRoster(db,{roster:data.roster,drives:data.drives||[]});const t=now(),old=await row(db),events=[],noticeCategories=new Map();let prev=new Map((old?.runs||[]).map(s=>[s.run,s]));
 const batch=[];
 const eventID=(s,suffix)=>s.run+((data.eventEpochs||{})[s.run]>1?':g'+data.eventEpochs[s.run]:'')+':'+s.revision+':'+suffix;
 for(const s of data.runs){
   const o=prev.get(s.run);if(o&&s.revision<o.revision)throw Error("Stale revision: "+s.run);
   if(o&&s.revision>o.revision){
     for(const [id,v] of Object.entries(s.steps)){if(v.state==="done"&&o.steps?.[id]?.state!=="done"){const eid=eventID(s,id),view=statusFor(s);events.push({id:eid,run:s.run,revision:s.revision,title:(STEPS[id]?.[0]||id)+" completed",detail:(view.next?.agent||"Owner")+" · "+(view.next?.label||"Run complete"),created:t});noticeCategories.set(eid,id==="12-upload"&&s.approvals?.final==="approved"&&view.total>0&&view.done===view.total?"workflow_complete":"stage_completed")}}
     const n=statusFor(s).next,p=statusFor(o).next;
     if(n&&(n.id!==p?.id||n.state!==p?.state||s.approvals?.render!==o.approvals?.render)){const eid=eventID(s,"handoff"),waiting=statusFor(s).waiting;events.push({id:eid,run:s.run,revision:s.revision,title:n.label+" · "+n.state,detail:n.agent+(waiting?" · "+waiting:""),created:t});noticeCategories.set(eid,waiting?"approval_waiting":"handoff")}
   }else if(!o){const n=statusFor(s).next,eid=eventID(s,"first");events.push({id:eid,run:s.run,revision:s.revision,title:"Run connected",detail:n?n.agent+" · "+n.label:"No pending steps",created:t});noticeCategories.set(eid,"run_connected")}
 }
 const payload={runs:data.runs,eventEpochs:data.eventEpochs||old?.eventEpochs||{},qa:data.qa??old?.qa??{},analytics:data.analytics??old?.analytics??{status:"not synced",videos:[]},source:"pidailey/videoworkflow",syncNote:compact(data.syncNote,400)};
 batch.push(db.prepare("INSERT INTO workspace(id,payload,updated) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated").bind("workflow",JSON.stringify(payload),t));

 for(const e of events){const notice=eventNoticeStatement(db,e.id,noticeCategories.get(e.id),policyReady(env),Date.parse(t));if(notice)batch.push(notice);batch.push(db.prepare("INSERT OR IGNORE INTO handoffs(id,run,revision,title,detail,created) VALUES(?,?,?,?,?,?)").bind(e.id,e.run,e.revision,e.title,e.detail,e.created))}
 if(data.analytics?.status==="ok"&&Array.isArray(data.analytics.videos)&&data.analytics.videos.length)batch.push(db.prepare("INSERT OR IGNORE INTO analytics_history(id,payload,updated) VALUES(?,?,?)").bind(data.analytics.date||t.slice(0,10),JSON.stringify(data.analytics),t));
 batch.push(...eventPushBatch(db,events,data.runs,t));await db.batch(batch);const push=await deliverPush(db,env);return {ok:true,updated:t,events,revision:data.runs[0]?.revision??null,profiles:(data.drives||[]).map(p=>({id:p.id,count:p.files.length})),push};
}
const actionTypes={refresh:()=>true,render_backend:v=>["internal","colab"].includes(v),recovery_review:v=>["stale_claim","blocked","rerender","quota"].includes(v),reassign:v=>["06-art:Muse","06-art:Claude","08-motion:Muse","08-motion:Claude","12-upload:ChatGPT","12-upload:Claude"].includes(v)};
async function enqueue(db,req,actor,cap=null){
 const delegated=cap?.scope==='drive',g=delegated?technicalGuard(cap,true):'1=1',bindings=()=>delegated?technicalBindings(cap,driveRosterBounds()):[];
 if(delegated&&!await technicalAllowed(db,cap,driveRosterBounds(),true))return json({error:'Full access required'},403);
 if(!sameOrigin(req))return json({error:"Invalid origin"},403);
 const d=await body(req),kind=d.kind,value=compact(d.value,100),profile=d.profile||"workspace";
 if((profile!=="workspace"&&!(await isActive(db,profile)))||!Object.hasOwn(actionTypes,kind)||!actionTypes[kind](value)||d.confirmed!==true)return json({error:"Invalid or unconfirmed request"},400);
 // The authoritative connection roster is workspace-wide and independent of
 // video runs. Dedupe only while pending; a finished refresh may be requested again.
 if(kind==="refresh"&&value==="accounts"){
   if(profile!=="workspace"||d.run!==undefined||d.revision!==undefined)return json({error:"Account sync is workspace-only"},400);
   const id=crypto.randomUUID(),t=now();
   if(delegated)await cancelInvalidDelegatedRequests(db);
   const inserted=await db.prepare("INSERT INTO requests(id,actor,profile,run,revision,kind,value,status,created,updated,actor_session,actor_role_updated,actor_key_created) SELECT ?,?,'workspace','',0,'refresh','accounts','pending',?,?,?,?,? WHERE "+g+" AND NOT EXISTS(SELECT 1 FROM requests WHERE actor=? AND profile='workspace' AND kind='refresh' AND value='accounts' AND status='pending')").bind(id,actor,t,t,delegated?cap.id:null,delegated?cap.roleUpdated:null,delegated?cap.keyCreated:null,...bindings(),actor).run();
   if(delegated&&!await technicalAllowed(db,cap,driveRosterBounds(),true))return json({error:'Full access required'},403);
   const job=await db.prepare("SELECT id,status FROM requests WHERE actor=? AND profile='workspace' AND kind='refresh' AND value='accounts' AND status='pending' ORDER BY created LIMIT 1").bind(actor).first();
   if(!job)return json({error:"Account sync request not verified"},409);
   return json({ok:true,status:job.status,id:job.id,alreadyPending:!inserted.meta?.changes,message:inserted.meta?.changes?"Account sync queued for the next verified connector check.":"An account sync is already queued."});
 }
 const snap=delegated?await db.prepare("SELECT payload,updated FROM workspace WHERE id='workflow'").first():null;
 const w=delegated?(snap?parse(snap.payload,{}):null):await row(db),s=w?.runs?.find(x=>x.run===d.run);
 const target=delegated&&profile!=='workspace'?await db.prepare("SELECT k.email,k.created FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1").bind(profile).first():null;
 if(delegated&&profile!=='workspace'&&!target)return json({error:"Target account changed"},409);
 if(kind!=="refresh"&&(!s||s.revision!==d.revision))return json({error:"State changed. Refresh and confirm again."},409);
 if(kind==="render_backend"&&(s.format==="clip"||s.steps["09-render-qa"]?.state!=="pending"||s.approvals?.render==="approved"))return json({error:"Render choice is not pending"},409);
 if(kind==="reassign"&&s.steps[value.split(":")[0]]?.state!=="pending")return json({error:"Only pending steps can be reassigned"},409);
 const run=s?.run||"",revision=s?.revision||0,id=[actor,profile,run,revision,...((w?.eventEpochs?.[run]||1)>1?["g"+w.eventEpochs[run]]:[]),kind,value].join("|"),t=now();
 let head=null;
 if(delegated&&run){
  const v=await db.prepare("SELECT json_extract(g.payload,'$.sha') sha FROM workspace g,json_each(g.payload,'$.runs') r JOIN run_lifecycle l ON l.run=? AND l.active=1 AND l.generation=? WHERE g.id='github_observation' AND julianday(json_extract(g.payload,'$.observedAt')) BETWEEN julianday('now','-70 minutes') AND julianday('now','+5 seconds') AND json_extract(r.value,'$.run')=? AND json_extract(r.value,'$.revision')=?").bind(run,w?.eventEpochs?.[run]||1,run,revision).first();
  if(!/^[a-f0-9]{40}$/.test(v?.sha||''))return json({error:"Current GitHub revision is not verified; refresh and confirm again."},409);head=v.sha;
 }
 const requestId=delegated?'delegated:'+await pushId(id+'|'+cap.id+'|'+cap.roleUpdated+'|'+(head||'')):id;
 const guard=delegated?g+" AND (?='workspace' OR EXISTS(SELECT 1 FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND k.email=? AND k.created=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1)) AND (?='' OR EXISTS(SELECT 1 FROM workspace WHERE id='workflow' AND updated=? AND payload=?) AND EXISTS(SELECT 1 FROM workspace g,json_each(g.payload,'$.runs') r JOIN run_lifecycle l ON l.run=? AND l.active=1 AND l.generation=? WHERE g.id='github_observation' AND json_extract(g.payload,'$.sha')=? AND julianday(json_extract(g.payload,'$.observedAt')) BETWEEN julianday('now','-70 minutes') AND julianday('now','+5 seconds') AND json_extract(r.value,'$.run')=? AND json_extract(r.value,'$.revision')=?))":g+" AND (?='workspace' OR EXISTS(SELECT 1 FROM drive_profiles WHERE id=? AND active=1))";
 const targetArgs=delegated?[profile,profile,target?.email||null,target?.created||null,run,snap?.updated||null,snap?.payload||null,run,w?.eventEpochs?.[run]||1,head,run,revision]:[profile,profile];
 const inserted=await db.prepare("INSERT OR IGNORE INTO requests(id,actor,profile,run,revision,kind,value,status,created,updated,actor_session,actor_role_updated,actor_key_created,actor_target_email,actor_target_key_created,actor_run_epoch,actor_run_head) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE "+guard).bind(requestId,actor,profile,run,revision,kind,value,"pending",t,t,delegated?cap.id:null,delegated?cap.roleUpdated:null,delegated?cap.keyCreated:null,target?.email||null,target?.created||null,delegated&&run?(w?.eventEpochs?.[run]||1):null,head,...bindings(),...targetArgs).run();
 if(delegated&&!inserted.meta?.changes&&!await db.prepare('SELECT 1 FROM requests WHERE id=? AND actor_session=? AND actor_role_updated=? AND '+g).bind(requestId,cap.id,cap.roleUpdated,...bindings()).first())return json({error:'Authorization or target changed'},409);
 return json({ok:true,status:"pending",id:requestId,message:"Request recorded for the coordinator. GitHub remains authoritative."});
}
async function listRequests(db,actor,profile,full=false){const q=await db.prepare("SELECT id,run,revision,kind,value,status,result,created,updated FROM requests WHERE "+(full?'1=1':'actor=?')+" AND (profile=? OR (profile='workspace' AND kind='refresh' AND value='accounts')) ORDER BY created DESC LIMIT 40").bind(...(full?[]:[actor]),profile).all();return q.results}
async function getDashboard(db,actor,profile,full=false){
 const connected=await profiles(db),selected=connected.some(x=>x.id===profile)?profile:(connected[0]?.id||"workspace");
 const w=await row(db),p=await db.prepare("SELECT payload,updated FROM drive_profiles WHERE id=? AND active=1").bind(selected).first(),q=await db.prepare("SELECT * FROM handoffs ORDER BY created DESC,id DESC LIMIT 80").all();
 const history=await db.prepare("SELECT payload,updated FROM analytics_history ORDER BY updated DESC LIMIT 30").all();
 return {account:selected,profiles:connected,roster:await driveRosterView(db),history:history.results.map(x=>({...parse(x.payload,{}),syncedAt:x.updated})),workspace:w?{...w,runs:w.runs.map(s=>({...s,view:statusFor(s)}))}:null,drive:p?{...cleanInventory(p.payload),updated:p.updated}:null,events:q.results,requests:await listRequests(db,actor,selected,full)};
}
// Connected Drive-key access is scoped to exactly one active profile; no owner analytics,
 // owner requests, other profiles, or provider configuration are returned.
// A Drive key is not an indefinite substitute for a fresh authoritative
// connector roster. Pause access after two missed half-hour checks plus grace.
async function driveRosterFresh(db){return !!(await db.prepare("SELECT 1 AS fresh FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?)").bind(...driveRosterBounds()).first())}
async function driveRosterView(db){const r=await db.prepare("SELECT payload,updated,julianday(updated) BETWEEN julianday(?) AND julianday(?) AS fresh FROM workspace WHERE id='drive_roster'").bind(...driveRosterBounds()).first();return r?{...parse(r.payload,{}),syncedAt:r.updated,accessState:r.fresh?'fresh':'paused'}:{count:0,syncedAt:null,accessState:'unknown'}}
async function driveDashboard(db,sessionId){
 // Revalidate the exact live session, registered key generation, and email
 // in the inventory SELECT itself. Never read a reassociated connection's
 // new inventory using a profile ID from an earlier authentication read.
 const p=await db.prepare("SELECT p.id,p.email,p.label,p.payload,p.updated,w.updated AS rosterUpdated,COALESCE(m.mode,'none') AS monitorAccess FROM drive_access_sessions s JOIN drive_access_keys k ON k.profile=s.profile AND k.email=s.email AND k.created=s.key_created JOIN drive_profiles p ON p.id=s.profile AND lower(p.email)=s.email AND p.active=1 JOIN workspace w ON w.id='drive_roster' AND julianday(w.updated) BETWEEN julianday(?) AND julianday(?) LEFT JOIN monitor_permissions m ON m.profile=s.profile AND m.email=s.email WHERE s.id=? AND s.expires>? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=s.email)=1").bind(...driveRosterBounds(),sessionId,Math.floor(Date.now()/1000)).first();
 if(!p)return null;
 const profileData={id:p.id,label:'Your connected account',updated:p.updated,connected:true,status:parse(p.payload,{}).status||'pending'};
 const w=await row(db);return {access:'drive',role:p.monitorAccess,actorProfile:p.id,monitorAccess:p.monitorAccess,account:p.id,profiles:[profileData],roster:{count:1,syncedAt:p.rosterUpdated,accessState:'fresh'},history:[],workspace:w?{runs:w.runs.map(s=>({...s,view:statusFor(s)})),qa:w.qa||{},syncedAt:w.syncedAt,syncNote:w.syncNote}:null,drive:{...cleanInventory(p.payload),updated:p.updated},events:[],requests:[]}
}
// Standards-based Web Push (RFC 8291/8292/8188), WebCrypto only; no credentials shipped to browsers.
const enc=new TextEncoder();
const bytes=s=>enc.encode(String(s));
function cat(...a){const out=new Uint8Array(a.reduce((n,v)=>n+v.length,0));let i=0;for(const v of a){out.set(v,i);i+=v.length}return out}
function b64u(data){return btoa(Array.from(data,x=>String.fromCharCode(x)).join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function from64(s){if(typeof s!=="string"||!/^[A-Za-z0-9_-]+$/.test(s)||s.length>10000)throw Error("Invalid push key");return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),x=>x.charCodeAt(0))}
function pushUrl(endpoint){if(typeof endpoint!=="string"||endpoint.length>4096)throw Error("Invalid subscription endpoint");const u=new URL(endpoint);const h=u.hostname;const allowed=h==="fcm.googleapis.com"||h==="updates.push.services.mozilla.com"||h==="web.push.apple.com"||h.endsWith(".push.apple.com");if(u.protocol!=="https:"||!allowed||u.username||u.password||u.port||u.hash||u.pathname==="/")throw Error("Unsupported push service");return u}
function vapidJwk(env){if(!env.VAPID_PRIVATE_JWK)return null;try{let j=JSON.parse(env.VAPID_PRIVATE_JWK);if(j.kty!=="EC"||j.crv!=="P-256"||from64(j.d).length!==32||from64(j.x).length!==32||from64(j.y).length!==32)return null;if(typeof env.VAPID_SUBJECT!=="string"||!/^https:\/\/[a-z0-9.-]+(?:\/)?$/i.test(env.VAPID_SUBJECT))return null;return {...j,contact:env.VAPID_SUBJECT}}catch{return null}}
function publicVapid(j){return b64u(cat(Uint8Array.of(4),from64(j.x),from64(j.y)))}
async function hmac(key,msg){const k=await crypto.subtle.importKey("raw",key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);return new Uint8Array(await crypto.subtle.sign("HMAC",k,msg))}
async function encryptPush(receiver,auth,payload,opts={}){
 const ua=typeof receiver==="string"?from64(receiver):receiver,secret=typeof auth==="string"?from64(auth):auth;
 if(ua.length!==65||ua[0]!==4||secret.length!==16)throw Error("Invalid subscription keys");
 const clientKey=await crypto.subtle.importKey("raw",ua,{name:"ECDH",namedCurve:"P-256"},false,[]);
 const kp=opts.keyPair||await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
 const serverPub=new Uint8Array(await crypto.subtle.exportKey("raw",kp.publicKey));
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:clientKey},kp.privateKey,256));
 const keyPrk=await hmac(secret,shared);
 const ikm=await hmac(keyPrk,cat(bytes("WebPush: info"),Uint8Array.of(0),ua,serverPub,Uint8Array.of(1)));
 const salt=opts.salt||crypto.getRandomValues(new Uint8Array(16));if(salt.length!==16)throw Error("Invalid salt");
 const prk=await hmac(salt,ikm);
 const cek=(await hmac(prk,cat(bytes("Content-Encoding: aes128gcm"),Uint8Array.of(0,1)))).slice(0,16);
 const nonce=(await hmac(prk,cat(bytes("Content-Encoding: nonce"),Uint8Array.of(0,1)))).slice(0,12);
 const plain=cat(typeof payload==="string"?bytes(payload):payload,Uint8Array.of(2));
 if(plain.length>4079)throw Error("Push payload too large");
 const aes=await crypto.subtle.importKey("raw",cek,"AES-GCM",false,["encrypt"]);
 const cipher=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,tagLength:128},aes,plain));
 const rs=new Uint8Array(4);new DataView(rs.buffer).setUint32(0,4096,false);
 return cat(salt,rs,Uint8Array.of(serverPub.length),serverPub,cipher);
}
async function vapidAuthorization(j,endpoint){
 const u=pushUrl(endpoint),head=b64u(bytes(JSON.stringify({typ:"JWT",alg:"ES256"}))),claims=b64u(bytes(JSON.stringify({aud:u.origin,exp:Math.floor(Date.now()/1000)+3600,sub:j.contact||"https://example.invalid"})));
 const key=await crypto.subtle.importKey("jwk",j,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 const msg=head+"."+claims,sig=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,bytes(msg)));
 if(sig.length!==64)throw Error("Unexpected WebCrypto signature format");
 return "vapid t="+msg+"."+b64u(sig)+", k="+publicVapid(j);
}
async function pushId(endpoint){return b64u(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes(endpoint))))}
async function sendWebPush(j,subscription,payload,fetcher=fetch){
 if(!j)return {ok:false,status:0,result:"Push signing key unavailable"};
 try{
  const u=pushUrl(subscription.endpoint),encrypted=await encryptPush(subscription.p256dh,subscription.auth,JSON.stringify(payload)),authorization=await vapidAuthorization(j,u.href);
  const topic=(await pushId(payload.tag||"pidailey")).slice(0,32);
  const response=await fetcher(u.href,{method:"POST",redirect:"error",headers:{"Content-Type":"application/octet-stream","Content-Encoding":"aes128gcm","Authorization":authorization,"TTL":"3600","Urgency":"normal","Topic":topic},body:encrypted,signal:AbortSignal.timeout(10000)});
  // Do not echo subscription URLs, keys, remote body, or auth headers.
  return {ok:response.ok,status:response.status,result:response.ok?"Push service accepted":"Push service HTTP "+response.status};
 }catch{return {ok:false,status:0,result:"Push transport failed"}}
}
async function saveSubscription(db,actor,raw,cap=null){
 if(!raw?.keys)throw Error("Invalid push subscription");
 const u=pushUrl(raw.endpoint),p256dh=raw.keys.p256dh,auth=raw.keys.auth;
 const key=from64(p256dh),secret=from64(auth);
 if(key.length!==65||key[0]!==4||secret.length!==16)throw Error("Invalid push subscription keys");
 await crypto.subtle.importKey("raw",key,{name:"ECDH",namedCurve:"P-256"},false,[]);
 const id=await pushId(u.href),t=now();
 const other=await db.prepare("SELECT actor,active,p256dh,auth FROM push_subscriptions WHERE id=?").bind(id).first();
 const rebind=other&&other.actor!==actor&&other.active===0&&cap?.role==='full'&&/^(?:cloudflare-owner|console-(?:master|delegated):[a-f0-9]{64})$/.test(other.actor)&&other.p256dh===p256dh&&other.auth===auth;
 if(other&&other.actor!==actor&&!rebind)throw Error("Subscription belongs to another user");
 const n=await db.prepare("SELECT COUNT(*) n FROM push_subscriptions WHERE actor=? AND active=1").bind(actor).first();
 const old=await db.prepare("SELECT active FROM push_subscriptions WHERE id=?").bind(id).first();if((n?.n||0)>=10&&!old?.active)throw Error("Device limit reached");
 const scoped=cap&&['owner','drive'].includes(cap.scope),guard=scoped?technicalGuard(cap,true):'1=1';
 const bindArgs=scoped?technicalBindings(cap,driveRosterBounds()):[];
 const upsert=db.prepare("INSERT INTO push_subscriptions(id,actor,endpoint,p256dh,auth,active,created,updated) SELECT ?,?,?,?,?,1,?,? WHERE "+guard+" ON CONFLICT(id) DO UPDATE SET actor=excluded.actor,endpoint=excluded.endpoint,p256dh=excluded.p256dh,auth=excluded.auth,active=1,updated=excluded.updated WHERE push_subscriptions.actor=excluded.actor OR (push_subscriptions.active=0 AND push_subscriptions.actor=? AND push_subscriptions.p256dh=excluded.p256dh AND push_subscriptions.auth=excluded.auth)").bind(id,actor,u.href,p256dh,auth,t,t,...bindArgs,rebind?other.actor:'');
 const result=rebind?(await db.batch([
  db.prepare("UPDATE push_deliveries SET status='failed',result='Previous device authorization ended',updated=? WHERE subscription_id=? AND status IN ('pending','sending') AND EXISTS(SELECT 1 FROM push_subscriptions WHERE id=? AND active=0 AND actor=? AND p256dh=? AND auth=?)").bind(t,id,id,other.actor,p256dh,auth),
  upsert]))[1]:await upsert.run();
 if(!result?.meta?.changes)throw Error("Subscription authorization changed");
 return id;
}
function eventPushBatch(db,events,runs,t){
 const picked=new Map();
 for(const e of events){
  const s=runs.find(r=>r.run===e.run),n=s?statusFor(s).next:null;
  const meaningful=(e.id.endsWith(":handoff")&&n&&["pending","blocked"].includes(n.state))||e.id.endsWith(":first")||(!n&&s&&Object.values(s.steps).every(x=>x.state==="done"||x.state==="skipped"));
  if(meaningful&&!picked.has(e.run))picked.set(e.run,e);
  else if(meaningful&&e.id.endsWith(":handoff"))picked.set(e.run,e);
 }
 return [...picked.values()].map(e=>{
  // Keep lock-screen text minimal; do not include topics, file names or email addresses.
  const payload={title:"Pidailey Studio",body:compact(e.title+" · "+e.detail,160),tag:e.id,url:"/"};
  return db.prepare("INSERT OR IGNORE INTO push_deliveries(event_id,subscription_id,payload,status,attempts,next_attempt,updated) SELECT ?,id,?,'pending',0,?,? FROM push_subscriptions WHERE active=1 AND "+delegatedPushGuard("push_subscriptions")).bind(e.id,JSON.stringify(payload),t,t);
 });
}
async function deliverPush(db,env,fetcher=fetch){
 const summary={subscribed:0,accepted:0,failed:0,acceptedEvents:[],failedEvents:[]};
 const n=await db.prepare("SELECT COUNT(*) n FROM push_subscriptions WHERE active=1").first();summary.subscribed=n?.n||0;
 const j=vapidJwk(env);if(!j||!summary.subscribed)return summary;
 const t=now(),stale=new Date(Date.now()-10*60000).toISOString();
 const q=await db.prepare("SELECT d.event_id,d.subscription_id,d.payload,d.attempts,s.endpoint,s.p256dh,s.auth FROM push_deliveries d JOIN push_subscriptions s ON s.id=d.subscription_id WHERE s.active=1 AND "+delegatedPushGuard("s")+" AND d.attempts<3 AND ((d.status='pending' AND d.next_attempt<=?) OR (d.status='sending' AND d.updated<?)) ORDER BY d.next_attempt LIMIT 10").bind(t,stale).all();
 for(const p of q.results){
   const lock=await db.prepare("UPDATE push_deliveries SET status='sending',attempts=attempts+1,updated=? WHERE event_id=? AND subscription_id=? AND (status='pending' OR (status='sending' AND updated<?))").bind(t,p.event_id,p.subscription_id,stale).run();if(!lock.meta?.changes)continue;
   const authorized=await db.prepare("SELECT 1 FROM push_subscriptions s WHERE s.id=? AND s.active=1 AND "+delegatedPushGuard("s")).bind(p.subscription_id).first();if(!authorized){await db.prepare("UPDATE push_deliveries SET status='failed',result='Subscription authorization changed',updated=? WHERE event_id=? AND subscription_id=? AND status='sending'").bind(now(),p.event_id,p.subscription_id).run();continue}
   const result=await sendWebPush(j,p,parse(p.payload,{}),fetcher);
   if(result.ok){summary.accepted++;summary.acceptedEvents.push(p.event_id)}else{summary.failed++;summary.failedEvents.push(p.event_id)}
   const expired=[404,410].includes(result.status);if(expired)await removePush(db,p.subscription_id);
   const retry=!result.ok&&!expired&&(result.status===0||result.status===429||result.status>=500)&&p.attempts+1<3;
   const status=result.ok?"accepted":retry?"pending":"failed",next=new Date(Date.now()+10*60000).toISOString();
   await db.prepare("UPDATE push_deliveries SET status=?,result=?,next_attempt=?,updated=? WHERE event_id=? AND subscription_id=?").bind(status,result.result,next,now(),p.event_id,p.subscription_id).run();
 }
 return summary;
}
async function removePush(db,id,actor=null){
 const match=actor?await db.prepare("SELECT id FROM push_subscriptions WHERE id=? AND actor=?").bind(id,actor).first():await db.prepare("SELECT id FROM push_subscriptions WHERE id=?").bind(id).first();if(!match)return;
 await db.batch([db.prepare("DELETE FROM push_deliveries WHERE subscription_id=? AND status!='accepted'").bind(id),db.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(id)]);
}
async function pushApi(req,env,actor,path,cap=null){
 if(cap&&['owner','drive'].includes(cap.scope)){if(!await technicalAllowed(env.DB,cap,driveRosterBounds(),true))return json({error:'Full access required'},403);actor=(cap.scope==='drive'?'console-delegated:':'console-master:')+cap.id;}
 if(!actor)return json({error:"Sign in required"},401);
 const db=env.DB,j=vapidJwk(env);
 if(path==="/api/push/config"&&req.method==="GET")return json({available:!!j,publicKey:j?publicVapid(j):null});
 if(req.method!=="POST"||!sameOrigin(req))return json({error:"Invalid origin or method"},403);
 const raw=await body(req);
 if(path==="/api/push/subscribe"){if(!j)return json({error:"Push service not configured"},503);const id=await saveSubscription(db,actor,raw,cap);return json({ok:true,id})}
 const id=await pushId(pushUrl(raw.endpoint).href);
 const sub=await db.prepare("SELECT * FROM push_subscriptions WHERE id=? AND actor=? AND active=1").bind(id,actor).first();
 if(path==="/api/push/unsubscribe"){await removePush(db,id,actor);return json({ok:true})}
 if(!sub)return json({error:"Enable notifications on this device first"},409);
 if(path==="/api/push/test"){
  if(!j)return json({error:"Push service not configured"},503);
  const t=now(),cutoff=new Date(Date.now()-60000).toISOString();
  const lock=await db.prepare("UPDATE push_subscriptions SET last_test=? WHERE id=? AND actor=? AND active=1 AND (last_test IS NULL OR last_test<?)").bind(t,id,actor,cutoff).run();
  if(!lock.meta?.changes)return json({error:"Wait one minute between tests"},429);
  if(cap&&!await technicalAllowed(db,cap,driveRosterBounds(),true))return json({error:'Full access required'},403);
  const r=await sendWebPush(j,sub,{title:"Pidailey Studio",body:"Your device is subscribed to workflow notifications.",tag:"pidailey-test",url:"/"});
  if([404,410].includes(r.status))await removePush(db,id,actor);
  return json({ok:r.ok,status:r.status,message:r.result},r.ok?200:502);
 }
 return json({error:"Unknown push operation"},404);
}

const mcpTools=[{name:"pidailey_status",description:"Read latest synchronized Pidailey workflow status (no credentials or Drive files)",inputSchema:{type:"object",properties:{},additionalProperties:false}},{name:"pidailey_analytics_feedback",description:"Read owner-private verified analytics feedback for future research, hooks and scripts; do not publish private metrics",inputSchema:{type:"object",properties:{},additionalProperties:false}}];
async function handleMcp(req,db){const r=await body(req);let result;if(r.method==="server/discover")result={supportedVersions:["2026-07-28"],capabilities:{tools:{}}};else if(r.method==="tools/list")result={tools:mcpTools};else if(r.method==="tools/call"&&r.params?.name==="pidailey_analytics_feedback"){let w=await row(db);let a=w?.analytics||{status:"not synced",videos:[],insights:[]};result={content:[{type:"text",text:JSON.stringify({status:a.status,period:a.period,checkedAt:a.checkedAt,views:a.views,avgViewPercentage:a.avgViewPercentage,insights:a.insights||[],videos:(a.videos||[]).slice(0,10),privacy:"Owner-private analytics. Do not commit these numbers or IDs to the public GitHub repository."})}]};}else if(r.method==="tools/call"&&r.params?.name==="pidailey_status"){let w=await row(db);result={content:[{type:"text",text:JSON.stringify({updated:w?.syncedAt,runs:(w?.runs||[]).map(s=>({run:s.run,revision:s.revision,...statusFor(s)}))})}]};}else return json({jsonrpc:"2.0",id:r.id,error:{code:-32601,message:"Unknown method"}});return json({jsonrpc:"2.0",id:r.id,result})}
export default {async fetch(req,env,cap=null){
 const url=new URL(req.url),p=url.pathname,method=req.method,actor=user(req);
 try{
 if(p==="/logo.png")return new Response(assetBytes(logoPng),{headers:{"content-type":"image/png","cache-control":"public,max-age=3600"}});
 if(p==="/icon-512.png")return new Response(assetBytes(icon512),{headers:{"content-type":"image/png","cache-control":"public,max-age=3600"}});
 if(p==="/icon.png")return new Response(assetBytes(iconPng),{headers:{"content-type":"image/png","cache-control":"public,max-age=3600"}});
 if(p==="/icon.svg")return new Response(icon,{headers:{"content-type":"image/svg+xml","cache-control":"public,max-age=3600"}});
 if(p==="/manifest.webmanifest")return json(manifest);
 if(p==="/sw.js")return new Response(sw,{headers:{"content-type":"application/javascript","cache-control":"no-cache"}});
 if(p==="/app.js")return new Response(client+lockClient,{headers:{"content-type":"application/javascript","cache-control":"no-cache"}});
 if((p==="/"||p==="/stats")&&method==="GET"){if(!actor)return new Response(null,{status:302,headers:{location:"/signin-with-chatgpt?return_to=%2F"}});return new Response(page,{headers:{"content-type":"text/html;charset=utf-8","cache-control":"private,no-store","content-security-policy":"default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; media-src blob:; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'","x-content-type-options":"nosniff"}})}
 if(p==="/mcp"&&method==="POST"){if(!actor)return json({error:"Not signed in"},401);return handleMcp(req,env.DB)}
 // Only an authenticated Site service caller should reach these endpoints without visitor identity.
 // Owner-private Sites dispatch validates and consumes the service credential.
 if(p==="/api/roster"&&method==="POST"){if(actor)return json({error:"Service endpoint"},403);return json(await applyRoster(env.DB,await body(req)))}
 if(p==="/api/sync"&&method==="POST"){if(actor)return json({error:"Service endpoint"},403);return json(await ingest(env.DB,await body(req),env))}
 if(p==="/api/service/status"&&method==="GET"){if(actor)return json({error:"Service endpoint"},403);let w=await row(env.DB);let q=await env.DB.prepare("SELECT id,profile,run,revision,kind,value,created FROM requests WHERE status='pending' AND actor_session IS NULL AND (profile='workspace' OR profile IN (SELECT id FROM drive_profiles WHERE active=1)) AND "+delegatedRequestGuard+" ORDER BY created LIMIT 40").all();return json({workspace:w?{syncedAt:w.syncedAt,runs:w.runs.map(s=>({run:s.run,revision:s.revision})),analyticsStatus:w.analytics?.status,analyticsCheckedAt:w.analytics?.checkedAt,dataApiStatus:w.analytics?.dataApiStatus}:null,requests:q.results,profiles:await profiles(env.DB),roster:await row(env.DB,"drive_roster")})}
 if(p==="/api/service/resolve"&&method==="POST"){if(actor)return json({error:"Service endpoint"},403);let b=await body(req);if(!["applied","reviewed","blocked","cancelled"].includes(b.status)||typeof b.id!=="string")return json({error:"Invalid resolution"},400);let out=await env.DB.prepare("UPDATE requests SET status=?,result=?,updated=? WHERE id=? AND status='pending' AND actor_session IS NULL AND "+delegatedRequestGuard+"").bind(b.status,compact(b.result,1000),now(),b.id).run();return json({ok:true,changes:out.meta?.changes??0})}
 if(!actor)return json({error:"Sign in required"},401);
 if(p==="/api/cloudflare-stats"&&method==="GET"){let stats=await row(env.DB,"cloudflare_stats");return json(stats||{status:"pending",message:"Awaiting the first verified Cloudflare metrics snapshot."})}
 if(p==="/api/dashboard"&&method==="GET"){let profile=url.searchParams.get("profile");return json(await getDashboard(env.DB,actor,profile,cap?.role==='full'))}
 if(p.startsWith("/api/push/"))return await pushApi(req,env,actor,p,cap);
 if(p==="/api/request"&&method==="POST")return enqueue(env.DB,req,actor,cap);
 return json({error:"Not found"},404);
 }catch(error){return json({error:compact(error?.message||"Request failed",300)},400)}
}};
export {driveDashboard,driveRosterFresh,driveRosterBounds,statusFor,validateSnapshot,validateRoster,encryptPush,vapidAuthorization,sendWebPush,pushUrl,b64u,from64,publicVapid,ingest,deliverPush,applyRoster};
