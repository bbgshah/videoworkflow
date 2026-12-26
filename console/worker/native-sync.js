import {MONITOR_QUEUE_GUARD,monitorSessionBindings,technicalGuard,technicalBindings} from './monitor.js';
import {projectRunCreative} from './creative-projection.js';
// Independent, read-only source reconciliation. No arbitrary tool execution or browser credentials.
// Only explicit owner-scoped Composio credentials stored as Worker secrets enable these sources.
const accountID=env=>typeof env.CLOUDFLARE_ACCOUNT_ID==='string'&&/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID)?env.CLOUDFLARE_ACCOUNT_ID:null;
const connectionID=env=>typeof env.CLOUDFLARE_CONNECTION_ID==='string'&&/^cloudflare_[A-Za-z0-9_-]{1,128}$/.test(env.CLOUDFLARE_CONNECTION_ID)?env.CLOUDFLARE_CONNECTION_ID:null;
const CF_ORIGIN='https://api.cloudflare.com/client/v4';
const ORIGIN='https://backend.composio.dev', GH='https://api.github.com/repos/pidailey/videoworkflow';
const RUN=/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
const PROFILE=/^googledrive_[A-Za-z0-9_-]{1,128}$/;
const STR=(v,n=250)=>typeof v==='string'?v.slice(0,n):'';
const date=()=>new Date().toISOString();
const sources=['github','drive','cloudflare'];
const hasScopedCloudflareToken=env=>typeof env.CLOUDFLARE_READ_TOKEN==='string'&&env.CLOUDFLARE_READ_TOKEN.length>=20;
const composioConfigured=env=>!!(typeof env.COMPOSIO_API_KEY==='string'&&env.COMPOSIO_API_KEY.length>16&&typeof env.COMPOSIO_USER_ID==='string'&&env.COMPOSIO_USER_ID.trim()&&connectionID(env));
export function configured(env,source){return source==='github'||(source==='cloudflare'&&!!accountID(env)&&(hasScopedCloudflareToken(env)||composioConfigured(env)))||(source==='drive'&&composioConfigured(env));}
export async function readJson(url,options={},fetcher=fetch,maxLength=1500000){
 const r=await fetcher(url,{...options,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)});
 if(!r.ok){
  // GitHub primary or explicit secondary throttling. A bare permission
  // denial remains terminal; only a valid retry directive on GitHub can turn
  // a 403 into bounded backoff (never alternate access or credentials).
  const retry=r.headers.get('retry-after'),reset=Number(r.headers.get('x-ratelimit-reset'));
  const rawDelay=retry?(/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-Date.now()):NaN;
  const delay=Number.isFinite(rawDelay)&&rawDelay>0&&Number.isFinite(new Date(Date.now()+rawDelay).getTime())?rawDelay:0;
  const githubHost=['api.github.com','raw.githubusercontent.com'].includes(new URL(url).hostname);
  const limited=r.status===403&&(r.headers.get('x-ratelimit-remaining')==='0'||(githubHost&&delay>0));
  const err=Error('Provider returned HTTP '+(limited?429:r.status));
  if(delay)err.retryAfterMs=delay;
  if((limited||r.status===429)&&Number.isFinite(reset)&&reset*1000>Date.now())err.retryAfterMs=Math.max(err.retryAfterMs||0,reset*1000-Date.now());
  throw err;
 }
 const body=await r.text();if(body.length>maxLength)throw Error('Provider response exceeds safety limit');
 try{return JSON.parse(body)}catch{throw Error('Invalid provider response')}
}
const GIT_SHA=/^[a-f0-9]{40}$/;
const gitSHA=s=>typeof s==='string'&&s.length===40&&GIT_SHA.test(s);
const validRunID=s=>typeof s==='string'&&RUN.exec(s)?.[0]===s;
const projectionDigest=async runs=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(runs)))),b=>b.toString(16).padStart(2,'0')).join('');
const regularBlob=e=>e.type==='blob'&&['100644','100755'].includes(e.mode);
const gitTree=e=>e.type==='tree'&&e.mode==='040000';
function checkedTree(value,sha){
 // Git tree modes distinguish regular files from untrusted symlinks/gitlinks;
 // Contents API directory listings cannot reliably distinguish every type.
 if(value?.sha!==sha||value.truncated!==false||!Array.isArray(value.tree)||value.tree.length>=1000)throw Error('GitHub tree unavailable or incomplete');
 const seen=new Set();
 for(const e of value.tree){
  if(!e||typeof e.path!=='string'||!e.path||e.path.includes('/')||['.','..'].includes(e.path)||!gitSHA(e.sha)||seen.has(e.path))throw Error('Invalid or duplicate GitHub tree entry');
  seen.add(e.path);
 }
 return value.tree;
}
async function matchesNativeEvidence(source,old,sha){
 if(source?.sha!==sha||source.nativeEvidence?.schema!==1||source.nativeEvidence.creativeProjection!==1||!gitSHA(source.nativeEvidence.runsTree)||typeof source.nativeEvidence.projectionSha256!=='string'||!/^[a-f0-9]{64}$/.test(source.nativeEvidence.projectionSha256)||!Array.isArray(source.runs)||!Array.isArray(old?.runs)||old.runs.length!==source.runs.length||source.runs.length>15)return false;
 if(new Set(source.runs.map(x=>x?.run)).size!==source.runs.length||new Set(old.runs.map(x=>x?.run)).size!==old.runs.length)return false;
 try{if(JSON.stringify(old.runs.map(projectRunCreative))!==JSON.stringify(old.runs))return false}catch{return false}
 return old.runs.every(r=>r&&validRunID(r.run)&&Number.isSafeInteger(r.revision)&&r.revision>0&&source.runs.some(x=>x?.run===r.run&&x.revision===r.revision))&&await projectionDigest(old.runs)===source.nativeEvidence.projectionSha256;
}
export async function githubReconcile(db,snapshot,fetcher=fetch){
 const observedAt=date(),headers={'User-Agent':'Pidailey-Studio/1.0','Accept':'application/vnd.github+json'};
 const ref=await readJson(GH+'/git/ref/heads/main',{headers},fetcher),sha=ref?.object?.sha;
 if(!gitSHA(sha)||ref?.object?.type!=='commit'||ref?.ref!=='refs/heads/main')throw Error('Invalid GitHub branch reference');
 const source=await db.prepare("SELECT payload FROM workspace WHERE id='github_observation'").first();
 const current=await db.prepare("SELECT payload FROM workspace WHERE id='workflow'").first();
 let oldSource,old;try{oldSource=JSON.parse(source?.payload||'{}');old=JSON.parse(current?.payload||'{}')}catch{}
 let data,runsTree;const cached=await matchesNativeEvidence(oldSource,old,sha);
 // A fresh branch check plus a previously validated exact immutable tree is
 // sufficient on unchanged HEAD. Require the same complete run/revision set.
 // Legacy, partial and mismatched observations never take this fast path.
 if(cached){
  runsTree=oldSource.nativeEvidence.runsTree;
  data={runs:old.runs,qa:old.qa||{}};
 }else{
  const commit=await readJson(GH+'/git/commits/'+sha,{headers},fetcher);
  if(commit?.sha!==sha||!gitSHA(commit.tree?.sha))throw Error('Invalid immutable GitHub commit');
  const root=checkedTree(await readJson(GH+'/git/trees/'+commit.tree.sha,{headers},fetcher),commit.tree.sha);
  const entry=root.find(e=>e.path==='runs');
  if(!entry||!gitTree(entry))throw Error('Committed runs directory missing or not a tree');
  runsTree=entry.sha;
  const entries=checkedTree(await readJson(GH+'/git/trees/'+runsTree,{headers},fetcher),runsTree);
  const runs=[];
  for(const e of entries){
   if(gitTree(e))runs.push(e.path);
   else if(!regularBlob(e))throw Error('Unexpected nonregular entry in runs tree');
  }
  // Bound native subrequests (4 metadata + 2 per run <= 34). A trusted
  // coordinator can still submit a larger complete authoritative snapshot.
  if(runs.length>15||!runs.every(validRunID))throw Error('Unexpected or too large GitHub run listing');
  if(!runs.length)data={runs:[],qa:{}};
  else{
   data=await snapshot(db,{sha,runs},fetcher);
   data.runs=data.runs.filter(x=>runs.includes(x.run));
   data.qa=Object.fromEntries(Object.entries(data.qa||{}).filter(([key])=>runs.includes(key)));
   if(data.runs.length!==runs.length||new Set(data.runs.map(x=>x.run)).size!==runs.length)throw Error('Incomplete immutable GitHub state');
  }
 }
 data.runs=data.runs.map(projectRunCreative);
 data.githubHead=sha;data.observedAt=observedAt;
 data.nativeEvidence={schema:1,creativeProjection:1,runsTree,projectionSha256:cached?oldSource.nativeEvidence.projectionSha256:await projectionDigest(data.runs)};
 data.syncNote='Cloudflare native GitHub reconciliation · '+sha.slice(0,8)+(data.runs.length?'':' · no active runs')+(cached?' · immutable cache reused':'');
 return data;
}
async function accounts(env,toolkit,fetcher){
 if(!configured(env,'drive'))throw Error('Provider credentials not configured');
 let items=[],cursor=null;
 // Restrict access to the explicit owner user ID; never enumerate other project users.
 for(let i=0;i<3;i++){
  const q=new URLSearchParams({toolkit_slugs:toolkit,user_ids:env.COMPOSIO_USER_ID,limit:'100',account_type:'PRIVATE'});if(cursor)q.set('cursor',cursor);
  const d=await readJson(ORIGIN+'/api/v3/connected_accounts?'+q,{headers:{'x-api-key':env.COMPOSIO_API_KEY}},fetcher);
  if(!Array.isArray(d.items))throw Error('Connected account listing unavailable');
  for(const x of d.items){if(x.user_id!==env.COMPOSIO_USER_ID||x.toolkit?.slug!==toolkit||(x.account_type!==undefined&&String(x.account_type).toUpperCase()!=='PRIVATE'))throw Error('Provider returned an unexpected account scope');if(String(x.status).toLowerCase()==='active'&&!x.is_disabled){if(typeof x.id!=='string'||typeof x.word_id!=='string')throw Error('Invalid connected account identity');items.push({id:x.id,word_id:x.word_id,alias:STR(x.alias,150)})}}
  cursor=d.next_cursor;if(!cursor)return items;
 }
 throw Error('Account listing exceeded safe pagination limit');
}
const ALLOWED=new Set(['GOOGLEDRIVE_GET_ABOUT','GOOGLEDRIVE_FIND_FILE','GOOGLEDRIVE_GET_FILE_METADATA','GOOGLEDRIVE_LIST_PERMISSIONS','CLOUDFLARE_QUERY_GRAPHQL_ANALYTICS','CLOUDFLARE_LIST_WORKERS','CLOUDFLARE_LIST_D1_DATABASES','CLOUDFLARE_GET_D1_DATABASE','CLOUDFLARE_LIST_WORKER_DEPLOYMENTS','CLOUDFLARE_MANAGE_WORKER_SCHEDULES','CLOUDFLARE_GET_ACCOUNT_BUILD_LIMITS']);
async function call(env,account,slug,args,fetcher){
 if(!ALLOWED.has(slug)||!account?.id)throw Error('Unsupported read-only provider operation');
 const d=await readJson(ORIGIN+'/api/v3.1/tools/execute/'+slug,{method:'POST',headers:{'x-api-key':env.COMPOSIO_API_KEY,'content-type':'application/json'},body:JSON.stringify({connected_account_id:account.id,user_id:env.COMPOSIO_USER_ID,arguments:args})},fetcher);
 if(d.successful!==true||!d.data)throw Error('Provider read failed: '+slug);return d.data;
}
const FIELDS='nextPageToken,incompleteSearch,files(id,name,mimeType,webViewLink,modifiedTime,size,parents)';
async function files(env,account,q,fetcher){
 let result=[],next;
 for(let i=0;i<3;i++){
  let d=await call(env,account,'GOOGLEDRIVE_FIND_FILE',{q,fields:FIELDS,pageSize:100,...(next?{pageToken:next}:{})},fetcher);
  if(!Array.isArray(d.files)||d.incompleteSearch)throw Error('Incomplete Drive inventory');result.push(...d.files);next=d.nextPageToken;if(!next)return result;
 }
 throw Error('Drive inventory exceeded safe pagination limit');
}
function safeFile(f){
 if(typeof f?.id!=='string'||!/^[-_A-Za-z0-9]{1,180}$/.test(f.id)||typeof f.name!=='string')return null;
 let url='';try{const u=new URL(f.webViewLink);if(u.protocol==='https:'&&['drive.google.com','docs.google.com'].includes(u.hostname)&&!u.username&&!u.password)url=u.href}catch{}
 return {id:f.id,name:STR(f.name,400),mimeType:STR(f.mimeType),webViewLink:url,modifiedTime:STR(f.modifiedTime,50),size:STR(f.size,40)};
}
export async function driveReconcile(env,runs,fetcher=fetch){
 const ownerAccounts=await accounts(env,'cloudflare',fetcher);
 if(!ownerAccounts.some(x=>x.word_id===connectionID(env)))throw Error('Expected owner connection not found; roster retained');
 const list=await accounts(env,'googledrive',fetcher);
 if(list.length>12||list.some(x=>!PROFILE.test(x.word_id))||new Set(list.map(x=>x.word_id)).size!==list.length||new Set(list.map(x=>x.id)).size!==list.length)throw Error('Invalid Drive roster; retained previous profiles');
 const prior=(await env.DB.prepare('SELECT id,email,label FROM drive_profiles WHERE active=1').all()).results;
 // A successful owner-scoped inventory is authoritative, including zero active connections.
 const roster=[],drives=[];let failed=0;
 const names=runs.map(x=>x.run).filter(x=>RUN.test(x));if(names.length>10)throw Error('Too many active runs for bounded Drive inventory');
 for(const account of list){
  const id=account.word_id,prev=prior.find(x=>x.id===id);let email;
  try{const about=await call(env,account,'GOOGLEDRIVE_GET_ABOUT',{fields:'user(emailAddress,displayName)'},fetcher);email=about.user?.emailAddress;if(typeof email!=='string'||!email.includes('@'))throw Error('Google Drive identity unavailable');email=email.trim().toLowerCase()}
  catch{failed++;if(prev){roster.push({id,email:prev.email,label:account.alias||prev.label||id});continue}throw Error('New Drive identity could not be verified; retained previous roster')}
  const p={id,email:STR(email),label:account.alias||STR(email,150)||id};roster.push(p);
  try{
   // A profile is only allowed to enumerate its own registered managed run root.
   // No key reads, no broad account search or legacy directories.
   const root=await env.DB.prepare("SELECT folder_id FROM drive_access_keys WHERE profile=? AND lower(email)=?").bind(id,email.toLowerCase()).first();
   let inventory=[];
   if(!root&&names.length){failed++;continue}
   if(root&&names.length){
    if(typeof root.folder_id!=='string'||!/^[-_A-Za-z0-9]{1,180}$/.test(root.folder_id))throw Error('Invalid managed Drive root');
    const rootMeta=await call(env,account,'GOOGLEDRIVE_GET_FILE_METADATA',{fileId:root.folder_id,fields:'id,name,mimeType,ownedByMe,shared,trashed'},fetcher);
    if(rootMeta.id!==root.folder_id||rootMeta.name!=='subhajit-workflow'||rootMeta.mimeType!=='application/vnd.google-apps.folder'||rootMeta.ownedByMe!==true||rootMeta.shared!==false||rootMeta.trashed!==false)throw Error('Managed Drive root ownership not verified');
    const rootPerm=await call(env,account,'GOOGLEDRIVE_LIST_PERMISSIONS',{fileId:root.folder_id,fields:'nextPageToken,permissions(id,type,role,emailAddress)',pageSize:100},fetcher);
    const perms=rootPerm.permissions;
    if(rootPerm.nextPageToken||!Array.isArray(perms)||perms.length!==1||perms[0].type!=='user'||perms[0].role!=='owner'||String(perms[0].emailAddress).toLowerCase()!==email)throw Error('Managed Drive root is not owner-only');
    const dirs=await files(env,account,"trashed = false and mimeType = 'application/vnd.google-apps.folder' and '"+root.folder_id+"' in parents and ("+names.map(n=>"name = '"+n+"'").join(' or ')+")",fetcher);
    if(dirs.length>names.length||dirs.some(f=>!names.includes(f.name)||f.mimeType!=='application/vnd.google-apps.folder'||!Array.isArray(f.parents)||!f.parents.includes(root.folder_id)))throw Error('Unexpected managed Drive run folders');
    if(new Set(dirs.map(f=>f.name)).size!==dirs.length)throw Error('Duplicate managed Drive run folders');
    const mapped=(await env.DB.prepare("SELECT run,folder_id,root_id FROM managed_drive_run_folders WHERE profile=? AND status='active'").bind(id).all()).results;
    for(const f of dirs){
     if(!/^[-_A-Za-z0-9]{1,180}$/.test(f.id)||!mapped.some(m=>m.run===f.name&&m.folder_id===f.id&&m.root_id===root.folder_id))continue;
     const children=await files(env,account,"trashed = false and '"+f.id+"' in parents",fetcher);
     if(children.some(c=>!Array.isArray(c.parents)||!c.parents.includes(f.id)))throw Error('Drive inventory returned an unexpected parent');
     inventory.push(f,...children);
    }
   }
   const records=[...new Map(inventory.filter(f=>!(/^(?:key[.]txt|.*[.]subhajitkey)$/i.test(f.name||''))).map(f=>safeFile(f)).filter(Boolean).map(f=>[f.id,f])).values()];if(records.length>250)throw Error('Drive inventory exceeds record limit');
   drives.push({...p,status:'ok',files:records});
  }catch{failed++}
 }
 return {roster,drives,failed};
}
// Empty adaptive groups or missing fields are not measured zeroes. The
// same projection is used for direct metadata and the Composio fallback.
const observedMetric=v=>Number.isFinite(v)&&v>=0&&v<=1e15?v:null;
function observedCpu(v){const measured=observedMetric(v);return measured===null?null:measured/1000}
function agg(x){return {requests:observedMetric(x?.sum?.requests),errors:observedMetric(x?.sum?.errors),subrequests:observedMetric(x?.sum?.subrequests),cpuP50Ms:observedCpu(x?.quantiles?.cpuTimeP50),cpuP99Ms:observedCpu(x?.quantiles?.cpuTimeP99)}}
// A dedicated metadata-only token never needs the broad Composio Cloudflare login.
async function directCloudflareRead(env,slug,args,fetcher){
 const root='/accounts/'+accountID(env),script=root+'/workers/scripts/console';
 const headers={'Authorization':'Bearer '+env.CLOUDFLARE_READ_TOKEN,'Accept':'application/json'};
 let path,options={headers,method:'GET'};
 if(slug==='QUERY_GRAPHQL_ANALYTICS'){
  path='/graphql';options={method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({query:args.query,variables:args.variables})};
  if(args.variables?.a!==accountID(env))throw Error('Unrecognized Cloudflare analytics account');
 }else{
  if(args.account_id!==accountID(env))throw Error('Unrecognized Cloudflare inventory account');
  if(slug==='LIST_WORKERS')path=root+'/workers/workers?per_page=100';
  else if(slug==='LIST_D1_DATABASES')path=root+'/d1/database?per_page=100';
  else if(slug==='GET_D1_DATABASE'&&/^[0-9a-f-]{36}$/.test(args.database_id))path=root+'/d1/database/'+args.database_id;
  else if(slug==='LIST_WORKER_DEPLOYMENTS'&&args.script_name==='console')path=script+'/deployments?per_page=10';
  else if(slug==='MANAGE_WORKER_SCHEDULES'&&args.script_name==='console'&&!Object.hasOwn(args,'schedules'))path=script+'/schedules';
  else if(slug==='GET_ACCOUNT_BUILD_LIMITS')path=root+'/builds/account/limits';
  else throw Error('Unsupported Cloudflare metadata read');
 }
 const r=await readJson(CF_ORIGIN+path,options,fetcher);
 // GraphQL provider returns an unwrapped body. Other endpoints return REST envelopes.
 return r;
}
export async function cloudflareReconcile(env,fetcher=fetch){
 let read;
 if(hasScopedCloudflareToken(env))read=(slug,args)=>directCloudflareRead(env,slug,args,fetcher);
 else{
  const connected=await accounts(env,'cloudflare',fetcher),account=connected.find(x=>x.word_id===connectionID(env));if(!account)throw Error('Expected Cloudflare account not connected to this user');
  read=(slug,args)=>call(env,account,'CLOUDFLARE_'+slug,args,fetcher);
 }
 const a=accountID(env);if(!a)throw Error('Cloudflare account identity not configured');
 const end=date(),start=new Date(Date.parse(end)-864e5).toISOString(),today=end.slice(0,10)+'T00:00:00Z';
 async function q(s,dimensions='',filter='',fields='sum{requests errors subrequests} quantiles{cpuTimeP50 cpuTimeP99}'){
  const r=await read('QUERY_GRAPHQL_ANALYTICS',{query:`query Q($a:string,$s:string,$e:string){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:100,filter:{datetime_geq:$s,datetime_leq:$e${filter}}){${fields} ${dimensions}}}}}`,variables:{a,s,e:end}});
  const data=r.data?.viewer?.accounts;if(r.errors?.length||!Array.isArray(data)||data.length!==1||!Array.isArray(data[0].workersInvocationsAdaptive))throw Error('Cloudflare analytics response invalid');return data[0].workersInvocationsAdaptive;
 }
 const unwrap=r=>{if(r.success!==true||!Object.hasOwn(r,'result'))throw Error('Cloudflare inventory response invalid');return r.result};
 const [daily,rolling,hourly,outcomes,studio,d1raw,workersRaw,dbRaw,deployRaw,cronRaw,buildRaw]=await Promise.all([
  q(today),q(start),q(start,'dimensions{datetimeHour}'),q(start,'dimensions{status}',',scriptName:"console"','sum{requests errors}'),q(start,'',',scriptName:"console"'),
  read('QUERY_GRAPHQL_ANALYTICS',{query:'query D1($a:string!,$s:Date,$e:Date){viewer{accounts(filter:{accountTag:$a}){d1AnalyticsAdaptiveGroups(limit:100,filter:{date_geq:$s,date_leq:$e},orderBy:[date_DESC]){sum{readQueries writeQueries rowsRead rowsWritten} quantiles{queryBatchTimeMsP90} dimensions{date databaseId}}}}}',variables:{a,s:new Date(Date.parse(end)-6*864e5).toISOString().slice(0,10),e:end.slice(0,10)}}),
  read('LIST_WORKERS',{account_id:a,per_page:100}),read('LIST_D1_DATABASES',{account_id:a,per_page:100}),read('LIST_WORKER_DEPLOYMENTS',{account_id:a,script_name:'console',per_page:10}),read('MANAGE_WORKER_SCHEDULES',{account_id:a,script_name:'console'}),read('GET_ACCOUNT_BUILD_LIMITS',{account_id:a})]);
 const workers=unwrap(workersRaw),dbs=unwrap(dbRaw),deployment=unwrap(deployRaw),cron=unwrap(cronRaw),build=unwrap(buildRaw),d1Accounts=d1raw.data?.viewer?.accounts,days=Array.isArray(d1Accounts)&&d1Accounts.length===1?d1Accounts[0]?.d1AnalyticsAdaptiveGroups:null;
 if(!Array.isArray(days)||d1raw.errors?.length||!Array.isArray(workers)||!Array.isArray(dbs)||workersRaw.result_info?.total_count>workers.length||dbRaw.result_info?.total_count>dbs.length||dbs.length>10)throw Error('Incomplete Cloudflare inventory');
 const details=await Promise.all(dbs.map(d=>read('GET_D1_DATABASE',{account_id:a,database_id:d.uuid}).then(unwrap)));
 // Incomplete provider size observations must not be mistaken for zero or a partial total.
 const storageSizes=details.map(x=>Number.isSafeInteger(x?.file_size)?observedMetric(x.file_size):null);
 const storageTotal=storageSizes.every(x=>x!==null)?storageSizes.reduce((sum,n)=>sum+n,0):null;
 return {status:'ok',checkedAt:end,window:{start,end,todayUTC:today.slice(0,10)},workers:{count:workers.length,today:agg(daily[0]),last24h:agg(rolling[0]),hourly:hourly.map(x=>({time:x.dimensions.datetimeHour,...agg(x)})).sort((x,y)=>x.time.localeCompare(y.time)),outcomes:outcomes.map(x=>({status:x.dimensions.status,requests:observedMetric(x?.sum?.requests),errors:observedMetric(x?.sum?.errors)})),studio:agg(studio[0]),items:workers.map(x=>({name:x.name,createdAt:x.created_on,deployedAt:x.deployed_on,url:x.subdomain?.url,publicEndpoint:x.subdomain?.enabled,previewsEnabled:x.subdomain?.previews_enabled,observability:x.observability?.enabled}))},d1:{count:details.length,items:details.map((x,i)=>({name:x.name,createdAt:x.created_at,storageBytes:storageSizes[i],region:x.running_in_region,tables:Number.isInteger(x.num_tables)?x.num_tables:null})),days:days.map(x=>({date:x.dimensions.date,database:details.find(d=>d.uuid===x.dimensions.databaseId)?.name||'Unknown database',readQueries:observedMetric(x?.sum?.readQueries),writeQueries:observedMetric(x?.sum?.writeQueries),rowsRead:observedMetric(x?.sum?.rowsRead),rowsWritten:observedMetric(x?.sum?.rowsWritten),p90Ms:observedMetric(x?.quantiles?.queryBatchTimeMsP90)})),storageBytes:storageTotal},deployments:deployment.deployments.map(x=>({at:x.created_on,source:x.source,message:x.annotations?.['workers/message']||'Deployment',versions:x.versions.map(v=>({id:v.version_id.slice(0,8),percent:v.percentage}))})),cron:cron.schedules.map(x=>({schedule:x.cron,createdAt:x.created_on})),build:{has_reached_build_minutes_limit:build.has_reached_build_minutes_limit,build_minutes_refresh_on:build.build_minutes_refresh_on},limits:{basis:'Published Workers Free tier reference; billing plan not independently verified.',requestsDaily:100000,workers:100,d1ReadsDaily:5000000,d1WritesDaily:100000,d1StorageBytes:5000000000,d1Databases:10,d1SingleBytes:500000000,cronTriggers:5,cpuMs:10},sources:{provider:hasScopedCloudflareToken(env)?'Direct scoped metadata API':'Composio read-only tools',workers:'Cloudflare GraphQL Analytics API (adaptive sampling; rolling 24h and UTC day)',d1:'Cloudflare GraphQL D1 analytics and REST inventory',deployments:'Cloudflare Workers deployments and Cron REST APIs'}};
}
// All jobs for one source share the provider's retry horizon, including
// terminal rate-limit failures and signed GitHub webhook reads. Old v4
// terminal transient records lacked a horizon; give those a conservative
// half-hour cooldown, without pretending to know the provider's reset time.
export async function providerCooldown(db,source){
 if(!sources.includes(source))return null;
 const rows=(await db.prepare("SELECT status,updated,next_attempt FROM sync_inbox WHERE (id LIKE ? OR id LIKE ?) AND failure_kind='transient' AND status IN ('pending','failed') ORDER BY updated DESC LIMIT 40").bind('native:'+source+':%',source==='github'?'github:%':'').all()).results;
 const now=Date.now(),end=Math.max(now,...rows.map(r=>{
  const next=Date.parse(r.next_attempt||'');
  if(Number.isFinite(next))return next;
  const changed=Date.parse(r.updated||'');
  return r.status==='failed'&&Number.isFinite(changed)?changed+30*60000:now;
 }));
 return end>now?new Date(end).toISOString():null;
}
// The preflight lookups are advisory only: another cron/manual request may
// enqueue or defer the source between SELECT and INSERT. Keep the authoritative
// same-source and cooldown predicates in the actual D1 write transaction.
const NATIVE_INSERT_GUARD="NOT EXISTS(SELECT 1 FROM sync_inbox WHERE id LIKE ? AND status IN ('pending','processing')) AND NOT EXISTS(SELECT 1 FROM sync_inbox WHERE (id LIKE ? OR id LIKE ?) AND failure_kind='transient' AND status IN ('pending','failed') AND (julianday(next_attempt)>julianday('now') OR (status='failed' AND julianday(next_attempt) IS NULL AND julianday(updated,'+30 minutes')>julianday('now'))))";
export async function queueNative(env,requested=sources,slot=Math.floor(Date.now()/120000),monitorGrant=null){
 const out=[];for(const source of requested){if(!sources.includes(source))throw Error('Invalid sync source');if(!configured(env,source)){out.push({source,status:'needs_setup'});continue}
  const pattern='native:'+source+':%',webhook=source==='github'?'github:%':'';
  const until=await providerCooldown(env.DB,source);if(until){out.push({source,status:'deferred_backoff',nextAttempt:until});continue}
  const existing=await env.DB.prepare("SELECT id,status FROM sync_inbox WHERE id LIKE ? AND status IN ('pending','processing') ORDER BY created DESC LIMIT 1").bind(pattern).first();
  if(existing){out.push({source,status:existing.status});continue}
  const t=date(),id='native:'+source+':'+slot;
  if(monitorGrant&&!monitorGrant.actor&&source!=='cloudflare')throw Error('Monitor source not allowed');
  const grantGuard=monitorGrant?(monitorGrant.actor?technicalGuard(monitorGrant.actor,true):MONITOR_QUEUE_GUARD):null;
  const grantBindings=monitorGrant?(monitorGrant.actor?technicalBindings(monitorGrant.actor,monitorGrant.bounds()):monitorSessionBindings(monitorGrant.id,monitorGrant.bounds())):[];
  const result=await env.DB.prepare("INSERT OR IGNORE INTO sync_inbox(id,payload,status,created,updated) SELECT ?,?,'pending',?,? WHERE "+NATIVE_INSERT_GUARD+(grantGuard?' AND '+grantGuard:'')).bind(id,JSON.stringify({native:source}),t,t,pattern,pattern,webhook,...grantBindings).run();
  if(result.meta?.changes){out.push({source,status:'queued'});continue}
  // A rejected conditional write is not automatically an accepted duplicate.
  // Recheck permission before returning any fresh source state to a delegate.
  if(grantGuard&&!await env.DB.prepare('SELECT 1 WHERE '+grantGuard).bind(...grantBindings).first()){out.push({source,status:'not_queued'});continue}
  const cooled=await providerCooldown(env.DB,source);if(cooled){out.push({source,status:'deferred_backoff',nextAttempt:cooled});continue}
  const active=await env.DB.prepare("SELECT id,status FROM sync_inbox WHERE id LIKE ? AND status IN ('pending','processing') ORDER BY created DESC LIMIT 1").bind(pattern).first();
  if(active){out.push({source,status:active.status});continue}
  const duplicate=await env.DB.prepare("SELECT id FROM sync_inbox WHERE id=?").bind(id).first();
  out.push({source,status:duplicate?'already_requested':'not_queued'});
 }return out;
}
export async function nativeStatus(env,requested=sources){
 const status=[];
 for(const source of requested){if(!sources.includes(source))throw Error('Invalid sync source');const j=await env.DB.prepare("SELECT status,updated,result,next_attempt,attempts,failure_kind FROM sync_inbox WHERE id LIKE ? ORDER BY created DESC LIMIT 1").bind('native:'+source+':%').first();let r={};try{r=JSON.parse(j?.result||'{}')}catch{}
  const last=await env.DB.prepare("SELECT updated FROM sync_inbox WHERE id LIKE ? AND status='done' AND (CASE WHEN json_valid(result) THEN COALESCE(json_extract(result,'$.partial'),0) ELSE 0 END)=0 ORDER BY updated DESC LIMIT 1").bind('native:'+source+':%').first();
  const lastSuccessAt=last?.updated||null;
  status.push({source,configured:configured(env,source),status:!configured(env,source)?'needs_setup':j?.status||'not_yet_synced',updated:j?.updated||null,message:STR(r.message||r.error,220),lastSuccessAt,stale:!lastSuccessAt||Date.now()-Date.parse(lastSuccessAt)>70*60000,nextAttempt:j?.next_attempt||null,cooldownUntil:await providerCooldown(env.DB,source),failureKind:j?.failure_kind||null,attempts:j?.attempts||0,partial:!!r.partial});
 }return {sources:status,intervalMinutes:30};
}
