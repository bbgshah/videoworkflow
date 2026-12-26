// Monitor-specific authorization: use the exact registered key generation,
// active same identity and fresh authoritative roster, never client identity.
export const MONITOR_MODES=new Set(['full','read_only','none']);
// One freshness policy; each authorization check still computes fresh bounds.
const DRIVE_ROSTER_MAX_AGE=70*60000;
export function driveRosterBounds(time=Date.now()){return [new Date(time-DRIVE_ROSTER_MAX_AGE).toISOString(),new Date(time+5000).toISOString()]}
export const MONITOR_SESSION_FROM="FROM drive_access_sessions s JOIN drive_access_keys k ON k.profile=s.profile AND k.email=s.email AND k.created=s.key_created JOIN drive_profiles p ON p.id=s.profile AND lower(p.email)=s.email AND p.active=1 JOIN workspace roster ON roster.id='drive_roster' AND julianday(roster.updated) BETWEEN julianday(?) AND julianday(?) LEFT JOIN monitor_permissions m ON m.profile=s.profile AND m.email=s.email";
export const MONITOR_SESSION_WHERE="WHERE s.id=? AND s.expires>? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=s.email)=1";
export function monitorSessionBindings(id,bounds){return [...bounds,id,Math.floor(Date.now()/1000)]}
export async function monitorSession(db,id,bounds){
 return await db.prepare("SELECT COALESCE(m.mode,'none') AS mode "+MONITOR_SESSION_FROM+' '+MONITOR_SESSION_WHERE).bind(...monitorSessionBindings(id,bounds)).first()||null
}
export const MONITOR_QUEUE_GUARD="EXISTS(SELECT 1 "+MONITOR_SESSION_FROM+' '+MONITOR_SESSION_WHERE+" AND m.mode='full')";
// Internal actors are constructed only after cookie/bearer authentication.
export function technicalGuard(actor,write=false){
 if(actor?.scope==='owner')return "EXISTS(SELECT 1 FROM owner_sessions WHERE id=? AND expires>?)";
 if(actor?.scope==='drive')return write?(typeof actor.roleUpdated==='string'?MONITOR_QUEUE_GUARD.slice(0,-1)+" AND m.updated=?)":MONITOR_QUEUE_GUARD):"EXISTS(SELECT 1 "+MONITOR_SESSION_FROM+' '+MONITOR_SESSION_WHERE+" AND m.mode IN ('full','read_only')"+(typeof actor.roleUpdated==='string'?' AND m.updated=?':'')+')';
 throw Error('Technical actor required');
}
export function technicalBindings(actor,bounds){
 if(actor?.scope==='owner')return [actor.id,Math.floor(Date.now()/1000)];
 if(actor?.scope==='drive')return [...monitorSessionBindings(actor.id,bounds),...(typeof actor.roleUpdated==='string'?[actor.roleUpdated]:[])];
 throw Error('Technical actor required');
}
export async function technicalAllowed(db,actor,bounds,write=false){
 return !!await db.prepare('SELECT 1 WHERE '+technicalGuard(actor,write)).bind(...technicalBindings(actor,bounds)).first()
}
// Bounded display labels for technical account selectors, not credential/identity dumps.
export const technicalLabel=(v)=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,63}$/.test(v)?v:'Connected account';
export async function monitorSnapshotRows(db,id,bounds){
 // Metrics, display identities and authorization come from one SQLite read snapshot;
 // use LEFT JOIN so a valid session without metrics still returns unknown.
 return await db.prepare("SELECT COALESCE(m.mode,'none') AS mode,cf.payload AS cfPayload,cf.updated AS cfUpdated,cu.payload AS cuPayload,cu.updated AS cuUpdated,ci.payload AS ciPayload,ci.updated AS ciUpdated "+MONITOR_SESSION_FROM+" LEFT JOIN workspace cf ON cf.id='cloudflare_stats' AND m.mode IN ('full','read_only') LEFT JOIN workspace cu ON cu.id='composio_usage' AND m.mode IN ('full','read_only') AND length(cu.payload)<=16384 LEFT JOIN workspace ci ON ci.id='composio_account_identities' AND m.mode='full' AND length(ci.payload)<=8192 "+MONITOR_SESSION_WHERE).bind(...monitorSessionBindings(id,bounds)).first()||null
}
function number(v){return Number.isFinite(v)&&v>=0&&v<=1e15?v:null}
function time(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?Z)?$/.test(v)&&Number.isFinite(Date.parse(v))?v:null}
function bool(v){return typeof v==='boolean'?v:null}
function metrics(value,fields){const out={};for(const k of fields)if(Object.hasOwn(value||{},k))out[k]=number(value[k]);return out}
function bounded(value,n,fn){return Array.isArray(value)&&value.length<=n?value.map(fn):[]}
const WORKER_NUM=['requests','errors','subrequests','cpuP50Ms','cpuP99Ms'];
const D1_NUM=['readQueries','writeQueries','rowsRead','rowsWritten','p90Ms'];
// Display labels are resource names, not credentials or account identifiers.
// Discard arbitrary free-form names and token-like values before shared view.
function label(v,fallback){
 return typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,47}$/.test(v)&&!/[A-Za-z0-9_-]{32,}/.test(v)?v:fallback
}
function publicWorkerUrl(v){
 if(typeof v!=='string'||v.length>180)return null;
 try{const u=new URL(v.includes('://')?v:'https://'+v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.pathname==='/'&&!u.search&&!u.hash&&/^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(u.hostname)?u.origin+'/':null}catch{return null}
}
function outcome(v){return typeof v==='string'&&/^(?:success|ok|exception|exceededCpu|exceededMemory|internalError|scriptNotFound|canceled|unknown|responseStreamDisconnected|clientDisconnected|resourceLimitExceeded)$/i.test(v)?v:'Other'}
function cronSchedule(v){return typeof v==='string'&&/^[0-9*/ ,\-]{5,80}$/.test(v)&&v.trim().split(/ +/).length===5?v:null}
// One strict shared projection for owner and both monitor-enabled Drive
// modes. Never spread a raw provider row, private IDs, deployment notes,
// account tokens or arbitrary labels into a viewer response.
export function projectCloudflare(row){
 let m;try{if(typeof row?.payload==='string'&&row.payload.length<=500000)m=JSON.parse(row.payload)}catch{}
 if(m?.status!=='ok')return {status:'pending',message:'Awaiting the first verified Cloudflare metrics snapshot.'};
 const out={status:'ok',checkedAt:time(m.checkedAt),syncedAt:time(row.updated)};
 if(m.window&&typeof m.window==='object')out.window={start:time(m.window.start),end:time(m.window.end),todayUTC:time(m.window.todayUTC)};
 const w=m.workers;
 if(w&&typeof w==='object'){
  out.workers=metrics(w,['count']);
  for(const key of ['today','last24h','studio'])if(w[key]&&typeof w[key]==='object')out.workers[key]=metrics(w[key],WORKER_NUM);
  if(Array.isArray(w.hourly))out.workers.hourly=bounded(w.hourly,100,x=>({time:time(x?.time),...metrics(x,WORKER_NUM)})).filter(x=>x.time);
  if(Array.isArray(w.outcomes))out.workers.outcomes=bounded(w.outcomes,100,x=>({status:outcome(x?.status),...metrics(x,['requests','errors'])}));
  if(Array.isArray(w.items))out.workers.items=bounded(w.items,100,(x,i)=>({name:label(x?.name,'Worker '+(i+1)),createdAt:time(x?.createdAt),deployedAt:time(x?.deployedAt),url:x?.publicEndpoint===true?publicWorkerUrl(x.url):null,publicEndpoint:bool(x?.publicEndpoint),previewsEnabled:bool(x?.previewsEnabled),observability:bool(x?.observability)}));
 }
 const d=m.d1;
 if(d&&typeof d==='object'){
  out.d1=metrics(d,['count','storageBytes']);
  const dbLabels=new Map();
  if(Array.isArray(d.items))out.d1.items=bounded(d.items,10,(x,i)=>{const name=label(x?.name,'Database '+(i+1));if(typeof x?.name==='string')dbLabels.set(x.name,name);return {name,createdAt:time(x?.createdAt),storageBytes:number(x?.storageBytes),region:label(x?.region,null),tables:number(x?.tables)}});
  if(Array.isArray(d.days))out.d1.days=bounded(d.days,100,x=>({date:time(x?.date),database:dbLabels.get(x?.database)||label(x?.database,'Database not reported'),...metrics(x,D1_NUM)})).filter(x=>x.date);
 }
 if(Array.isArray(m.deployments))out.deployments=bounded(m.deployments,10,x=>({at:time(x?.at),source:['api','dashboard','wrangler','upload','rollback','deploy','version'].includes(x?.source)?x.source:'Deployment',message:'Deployment',versions:bounded(x?.versions,20,(v,i)=>({id:'Version '+(i+1),percent:number(v?.percent)}))}));
 if(Array.isArray(m.cron))out.cron=bounded(m.cron,20,x=>({schedule:cronSchedule(x?.schedule),createdAt:time(x?.createdAt)}));
 if(m.build&&typeof m.build==='object')out.build={has_reached_build_minutes_limit:bool(m.build.has_reached_build_minutes_limit),build_minutes_refresh_on:time(m.build.build_minutes_refresh_on)};
 if(m.limits&&typeof m.limits==='object')out.limits={basis:'Published Workers Free tier reference; billing plan not independently verified.',...metrics(m.limits,['requestsDaily','workers','d1ReadsDaily','d1WritesDaily','d1StorageBytes','d1Databases','d1SingleBytes','cronTriggers','cpuMs'])};
 if(m.sources&&['Direct scoped metadata API','Composio read-only tools'].includes(m.sources.provider))out.sources={provider:m.sources.provider,workers:'Cloudflare GraphQL Analytics API',d1:'Cloudflare D1 analytics and REST inventory',deployments:'Cloudflare deployments and Cron REST APIs'};
 return out
}
export function projectMonitorStatus(value){
 return {sources:bounded(value?.sources,3,x=>({source:['github','drive','cloudflare'].includes(x?.source)?x.source:'unknown',configured:x?.configured===true,status:['needs_setup','not_yet_synced','pending','processing','done','failed'].includes(x?.status)?x.status:'not_yet_synced',updated:time(x?.updated),lastSuccessAt:time(x?.lastSuccessAt),stale:x?.stale!==false,nextAttempt:time(x?.nextAttempt),cooldownUntil:time(x?.cooldownUntil),attempts:number(x?.attempts),partial:x?.partial===true})),intervalMinutes:30}
}
