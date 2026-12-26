import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker,{processInbox,githubSnapshot} from '../worker/index.js';
import {githubReconcile,driveReconcile,cloudflareReconcile,queueNative,nativeStatus} from '../worker/native-sync.js';
import {ingest} from '../worker/studio.js';
import {projectRunCreative} from '../worker/creative-projection.js';
import {projectCloudflare} from '../worker/monitor.js';
const raw=new DatabaseSync(':memory:');
for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
const DB={prepare(sql){const p=raw.prepare(sql);const bind=(...a)=>({first:async()=>p.get(...a),all:async()=>({results:p.all(...a)}),run:async()=>({meta:p.run(...a)})});return{bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{for(const i of items)await i.run();raw.exec('COMMIT')}catch(e){raw.exec('ROLLBACK');throw e}}};
const env={DB},data={run:'example',topic:'Test',format:'short',revision:1,steps:{'01-research':{state:'done'}},approvals:{topic:'approved'},artifacts:[]};
const profile={id:'googledrive_test',email:'one@example.test',label:'Test'};
await ingest(DB,{runs:[data],qa:{example:{verdict:'pass'}},roster:[profile],drives:[{...profile,files:[{id:'old',name:'Old inventory'}]}]},env);
const fake=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const sha='a'.repeat(40),rootTree='b'.repeat(40),runsTree='c'.repeat(40),runTree='d'.repeat(40);
let githubCalls=0;
const gh=async url=>{
 const u=new URL(url);githubCalls++;
 if(u.hostname==='api.github.com'){assert(u.pathname.startsWith('/repos/pidailey/videoworkflow/'));
  if(u.pathname.endsWith('/git/ref/heads/main'))return fake({ref:'refs/heads/main',object:{sha,type:'commit'}});
  if(u.pathname.endsWith('/git/commits/'+sha))return fake({sha,tree:{sha:rootTree}});
  if(u.pathname.endsWith('/git/trees/'+rootTree))return fake({sha:rootTree,truncated:false,tree:[{type:'tree',mode:'040000',path:'runs',sha:runsTree}]});
  if(u.pathname.endsWith('/git/trees/'+runsTree))return fake({sha:runsTree,truncated:false,tree:[{type:'tree',mode:'040000',path:'example',sha:runTree},{type:'blob',mode:'100644',path:'README.md',sha:'e'.repeat(40)}]});
  throw Error('Unexpected API path');
 }
 assert.equal(u.hostname,'raw.githubusercontent.com');assert(u.pathname.startsWith('/pidailey/videoworkflow/'));assert(u.pathname.includes('/'+sha+'/runs/example/'));
 if(u.pathname.endsWith('state.json'))return fake({...data,revision:2,minutes:8});
 return fake({artifacts:[]});
};
const snap=await githubReconcile(DB,githubSnapshot,gh);assert.equal(snap.runs[0].revision,2);assert.equal(snap.runs[0].minutes,8);assert.equal(githubCalls,6);
assert.equal(snap.nativeEvidence.schema,1);assert.equal(snap.nativeEvidence.runsTree,runsTree);assert.match(snap.nativeEvidence.projectionSha256,/^[a-f0-9]{64}$/);
assert.equal(snap.nativeEvidence.creativeProjection,1);
assert(!Object.hasOwn(snap.runs[0],'creative'));
const creative={mode:'saved',presets:{motion:'motion-0708975ed38fb9b0',style:'style-8eac53b09642abad'},captionPreset:'brand',palette:['#101010','#F0F0F0'],caption:null,beatSeconds:1.967,zoom:.0655,pan:[-.0361,-.0297],transitions:{jump:4,cut:20},composition:{edgeY:.5,edgeX:.4,edgeDensity:.03,saturation:.2,contrast:.4,luma:.5}};
const creativeState={...data,version:4,revision:2,creative,steps:{'05-reference':{state:'skipped'},'01-research':{state:'done',creative:{Gap:'Synthetic gap',Audience:'Synthetic audience'}}}};
const projected=projectRunCreative(creativeState);
assert.deepEqual(projected.creative.presets,{style:creative.presets.style,motion:creative.presets.motion});
assert.deepEqual(Object.keys(projected.creative.transitions),['cut','jump']);
assert.deepEqual(Object.keys(projected.steps['01-research'].creative),['Audience','Gap']);
assert.deepEqual(projectRunCreative(projected),projected);
assert.deepEqual(projectRunCreative({...data,version:4,creative:{mode:'reference'},steps:{'05-reference':{state:'pending'}}}).creative,{mode:'reference'});
const withState=state=>async(url,opts)=>url.endsWith('/state.json')?fake(state):gh(url,opts);
const authoritative=await githubReconcile(DB,githubSnapshot,withState(creativeState));
assert.deepEqual(authoritative.runs[0].creative,projected.creative);
const reordered={...creativeState,creative:Object.fromEntries(Object.entries(creative).reverse())};
const same=await githubReconcile(DB,githubSnapshot,withState(reordered));
assert.equal(same.nativeEvidence.projectionSha256,authoritative.nativeEvidence.projectionSha256);
for(const invalid of [
 {...creativeState,creative:{...creative,privateReference:'https://example.test/private'}},
 {...creativeState,creative:{...creative,presets:{...creative.presets,ownerKey:'fake'}}},
 {...creativeState,creative:{...creative,composition:{...creative.composition,secret:1}}},
 {...creativeState,creative:{...creative,caption:{baseline:.7,letterHeight:.03}}},
 {...creativeState,creative:{...creative,transitions:{cut:true}}},
 {...creativeState,creative:{mode:'reference'}},
 {...creativeState,format:'clip'},
 {...creativeState,steps:{'01-research':{state:'done',creative:{Private:'synthetic'}}}},
 {...creativeState,steps:{'01-research':{state:'done',creative:{Voice:'Wrong owner'}}}}
])await assert.rejects(githubReconcile(DB,githubSnapshot,withState(invalid)),/Invalid creative run projection/);

for(const malformed of [
 {sha:runsTree,truncated:true,tree:[]},{sha:'f'.repeat(40),truncated:false,tree:[]},
 {sha:runsTree,truncated:false,tree:[{type:'blob',mode:'120000',path:'link',sha:runTree}]},
 {sha:runsTree,truncated:false,tree:[{type:'commit',mode:'160000',path:'submodule',sha:runTree}]},
 {sha:runsTree,truncated:false,tree:[{type:'tree',mode:'040000',path:'example',sha:runTree},{type:'tree',mode:'040000',path:'example',sha:runTree}]}
])await assert.rejects(githubReconcile(DB,githubSnapshot,async(url,opts)=>url.endsWith('/git/trees/'+runsTree)?fake(malformed):gh(url,opts)));

await assert.rejects(githubReconcile(DB,githubSnapshot,async()=>fake({error:'unauthorized'},403)));
const reset=Math.ceil(Date.now()/1000)+3600;
await assert.rejects(githubReconcile(DB,githubSnapshot,async()=>new Response('{}',{status:429,headers:{'x-ratelimit-reset':String(reset)}})),e=>e.retryAfterMs>3590000);
// Immutable raw file reads share metadata rate-limit classification, deadline
// propagation, and timeout; the stricter original 500k file bound remains.
const rawFailure=(status,headers)=>async(url,opts)=>{
 if(url.endsWith('/artifacts.json')){
  assert.equal(opts.redirect,'error');assert.equal(opts.cache,'no-store');assert(opts.signal instanceof AbortSignal);
  return new Response('{}',{status,headers});
 }
 return gh(url,opts);
};
await assert.rejects(githubReconcile(DB,githubSnapshot,rawFailure(429,{'Retry-After':'3600'})),e=>e.message.includes('HTTP 429')&&e.retryAfterMs>=3600000);
await assert.rejects(githubReconcile(DB,githubSnapshot,rawFailure(403,{'x-ratelimit-remaining':'0','x-ratelimit-reset':String(Math.ceil(Date.now()/1000)+7200)})),e=>e.message.includes('HTTP 429')&&e.retryAfterMs>7190000);
await assert.rejects(githubReconcile(DB,githubSnapshot,rawFailure(403,{})),e=>e.message.includes('HTTP 403')&&!e.retryAfterMs);
await assert.rejects(githubReconcile(DB,githubSnapshot,rawFailure(403,{'Retry-After':'1800','x-ratelimit-remaining':'5'})),e=>e.message.includes('HTTP 429')&&e.retryAfterMs>=1800000);
await assert.rejects(githubReconcile(DB,githubSnapshot,async(url,opts)=>{
 if(url.endsWith('/state.json'))return new Response('{}',{status:429,headers:{'Retry-After':'180'}});
 if(url.endsWith('/artifacts.json')){await new Promise(r=>setTimeout(r,10));return new Response('{}',{status:429,headers:{'Retry-After':'7200'}})}
 return gh(url,opts);
}),e=>e.message.includes('HTTP 429')&&e.retryAfterMs>=7200000);
await assert.rejects(githubReconcile(DB,githubSnapshot,async(url,opts)=>{
 if(url.endsWith('/state.json'))return new Response('{}',{status:404});
 if(url.endsWith('/artifacts.json'))return new Response('{}',{status:429,headers:{'Retry-After':'3600'}});
 return gh(url,opts);
}),e=>e.message.includes('HTTP 429')&&e.retryAfterMs>=3600000);


await assert.rejects(githubReconcile(DB,githubSnapshot,async(url,opts)=>url.endsWith('/artifacts.json')?new Response(' '.repeat(500001)):gh(url,opts)),/exceeds safety limit/);
// Enforce the exact existing bound. A complete 15-run snapshot needs 34
// reads; 16 entries fail after only four metadata reads with no file reads.
let total=15,bulkCalls=0;
const bulk=async(url,opts)=>{
 const u=new URL(url);bulkCalls++;
 if(u.pathname.endsWith('/git/trees/'+runsTree))return fake({sha:runsTree,truncated:false,tree:Array.from({length:total},(_,i)=>({path:'test-'+i,type:'tree',mode:'040000',sha:runTree}))});
 if(u.hostname==='raw.githubusercontent.com'){assert(u.pathname.startsWith('/pidailey/videoworkflow/'));
  const run=u.pathname.split('/').at(-2);
  return fake(u.pathname.endsWith('state.json')?{...data,run,revision:1}:{artifacts:[]});
 }
 return gh(url,opts);
};
const full=await githubReconcile(DB,githubSnapshot,bulk);assert.equal(full.runs.length,15);assert.equal(bulkCalls,34);
total=16;bulkCalls=0;await assert.rejects(githubReconcile(DB,githubSnapshot,bulk),/too large/);assert.equal(bulkCalls,4);


const before=await nativeStatus(env);assert.equal(before.sources[1].status,'needs_setup');
const jobs=await queueNative(env,['github','drive','cloudflare'],123);
assert.deepEqual(jobs.map(x=>x.status),['queued','needs_setup','needs_setup']);assert.equal((await queueNative(env,['github'],123))[0].status,'pending');
const base='https://pidailey.test',origin='https://pidailey.github.io',proof=Buffer.alloc(32,7).toString('base64url');
const h=async s=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex');
raw.prepare('INSERT INTO owner_key(id,salt,verifier) VALUES(1,?,?)').run('test',await h(proof));
const req=(p,method='GET',body,headers={},ctx)=>worker.fetch(new Request(base+p,{method,headers:{origin,...headers,...(method==='POST'?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}),env,ctx);
assert.equal((await req('/api/native-sync')).status,401);
assert.equal((await req('/api/native-sync','POST',{source:'all'})).status,401);
const auth=await(await req('/auth/unlock','POST',{proof})).json();
const headers={authorization:'Bearer '+auth.token};
assert.equal((await req('/api/native-sync','POST',{source:'all',apiKey:'not allowed'},headers)).status,400);
assert.equal((await req('/api/native-sync','POST',{source:'arbitrary'},headers)).status,400);
assert.equal((await req('/api/native-sync','POST',{source:'all'},{...headers,origin:'https://evil.test'})).status,403);
assert.equal((await req('/api/native-sync','GET',null,headers)).status,200);
assert.equal((await req('/api/native-sync','POST',{source:'all'},headers)).status,202);
// Verify actual queue processing through the Worker entry point using fake provider.
const saved=globalThis.fetch;globalThis.fetch=gh;
try{await processInbox(env)}finally{globalThis.fetch=saved}
assert.equal(raw.prepare("SELECT status FROM sync_inbox WHERE id='native:github:123'").get().status,'done');
const legacyAt=new Date().toISOString();
raw.prepare("INSERT INTO sync_inbox(id,payload,status,created,updated,attempts,failure_kind) VALUES('native:github:legacy-terminal','{}','failed',?,?,3,'transient')").run(legacyAt,legacyAt);
let legacyCooldown=(await queueNative(env,['github'],124))[0];
assert.equal(legacyCooldown.status,'deferred_backoff');assert.equal(Date.parse(legacyCooldown.nextAttempt),Date.parse(legacyAt)+30*60000);
raw.prepare("DELETE FROM sync_inbox WHERE id='native:github:legacy-terminal'").run();

assert.equal(JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='workflow'").get().payload).runs[0].revision,2);
const obs=()=>JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='github_observation'").get().payload);
assert.deepEqual(obs().nativeEvidence,snap.nativeEvidence);
let calls=githubCalls;const cached=await githubReconcile(DB,githubSnapshot,gh);
assert.equal(githubCalls-calls,1);assert.equal(cached.runs[0].minutes,8);assert.deepEqual(cached.nativeEvidence,snap.nativeEvidence);
// A mismatched saved run revision cannot reuse the proof.
const oldObservation=obs(),oldMarker={...oldObservation,nativeEvidence:{...oldObservation.nativeEvidence}};
delete oldMarker.nativeEvidence.creativeProjection;
raw.prepare("UPDATE workspace SET payload=? WHERE id='github_observation'").run(JSON.stringify(oldMarker));
calls=githubCalls;const revalidated=await githubReconcile(DB,githubSnapshot,gh);assert.equal(githubCalls-calls,6);assert.equal(revalidated.nativeEvidence.creativeProjection,1);
const mismatch={...oldObservation,runs:[{run:'example',revision:1}]};
raw.prepare("UPDATE workspace SET payload=? WHERE id='github_observation'").run(JSON.stringify(mismatch));
calls=githubCalls;await githubReconcile(DB,githubSnapshot,gh);assert.equal(githubCalls-calls,6);
raw.prepare("UPDATE workspace SET payload=? WHERE id='github_observation'").run(JSON.stringify(oldObservation));
// Same run and revision but changed projection fails the content digest check.
const oldWorkflow=raw.prepare("SELECT payload FROM workspace WHERE id='workflow'").get().payload;
const changed=JSON.parse(oldWorkflow);changed.runs[0].topic='changed cache';
raw.prepare("UPDATE workspace SET payload=? WHERE id='workflow'").run(JSON.stringify(changed));
calls=githubCalls;const reread=await githubReconcile(DB,githubSnapshot,gh);assert.equal(githubCalls-calls,6);assert.equal(reread.runs[0].topic,data.topic);
raw.prepare("UPDATE workspace SET payload=? WHERE id='workflow'").run(oldWorkflow);

// A previous release's same-HEAD snapshot may omit the newly supported field.
// A freshly stamped complete coordinator projection upgrades once, then the
// existing same-HEAD immutability guard rejects replacement-by-different-data.
const preservedObs=obs(),preservedWorkflow=raw.prepare("SELECT payload,updated FROM workspace WHERE id='workflow'").get();
const legacyObs={...preservedObs,nativeEvidence:{...preservedObs.nativeEvidence}};
delete legacyObs.creativeProjection;delete legacyObs.nativeEvidence.creativeProjection;
raw.prepare("UPDATE workspace SET payload=? WHERE id='github_observation'").run(JSON.stringify(legacyObs));
const ingestCreative=async(id,runs)=>{
 const at=new Date().toISOString();
 raw.prepare("INSERT INTO sync_inbox(id,payload,status,created,updated) VALUES(?,?,'pending',?,?)").run(id,JSON.stringify({githubHead:sha,observedAt:at,runs,qa:{},syncNote:'synthetic creative projection'}),at,at);
 await processInbox(env);
 return raw.prepare('SELECT status FROM sync_inbox WHERE id=?').get(id).status;
};
assert.equal(await ingestCreative('coord-creative-upgrade',[authoritative.runs[0]]),'done');
const upgrade=JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='workflow'").get().payload);
assert.deepEqual(upgrade.runs[0].creative,projected.creative);
assert.equal(obs().creativeProjection,1);assert(!obs().nativeEvidence);
assert.equal(await ingestCreative('coord-creative-change',[{...authoritative.runs[0],creative:{...projected.creative,palette:['#111111','#EEEEEE']}}]),'done');
assert.deepEqual(JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='workflow'").get().payload).runs[0].creative,projected.creative);
assert.equal(await ingestCreative('coord-creative-private',[{...authoritative.runs[0],creative:{...projected.creative,privateReference:'synthetic'}}]),'failed');
assert.deepEqual(JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='workflow'").get().payload).runs[0].creative,projected.creative);
raw.prepare("UPDATE workspace SET payload=?,updated=? WHERE id='workflow'").run(preservedWorkflow.payload,preservedWorkflow.updated);
raw.prepare("UPDATE workspace SET payload=? WHERE id='github_observation'").run(JSON.stringify(preservedObs));


// Owner-scoped credentials are needed, no secret can be set through the UI.
const privateEnv={DB,COMPOSIO_API_KEY:'test-credential-not-a-real-secret',COMPOSIO_USER_ID:'verified-owner',CLOUDFLARE_ACCOUNT_ID:'1'.repeat(32),CLOUDFLARE_CONNECTION_ID:'cloudflare_test'};
raw.prepare('INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)').run(profile.id,profile.email,'fixture-verifier','root-test','key-test','2026-01-01');
raw.prepare("INSERT INTO managed_drive_run_folders(profile,run,folder_id,root_id,status,created,updated) VALUES(?,?,?,?,'active',?,?)").run(profile.id,'example','folder','root-test','2026-01-01','2026-01-01');
const account=(toolkit,id,word_id,alias)=>({id,word_id,alias,user_id:'verified-owner',status:'ACTIVE',toolkit:{slug:toolkit}});
let missingIdentity=false,wrongOwner=false,driveFailed=false,sharedRoot=false,seen=[];
const composio=async(url,opts)=>{
 const u=new URL(url);assert.equal(u.origin,'https://backend.composio.dev');assert.equal(opts.headers['x-api-key'],privateEnv.COMPOSIO_API_KEY);
 if(u.pathname.endsWith('/connected_accounts')){
  assert.equal(u.searchParams.get('user_ids'),'verified-owner');
  const toolkit=u.searchParams.get('toolkit_slugs');
  if(toolkit==='cloudflare')return fake({items:[account('cloudflare','ca_cf','cloudflare_test','Cloudflare')],next_cursor:null});
  if(wrongOwner)return fake({items:[{...account('googledrive','ca_test','googledrive_test','Test'),user_id:'other'}]});
  return fake({items:missingIdentity?[]:[account('googledrive','ca_test','googledrive_test','Test')],next_cursor:null});
 }
 const tool=u.pathname.split('/').at(-1),payload=JSON.parse(opts.body);seen.push(tool);
 assert.equal(payload.user_id,'verified-owner');
 assert.equal(payload.connected_account_id,tool.startsWith('CLOUDFLARE')?'ca_cf':'ca_test');
 const args=payload.arguments,ok=data=>fake({successful:true,data});
 if(tool==='GOOGLEDRIVE_GET_ABOUT')return ok({user:{emailAddress:'one@example.test'}});
 if(tool==='GOOGLEDRIVE_GET_FILE_METADATA'){assert.equal(args.fileId,'root-test');return ok({id:'root-test',name:'subhajit-workflow',mimeType:'application/vnd.google-apps.folder',ownedByMe:true,shared:sharedRoot,trashed:false})}
 if(tool==='GOOGLEDRIVE_LIST_PERMISSIONS'){assert.equal(args.fileId,'root-test');return ok({permissions:[{id:'test-owner',type:'user',role:'owner',emailAddress:'one@example.test'}]})}
 if(tool==='GOOGLEDRIVE_FIND_FILE'){
  if(driveFailed)return fake({error:'unavailable'},503);
  if(args.q.includes("'root-test' in parents"))return ok({files:[{id:'folder',name:'example',parents:['root-test'],mimeType:'application/vnd.google-apps.folder'}]});
  assert(args.q.includes("'folder' in parents"));return ok({files:[{id:'file',name:'Artifact',parents:['folder'],webViewLink:'https://drive.google.com/file/d/file/view'}, {id:'key-ignored',name:'key.txt',parents:['folder']},{id:'previous-key-ignored',name:'key.subhajitkey',parents:['folder']},{id:'new-key-ignored',name:'auth.subhajitkey',parents:['folder']},{id:'duplicate-key-ignored',name:'AUTH (1).SUBHAJITKEY',parents:['folder']}]});
 }
 const rest=result=>ok({success:true,result});
 if(tool==='CLOUDFLARE_QUERY_GRAPHQL_ANALYTICS'){if(args.query.includes('scriptName:'))assert(args.query.includes('scriptName:"console"'));
  if(args.query.includes('d1Analytics'))return ok(d1Payload());
  return ok({errors:null,data:{viewer:{accounts:[{workersInvocationsAdaptive:workerGroups??[{sum:{requests:10,errors:0,subrequests:1},quantiles:{cpuTimeP50:1000,cpuTimeP99:2000},dimensions:{datetimeHour:'2026-12-25T00:00:00Z',status:'success'}}]}]}}});
 }
 if(tool==='CLOUDFLARE_LIST_WORKERS')return rest([{name:'console',subdomain:{}}]);
 if(tool==='CLOUDFLARE_LIST_D1_DATABASES')return rest(d1Sizes.map((_,i)=>({uuid:'db'+i})));
 if(tool==='CLOUDFLARE_GET_D1_DATABASE')return rest({uuid:args.database_id,name:'DB',file_size:d1Sizes[Number(args.database_id.slice(2))],num_tables:12,running_in_region:'APAC'});
 if(tool==='CLOUDFLARE_LIST_WORKER_DEPLOYMENTS'){assert.equal(args.script_name,'console');return rest({deployments:[]})}
 if(tool==='CLOUDFLARE_MANAGE_WORKER_SCHEDULES'){assert.equal(args.script_name,'console');assert(!('schedules' in args));return rest({schedules:[{cron:'*/2 * * * *'}]})}
 if(tool==='CLOUDFLARE_GET_ACCOUNT_BUILD_LIMITS')return rest({has_reached_build_minutes_limit:false});
 throw Error('Unexpected tool '+tool);
};
let workerGroups;
let d1Sizes=[147456],d1Days=[],d1AccountsOverride=null;
const d1Payload=()=>({errors:null,data:{viewer:{accounts:d1AccountsOverride??[{d1AnalyticsAdaptiveGroups:d1Days}]}}});
const d=await driveReconcile(privateEnv,[data],composio);assert.equal(d.roster.length,1);assert.equal(d.drives[0].files.length,2);
sharedRoot=true;const shared=await driveReconcile(privateEnv,[data],composio);assert.equal(shared.failed,1);assert.equal(shared.drives.length,0);sharedRoot=false;
driveFailed=true;const partial=await driveReconcile(privateEnv,[data],composio);assert.equal(partial.roster.length,1);assert.equal(partial.drives.length,0);assert.equal(partial.failed,1);
wrongOwner=true;await assert.rejects(driveReconcile(privateEnv,[data],composio),/unexpected account scope/);wrongOwner=false;
missingIdentity=true;const empty=await driveReconcile(privateEnv,[data],composio);assert.equal(empty.roster.length,0);
const cf=await cloudflareReconcile(privateEnv,composio);assert.equal(cf.workers.last24h.requests,10);assert.equal(cf.workers.last24h.cpuP99Ms,2);assert.equal(cf.d1.items[0].tables,12);
assert(!JSON.stringify(cf).includes(privateEnv.COMPOSIO_API_KEY));assert(!JSON.stringify(d).includes(privateEnv.COMPOSIO_API_KEY));
// Dedicated direct token uses only provider metadata GET endpoints + read-only GraphQL.
const accountId='2'.repeat(32),dbId='12345678-0000-0000-0000-000000000000',directEnv={DB,CLOUDFLARE_READ_TOKEN:'test-metadata-only-token-not-real',CLOUDFLARE_ACCOUNT_ID:accountId},paths=[];
const direct=async(url,opts)=>{
 const u=new URL(url),root='/client/v4/accounts/'+accountId;
 assert.equal(u.origin,'https://api.cloudflare.com');assert.equal(opts.headers.Authorization,'Bearer '+directEnv.CLOUDFLARE_READ_TOKEN);paths.push(u.pathname);
 const rest=result=>fake({success:true,result});
 if(u.pathname==='/client/v4/graphql'){
  assert.equal(opts.method,'POST');const {query,variables}=JSON.parse(opts.body);assert.equal(variables.a,accountId);assert(query.startsWith('query '));if(query.includes('scriptName:'))assert(query.includes('scriptName:"console"'));
  if(query.includes('d1Analytics'))return fake(d1Payload());
  return fake({errors:null,data:{viewer:{accounts:[{workersInvocationsAdaptive:workerGroups??[{sum:{requests:25,errors:1,subrequests:2},quantiles:{cpuTimeP50:3000,cpuTimeP99:5000},dimensions:{datetimeHour:'2026-12-25T00:00:00Z',status:'success'}}]}]}}});
 }
 assert.equal(opts.method,'GET');assert(!opts.body);assert(u.pathname.startsWith(root+'/'));
 if(u.pathname===root+'/workers/workers')return rest([{name:'console',subdomain:{}}]);
 const ids=d1Sizes.map((_,i)=>dbId.slice(0,-2)+String(i).padStart(2,'0'));
 if(u.pathname===root+'/d1/database')return rest(ids.map(uuid=>({uuid})));
 if(ids.some(id=>u.pathname===root+'/d1/database/'+id)){const id=u.pathname.split('/').at(-1);return rest({uuid:id,name:'DB',file_size:d1Sizes[ids.indexOf(id)],running_in_region:'APAC'})}
 if(u.pathname===root+'/workers/scripts/console/deployments')return rest({deployments:[]});
 if(u.pathname===root+'/workers/scripts/console/schedules')return rest({schedules:[{cron:'*/2 * * * *'}]});
 if(u.pathname===root+'/builds/account/limits')return rest({has_reached_build_minutes_limit:false});
 throw Error('Unrecognized metadata endpoint '+u.pathname);
};
const directStatus=await nativeStatus(directEnv);
assert.equal(directStatus.sources[1].status,'needs_setup');assert.equal(directStatus.sources[2].configured,true);
const directStats=await cloudflareReconcile(directEnv,direct);
assert.equal(directStats.workers.last24h.requests,25);assert.equal(directStats.d1.items[0].tables,null);assert.equal(directStats.sources.provider,'Direct scoped metadata API');
assert(!JSON.stringify(directStats).includes(directEnv.CLOUDFLARE_READ_TOKEN));
assert(paths.every(x=>!x.endsWith('/query')&&!x.includes('/secrets')));
const missing={requests:null,errors:null,subrequests:null,cpuP50Ms:null,cpuP99Ms:null};
const knownZero={requests:0,errors:0,subrequests:0,cpuP50Ms:0,cpuP99Ms:0};
const mixed={requests:0,errors:null,subrequests:null,cpuP50Ms:0,cpuP99Ms:null};
for(const [groups,expected] of [
 [[],missing],
 [[{sum:{requests:0,errors:0,subrequests:0},quantiles:{cpuTimeP50:0,cpuTimeP99:0},dimensions:{datetimeHour:'2026-12-25T00:00:00Z',status:'success'}}],knownZero],
 [[{sum:{requests:0,errors:'0',subrequests:-1},quantiles:{cpuTimeP50:0,cpuTimeP99:'12'},dimensions:{datetimeHour:'2026-12-25T00:00:00Z',status:'success'}}],mixed],
 [[{dimensions:{datetimeHour:'2026-12-25T00:00:00Z',status:'success'}}],missing],
]){
 workerGroups=groups;
 for(const [sourceEnv,fetcher,provider] of [[directEnv,direct,'Direct scoped metadata API'],[privateEnv,composio,'Composio read-only tools']]){
  const observation=await cloudflareReconcile(sourceEnv,fetcher);
  assert.equal(observation.sources.provider,provider);
  for(const scope of ['today','last24h','studio'])assert.deepEqual(observation.workers[scope],expected);
  assert.equal(observation.workers.hourly.length,groups.length);
  assert.equal(observation.workers.outcomes.length,groups.length);
  if(groups.length){
   const {time,...point}=observation.workers.hourly[0];assert.deepEqual(point,expected);
   assert.deepEqual(observation.workers.outcomes[0],{status:'success',requests:expected.requests,errors:expected.errors})
  }
  const projected=projectCloudflare({payload:JSON.stringify(observation),updated:observation.checkedAt});
  for(const scope of ['today','last24h','studio'])assert.deepEqual(projected.workers[scope],expected);
  assert.equal(projected.sources.provider,provider);
 }
}
workerGroups=undefined;
console.log('PASS: Cloudflare direct and Composio fallback missing/invalid groups stay unknown, measured zero preserved in shared projection; no invented traffic.');
// Missing or malformed D1 sizes cannot be silently added as zero/offsets.
for(const [sizes,want,items] of [[[0],0,[0]],[[147456,2],147458,[147456,2]],[[147456,null],null,[147456,null]],[[147456,undefined],null,[147456,null]],[[147456,-1],null,[147456,null]],[[147456,'2'],null,[147456,null]],[[],0,[]]]){
 d1Sizes=sizes;
 for(const [sourceEnv,fetcher] of [[directEnv,direct],[privateEnv,composio]]){
  const observation=await cloudflareReconcile(sourceEnv,fetcher);
  assert.equal(observation.d1.storageBytes,want);assert.deepEqual(observation.d1.items.map(x=>x.storageBytes),items);
  const projected=projectCloudflare({payload:JSON.stringify(observation),updated:observation.checkedAt});assert.equal(projected.d1.storageBytes,want);assert.deepEqual(projected.d1.items.map(x=>x.storageBytes),items);
 }
}
d1Sizes=[147456];d1Days=[{dimensions:{date:'2026-12-25',databaseId:'db0'},sum:{readQueries:0,writeQueries:'3',rowsRead:-1,rowsWritten:4,unexpected:7},quantiles:{queryBatchTimeMsP90:'9'}}];
for(const [sourceEnv,fetcher] of [[directEnv,direct],[privateEnv,composio]]){
 const observation=await cloudflareReconcile(sourceEnv,fetcher),{date,database,...metrics}=observation.d1.days[0];
 assert.deepEqual(metrics,{readQueries:0,writeQueries:null,rowsRead:null,rowsWritten:4,p90Ms:null});
 d1AccountsOverride=[{d1AnalyticsAdaptiveGroups:[]},{d1AnalyticsAdaptiveGroups:[]}];
 await assert.rejects(cloudflareReconcile(sourceEnv,fetcher),/Incomplete Cloudflare inventory/);d1AccountsOverride=null;
}
d1Days=[];console.log('PASS: D1 missing or invalid sizes remain unknown, true zero retained, numeric metrics bounded and ambiguous GraphQL account rejected.');

await assert.rejects(cloudflareReconcile(directEnv,async()=>fake({error:'denied'},403)),/Provider returned HTTP 403/);

console.log('PASS: native GitHub exact commit, independent queue, owner-only routes, source-specific setup gating, owner-scoped Drive reconciliation, partial retention, provider metrics normalization and secret isolation.');
