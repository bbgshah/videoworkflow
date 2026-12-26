import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{processInbox} from '../worker/index.js';
import pagesAlias from '../pages-alias/_worker.js';
const raw=new DatabaseSync(':memory:');for(const f of ['0000_studio.sql','0001_dynamic_drive_users.sql','0002_web_push.sql','0003_key_gate.sql','0004_sync_lock.sql','0005_drive_access.sql','0006_drive_onboarding.sql','0007_reliability.sql','0008_drive_key_rotation.sql','0010_project_mail.sql','0011_monitor_permissions.sql'])raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
let readBarrier=null,failMailInsert=false;
function pauseAfter(match){
 let signal,release;const reached=new Promise(r=>signal=r),resume=new Promise(r=>release=r);
 readBarrier={match,signal,resume};return {reached,release};
}
const DB={prepare(sql){const p=raw.prepare(sql);const bind=(...a)=>({first:async()=>{const result=p.get(...a);if(readBarrier?.match(sql)){const gate=readBarrier;readBarrier=null;gate.signal();await gate.resume}return result},all:async()=>{const results=p.all(...a);if(readBarrier?.match(sql)){const gate=readBarrier;readBarrier=null;gate.signal();await gate.resume}return {results}},run:async()=>{if(failMailInsert&&sql.includes("INSERT OR IGNORE INTO project_mail_events"))throw Error("synthetic journal failure");return {meta:p.run(...a)}}});return{bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{const r=[];for(const i of items)r.push(await i.run());raw.exec('COMMIT');return r}catch(e){raw.exec('ROLLBACK');throw e}}};
const env={DB}, base='https://pidailey.test';
const salt='synthetic-test-salt',proof=Buffer.alloc(32,7).toString('base64url'),invite=Buffer.alloc(32,8).toString('base64url');
const hash=async s=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex');
const call=(path,method='GET',data,head={})=>worker.fetch(new Request(base+path,{method,headers:{...(method==='POST'?{origin:base,'content-type':'application/json'}:{}),...head},body:data===undefined?undefined:JSON.stringify(data)}),env);
raw.prepare('INSERT INTO owner_key(id,salt,invite_hash,invite_expires) VALUES(1,?,?,?)').run(salt,await hash(invite),Math.floor(Date.now()/1000)+300);
assert((await(await call('/')).text()).includes('Ask Subhajit for an Encryption Key.'));
assert.equal((await call('/api/dashboard','GET',undefined,{'oai-authenticated-user-id':'owner'})).status,401);
assert.equal((await call('/api/dashboard','GET',undefined,{'cookie':'__Host-pidailey_key='+proof})).status,401);
assert.equal((await call('/api/sync','POST',{}, {'authorization':'Bearer secret'})).status,403);
assert.equal((await call('/auth/setup','POST',{proof,invite:proof})).status,403);
assert.equal((await call('/auth/setup','POST',{proof,invite},{origin:'https://evil.test'})).status,403);
const r=await call('/auth/setup','POST',{proof,invite});assert.equal(r.status,200);const cookie=r.headers.get('set-cookie').split(';')[0];assert(r.headers.get('set-cookie').includes('Secure; HttpOnly; SameSite=Strict'));
assert.equal((await call('/auth/setup','POST',{proof,invite})).status,403);
assert.equal((await call('/auth/unlock','POST',{proof:invite})).status,401);
assert.equal((await call('/auth/unlock','POST',{proof})).status,200);
assert.equal((await call('/','GET',undefined,{cookie})).status,200);
const js=await(await call('/key.js')).text();new Function(js);
// Redirect only the configured direct browser entry. The existing API, old
// cookie and both service-binding frontend hostnames remain independent.
const directHost='studio.synthetic.workers.dev',directBase='https://'+directHost,primary='https://pidailey.pages.dev',oldAlias='https://console.subhajits.pages.dev',canonicalConsole='https://console.pidailey.workers.dev';
const redirectEnv={...env,DIRECT_CONSOLE_BROWSER_HOST:directHost};
const direct=(path,method='GET',body,head={})=>worker.fetch(new Request(directBase+path,{method,headers:{...(method==='POST'?{origin:directBase,'content-type':'application/json'}:{}),...head},body:body===undefined?undefined:JSON.stringify(body)}),redirectEnv);
for(const [url,dest] of [
 ['/','/#'], ['/index.html','/#'], ['/unlock?key=fixture-secret#invite-secret','/#'],
 ['/stats?private=fixture-secret','/?view=cloudflare#'],
 ['/?app=pidailey&view=cloudflare&token=fixture-secret#invite-secret','/?app=pidailey&view=cloudflare#'],
 ['/?app=pidailey&view=api&token=fixture-secret#invite-secret','/?app=pidailey&view=api#'],
 ['/?view=api&view=evil','/#'], ['/stats?view=api','/?view=cloudflare#'],
 ['/?app=malicious&view=https://evil.test&return=//evil.test&module=gng-house','/#'],
 ['/?app=pidailey&app=pidailey&view=cloudflare&view=other','/#']
]){
 for(const method of ['GET','HEAD']){
  const response=await worker.fetch(new Request(directBase+url,{method,headers:{cookie,authorization:'Bearer '+proof,referer:'https://evil.test/'}}),{DIRECT_CONSOLE_BROWSER_HOST:directHost,DB:{prepare(){throw Error('Redirect must not read the database')}}});
  assert.equal(response.status,302);assert.equal(response.headers.get('location'),canonicalConsole+dest);assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(response.headers.get('referrer-policy'),'no-referrer');assert.equal(response.headers.get('set-cookie'),null);assert.equal(response.headers.get('access-control-allow-origin'),null);assert.equal(await response.text(),'');
 }
}
assert.equal((await worker.fetch(new Request(directBase+'/unlock'),env)).status,200,'Unset toggle preserves recovery lock entry');
for(const invalid of ['https://'+directHost,'*.workers.dev','pidailey.pages.dev',directHost+'/'])assert.equal((await worker.fetch(new Request(directBase+'/'),{...env,DIRECT_CONSOLE_BROWSER_HOST:invalid})).status,200);
assert.equal((await worker.fetch(new Request(oldAlias+'/'),redirectEnv)).status,200);
assert.equal((await worker.fetch(new Request(oldAlias+'/',{headers:{cookie}}),redirectEnv)).status,200);
const aliasEnv={CONSOLE:{fetch:req=>worker.fetch(req,redirectEnv)}};
assert.equal((await pagesAlias.fetch(new Request(primary+'/'),aliasEnv)).status,200);
assert.equal((await pagesAlias.fetch(new Request(primary+'/?app=pidailey',{headers:{cookie}}),aliasEnv)).status,200);
assert.equal((await pagesAlias.fetch(new Request(primary+'/api/dashboard',{headers:{cookie}}),aliasEnv)).status,200);
// Canonical Worker auth is same-origin host-only cookie. Neither retired
// Pages origin nor GitHub's legacy root has a cross-origin dashboard grant.
const canonical=(path,method='GET',body,head={})=>worker.fetch(new Request(canonicalConsole+path,{method,headers:{...(method==='POST'?{origin:canonicalConsole,'content-type':'application/json'}:{}),...head},body:body===undefined?undefined:JSON.stringify(body)}),{...env,DIRECT_CONSOLE_BROWSER_HOST:'console.pidailey.workers.dev'});
assert.equal((await canonical('/')).status,200,'Canonical UI must not redirect even with old flag');
assert.equal((await canonical('/unlock')).status,200);
assert.equal((await canonical('/api/dashboard')).status,401);
assert.equal((await canonical('/api/dashboard','GET',undefined,{cookie})).status,200);
assert.equal((await canonical('/auth/challenge')).status,200);
// Simulate a cross-site initial navigation where a Strict cookie was omitted,
// followed by a first-party same-origin resume POST with the same cookie.
const lockFirst=await canonical('/?app=pidailey&view=cloudflare','GET',undefined,{'sec-fetch-site':'cross-site'});
assert.equal(lockFirst.status,200);assert((await lockFirst.text()).includes('Ask Subhajit for an Encryption Key.'));
const beforeResume=raw.prepare('SELECT id,expires FROM owner_sessions ORDER BY id').all();
const resumed=await canonical('/auth/session','POST',undefined,{cookie});
assert.equal(resumed.status,204);assert.equal(await resumed.text(),'');assert.equal(resumed.headers.get('set-cookie'),null);assert.match(resumed.headers.get('cache-control'),/no-store/);
assert.deepEqual(raw.prepare('SELECT id,expires FROM owner_sessions ORDER BY id').all(),beforeResume);
assert.equal((await canonical('/?app=pidailey&view=cloudflare&_resume=1','GET',undefined,{cookie})).status,200);
assert.equal((await canonical('/auth/session','POST')).status,401);
assert.equal((await canonical('/auth/session','POST',undefined,{authorization:'Bearer '+proof})).status,401);
assert.equal((await canonical('/auth/session','POST',undefined,{cookie,origin:'https://evil.test'})).status,403);
assert.equal((await canonical('/auth/session','GET',undefined,{cookie})).status,403);
assert.equal((await canonical('/auth/session','POST',undefined,{cookie,origin:''})).status,403);
assert.equal((await call('/auth/session','POST',undefined,{cookie})).status,403);
const tempToken=Buffer.alloc(32,31).toString('base64url'),tempCookie='__Host-pidailey_key='+tempToken,tempId=await hash(tempToken),tempNow=Math.floor(Date.now()/1000);
raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(tempId,tempNow-1);
assert.equal((await canonical('/auth/session','POST',undefined,{cookie:tempCookie})).status,401);
raw.prepare('UPDATE owner_sessions SET expires=? WHERE id=?').run(tempNow+300,tempId);
assert.equal((await canonical('/auth/session','POST',undefined,{cookie:tempCookie})).status,204);
assert.equal((await canonical('/auth/lock','POST',undefined,{cookie:tempCookie})).status,200);
assert.equal((await canonical('/auth/session','POST',undefined,{cookie:tempCookie})).status,401);
assert.equal(raw.prepare('SELECT id FROM owner_sessions WHERE id=?').get(tempId),undefined);
console.log('PASS: Strict-cookie initial cross-site lock then first-party resume, empty response, unchanged session expiry/count, origin-bound and no bearer, expired/revoked sessions denied.');

for(const origin of [primary,oldAlias,'https://bbgshah.github.io']){
 const deniedGet=await canonical('/api/dashboard','GET',undefined,{origin,cookie});assert.equal(deniedGet.status,401);assert.equal(deniedGet.headers.get('access-control-allow-origin'),null);
 const deniedPost=await canonical('/auth/unlock','POST',{proof},{origin});assert.equal(deniedPost.status,403);
}
const ghOrigin='https://pidailey.github.io';
for(const [path,method,body] of [['/auth/challenge','GET'],['/auth/unlock','POST',{proof}],['/auth/drive-challenge','POST',{email:'fixture@example.test'}],['/api/dashboard','GET'],['/auth/remember','POST']]){
 const res=await canonical(path,method,body,{origin:ghOrigin,cookie,authorization:'Bearer '+proof});assert.equal(res.status,403,path);assert.equal(res.headers.get('access-control-allow-origin'),null);
}
const lockPreflight=await canonical('/auth/lock','OPTIONS',undefined,{origin:ghOrigin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization'});assert.equal(lockPreflight.status,204);assert.equal(lockPreflight.headers.get('access-control-allow-origin'),ghOrigin);assert.equal(lockPreflight.headers.get('access-control-allow-credentials'),null);
const dashboardPreflight=await canonical('/api/dashboard','OPTIONS',undefined,{origin:ghOrigin,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization'});assert.equal(dashboardPreflight.status,403);
const legacyToken=Buffer.alloc(32,42).toString('base64url'),legacyHash=await hash('pages:'+legacyToken);
raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(legacyHash,Math.floor(Date.now()/1000)+600);
const retired=await canonical('/auth/lock','POST',undefined,{origin:ghOrigin,authorization:'Bearer '+legacyToken});
assert.equal(retired.status,200);assert.equal(retired.headers.get('access-control-allow-origin'),ghOrigin);assert.equal(retired.headers.get('set-cookie'),null);
assert.equal(raw.prepare('SELECT id FROM owner_sessions WHERE id=?').get(legacyHash),undefined);
assert.equal((await canonical('/api/dashboard','GET',undefined,{cookie})).status,200,'Legacy retirement must not revoke the canonical cookie');
console.log('PASS: canonical Worker UI and owner cookie, no obsolete Pages/GitHub data or login CORS; exact legacy lock only.');

assert.equal((await direct('/auth/challenge')).status,200);
assert.equal((await direct('/key.js')).status,200);
assert.equal((await direct('/manifest.webmanifest')).status,200);
assert.equal((await direct('/sw.js')).status,200);
assert.equal((await direct('/api/dashboard')).status,401);
assert.equal((await direct('/api/dashboard','GET',undefined,{cookie})).status,200);
assert.equal((await direct('/auth/unlock','POST',{proof:invite})).status,401);
assert.equal((await direct('/api/sync','POST',{})).status,403);
assert.equal((await direct('/hooks/github','POST',{})).status,403);
assert.equal((await direct('/','POST',{})).status,401);
console.log('PASS: exact direct browser redirect only; query/fragment privacy, no-store, safe fallback, primary/old alias, recovery toggle and API/assets unaffected.');

const run={run:'example',topic:'test',format:'short',revision:1,steps:{'08-motion':{state:'done'},'09-render-qa':{state:'pending'}},approvals:{render:'pending'}}, roster=[{id:'googledrive_a',email:'example@example.test',label:'Example'}], data={runs:[run],roster,drives:[{...roster[0],files:[{name:'private report'}]}]};
const t=new Date().toISOString();raw.prepare("INSERT INTO sync_inbox(id,payload,created,updated) VALUES(?,?,?,?)").run('job',JSON.stringify(data),t,t);
await processInbox(env);assert.equal(raw.prepare("SELECT status FROM sync_inbox WHERE id='job'").get().status,'done');assert.equal(raw.prepare("SELECT payload FROM sync_inbox WHERE id='job'").get().payload,'{}');
const dash=await(await call('/api/dashboard?profile=googledrive_a','GET',undefined,{cookie})).json();assert.equal(dash.workspace.runs[0].revision,1);assert.equal(dash.drive.files[0].name,'private report');
const req={profile:'googledrive_a',run:'example',revision:1,kind:'render_backend',value:'colab',confirmed:true};
assert.equal((await call('/api/request','POST',req,{cookie,origin:'https://evil.test'})).status,403);
assert.equal((await call('/api/request','POST',req,{cookie})).status,200);
assert.equal((await call('/api/push/config','GET',undefined,{cookie})).status,200);
assert.equal((await call('/auth/lock','POST',undefined,{cookie})).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,{cookie})).status,401);

const pages='https://pidailey.github.io';
const originHead={origin:pages};
const preflight=await call('/api/request','OPTIONS',undefined,{...originHead,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'});assert.equal(preflight.status,204);assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),pages);assert.equal(preflight.headers.get('Access-Control-Allow-Credentials'),null);
assert.equal((await call('/api/sync','OPTIONS',undefined,{...originHead,'Access-Control-Request-Method':'POST'})).status,403);
assert.equal((await call('/auth/setup','POST',{proof,invite},originHead)).status,403);
const locked=await call('/api/dashboard','GET',undefined,originHead);assert.equal(locked.status,401);assert.equal(locked.headers.get('Access-Control-Allow-Origin'),pages);
const login=await call('/auth/unlock','POST',{proof},originHead);assert.equal(login.status,200);assert.equal(login.headers.get('set-cookie'),null);
const credentials=await login.json(),bearer=credentials.token;assert.equal(bearer.length,43);assert(credentials.expires>=Math.floor(Date.now()/1000)+29*86400);
const authorized={...originHead,authorization:'Bearer '+bearer};
const savedHash=await hash('pages:'+bearer),t0=Math.floor(Date.now()/1000);
raw.prepare('UPDATE owner_sessions SET expires=? WHERE id=?').run(t0+3600,savedHash);
const migrated=await call('/auth/remember','POST',undefined,authorized);
assert.equal(migrated.status,200);assert((await migrated.json()).expires>=t0+29*86400);
const savedExpiry=raw.prepare('SELECT expires FROM owner_sessions WHERE id=?').get(savedHash).expires;
assert.equal((await call('/auth/remember','POST',undefined,authorized)).status,200);
assert.equal(raw.prepare('SELECT expires FROM owner_sessions WHERE id=?').get(savedHash).expires,savedExpiry);
assert.equal((await call('/auth/remember','POST',undefined,originHead)).status,401);
assert.equal((await call('/auth/remember','POST',undefined,{...authorized,origin:'https://evil.test'})).status,403);
assert.equal((await call('/auth/remember','POST',undefined,{authorization:'Bearer '+bearer})).status,403);

assert.equal((await call('/api/dashboard','GET',undefined,authorized)).status,200);
// A released GitHub username must not retain any cross-origin login or
// credentialed API capability. Validate both existing credentials and preflight.
const oldOrigin='https://bbgshah.github.io',oldHeaders={origin:oldOrigin,authorization:'Bearer '+bearer};
for(const [path,method,body,expected] of [['/auth/challenge','GET',undefined,401],['/auth/unlock','POST',{proof},403],['/auth/drive-challenge','POST',{email:'fixture@example.test'},403],['/api/dashboard','GET',undefined,401],['/auth/remember','POST',undefined,403],['/auth/lock','POST',undefined,403],['/api/dashboard','OPTIONS',undefined,403]]){
 const rejected=await call(path,method,body,{...oldHeaders,...(method==='OPTIONS'?{'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization'}:{})});
 assert.equal(rejected.status,expected,path);assert.equal(rejected.headers.get('Access-Control-Allow-Origin'),null,path);assert.equal(rejected.headers.get('set-cookie'),null,path);
}
const oldCookieLogin=await call('/auth/unlock','POST',{proof});assert.equal(oldCookieLogin.status,200);
const validCookie=oldCookieLogin.headers.get('set-cookie').split(';')[0];
assert.equal((await call('/api/dashboard','GET',undefined,{cookie:validCookie})).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,{cookie:validCookie,origin:oldOrigin})).status,401);


const fakeStats={status:'ok',checkedAt:'2026-01-01T00:00:00Z',workers:{count:1}};
raw.prepare('INSERT INTO workspace(id,payload,updated) VALUES(?,?,?)').run('cloudflare_stats',JSON.stringify(fakeStats),fakeStats.checkedAt);
assert.equal((await call('/api/cloudflare-stats','GET',undefined,originHead)).status,401);
assert.equal((await call('/api/cloudflare-stats','GET',undefined,{origin:'https://evil.test',authorization:'Bearer '+bearer})).status,401);
const stats=await call('/api/cloudflare-stats','GET',undefined,authorized);assert.equal(stats.status,200);assert.deepEqual(await stats.json(),{...fakeStats,syncedAt:fakeStats.checkedAt,composioUsage:null});
// Optional verified dashboard observation: independent storage, bounded
// projection, explicit scope/time, no provider calls or browser writes.
const observeSql="INSERT INTO workspace(id,payload,updated) VALUES('composio_usage',?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated WHERE julianday(excluded.updated)>julianday(workspace.updated)";
const insertObservation=s=>raw.prepare(observeSql).run(JSON.stringify(s),s.observedAt);
const replaceObservation=(s,at=s?.observedAt)=>{raw.prepare("DELETE FROM workspace WHERE id='composio_usage'").run();raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('composio_usage',?,?)").run(typeof s==='string'?s:JSON.stringify(s),at)};
const observedAt=new Date().toISOString(),accountA={id:'account-1',observedAt,toolCallsTotal:123,toolCallsPeriod:'dashboard_total_period_unspecified',walletBalanceUsdCents:456,chargedLast30DaysUsdCents:0,quotaRemaining:999,email:'private@example.test',token:'secret-fixture',platform:{plan:'Hobby',monthlyToolCallLimit:789,last7DaysToolCalls:12,account:'private-fixture'},providerBreakdown:[{provider:'github',toolCalls:4,period:'last_7_days',private:'secret-fixture'}],toolBreakdown:[{provider:'github',tool:'GITHUB_GET_A_REPOSITORY',toolCalls:2,period:null,private:'secret-fixture'}],connectionBreakdown:[{provider:'googledrive',connectionAlias:'connection-1',toolCalls:7,period:null,email:'private@example.test'}]};
const observation={schema:2,source:'dashboard_observation',observedAt,accounts:[accountA],toolCallsTotal:999,rawIdentity:'private@example.test'};
assert.equal(insertObservation(observation).changes,1);
const older=new Date(Date.now()-60000).toISOString();
assert.equal(insertObservation({...observation,observedAt:older,accounts:[{...accountA,observedAt:older,walletBalanceUsdCents:999}]}).changes,0);
const accountProjection={id:'account-1',observedAt,stale:false,toolCallsTotal:123,toolCallsPeriod:'dashboard_total_period_unspecified',walletBalanceUsdCents:456,chargedLast30DaysUsdCents:0,quotaRemaining:null,providerBreakdown:[{provider:'github',toolCalls:4,period:'last_7_days'}],toolBreakdown:[{provider:'github',tool:'GITHUB_GET_A_REPOSITORY',toolCalls:2,period:null}],connectionBreakdown:[{provider:'googledrive',connectionAlias:'connection-1',toolCalls:7,period:null}],platform:{plan:'Hobby',monthlyToolCallLimit:789,last7DaysToolCalls:12}};
const projected={source:'dashboard_observation',observedAt,stale:false,accounts:[accountProjection]};
for(const read of [
 ()=>call('/api/cloudflare-stats','GET',undefined,authorized),
 ()=>call('/api/cloudflare-stats','GET',undefined,{cookie:validCookie}),
 ()=>pagesAlias.fetch(new Request(primary+'/api/cloudflare-stats',{headers:{cookie:validCookie}}),aliasEnv)
]){
 const res=await read();assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/no-store/);assert.deepEqual(await res.json(),{...fakeStats,syncedAt:fakeStats.checkedAt,composioUsage:projected});
}
for(const head of [originHead,{}, {origin:'https://evil.test',authorization:'Bearer '+bearer},{'oai-authenticated-user-id':'cloudflare-owner'}]){
 const deniedUsage=await call('/api/cloudflare-stats','GET',undefined,head);assert.equal(deniedUsage.status,401);assert(!JSON.stringify(await deniedUsage.json()).includes('walletBalanceUsdCents'));
}
assert.equal((await call('/api/cloudflare-stats','POST',observation,authorized)).status,403);
assert.equal((await call('/api/composio-usage','POST',observation,{cookie:validCookie})).status,404);
assert.deepEqual(JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='cloudflare_stats'").get().payload),fakeStats);
const readUsage=async()=> (await(await call('/api/cloudflare-stats','GET',undefined,authorized)).json()).composioUsage;
const oldObservedAt=new Date(Date.now()-25*3600000).toISOString();
const accountB={id:'account-2',observedAt:oldObservedAt,toolCallsTotal:17,toolCallsPeriod:'lifetime',walletBalanceUsdCents:0,chargedLast30DaysUsdCents:null};
const bProjection={...accountB,stale:true,quotaRemaining:null,providerBreakdown:null,toolBreakdown:null,connectionBreakdown:null};
replaceObservation({...observation,accounts:[accountA,accountB]});assert.deepEqual(await readUsage(),{...projected,stale:true,accounts:[accountProjection,bProjection]});
replaceObservation({...observation,observedAt:oldObservedAt,accounts:[{...accountA,observedAt:oldObservedAt}]});assert.deepEqual(await readUsage(),{...projected,observedAt:oldObservedAt,stale:true,accounts:[{...accountProjection,observedAt:oldObservedAt,stale:true}]});
replaceObservation({...observation,accounts:[{...accountA,toolCallsTotal:'123',toolCallsPeriod:'person@example.test',walletBalanceUsdCents:-1,chargedLast30DaysUsdCents:1e13,platform:{plan:'private-fixture',monthlyToolCallLimit:2,last7DaysToolCalls:2},providerBreakdown:[{provider:'unknown_provider',toolCalls:3}],toolBreakdown:[{provider:'github',tool:'SOME_PRIVATE_IDENTIFIER',toolCalls:2}],connectionBreakdown:[{provider:'googledrive',connectionAlias:'private@example.test',toolCalls:1}]}]});
assert.deepEqual(await readUsage(),{...projected,accounts:[{...Object.fromEntries(Object.entries(accountProjection).filter(([k])=>k!=='platform')),toolCallsTotal:null,toolCallsPeriod:null,walletBalanceUsdCents:null,chargedLast30DaysUsdCents:null,providerBreakdown:null,toolBreakdown:null,connectionBreakdown:null}]});
replaceObservation({...observation,accounts:[{...accountA,toolCallsPeriod:'private-email@example.test',walletBalanceUsdCents:0,platform:{plan:'Hobby',monthlyToolCallLimit:null,last7DaysToolCalls:-1},providerBreakdown:[{provider:'github',toolCalls:1},{provider:'github',toolCalls:2}],toolBreakdown:Array.from({length:21},(_,i)=>({provider:'github',tool:'GITHUB_TEST_'+i,toolCalls:1})),connectionBreakdown:[{provider:'github',connectionAlias:'connection-1',toolCalls:3},{provider:'github',connectionAlias:'connection-1',toolCalls:2}]}]});
const invalidFields=(await readUsage()).accounts[0];assert.equal(invalidFields.toolCallsPeriod,null);assert.equal(invalidFields.walletBalanceUsdCents,0);assert.deepEqual(invalidFields.platform,{plan:'Hobby',monthlyToolCallLimit:null,last7DaysToolCalls:null});assert.equal(invalidFields.providerBreakdown,null);assert.equal(invalidFields.toolBreakdown,null);assert.equal(invalidFields.connectionBreakdown,null);
const future=new Date(Date.now()+60000).toISOString();
for(const bad of [
 {...observation,source:'arbitrary'},{...observation,schema:1},{...observation,accounts:[]},
 {...observation,accounts:[accountA,{...accountA}]},{...observation,accounts:[{...accountA,id:'private@example.test'}]},
 {...observation,accounts:Array.from({length:21},(_,i)=>({...accountA,id:'account-'+(i+1)}))},
 {...observation,observedAt:'2026-02-30T12:00:00Z',accounts:[{...accountA,observedAt:'2026-02-30T12:00:00Z'}]},
 {...observation,observedAt:future,accounts:[{...accountA,observedAt:future}]},
 {...observation,accounts:[{...accountA,observedAt:older}]}
]){replaceObservation(bad);assert.equal(await readUsage(),null)}
replaceObservation(observation,new Date(Date.now()-60000).toISOString());assert.equal(await readUsage(),null);
replaceObservation('broken json',observedAt);assert.equal(await readUsage(),null);
replaceObservation({...observation,extra:'x'.repeat(17000)});assert.equal(await readUsage(),null);
replaceObservation(observation);
raw.prepare("DELETE FROM workspace WHERE id='cloudflare_stats'").run();
assert.deepEqual(await(await call('/api/cloudflare-stats','GET',undefined,authorized)).json(),{status:'pending',message:'Awaiting the first verified Cloudflare metrics snapshot.',composioUsage:projected});
raw.prepare('INSERT INTO workspace(id,payload,updated) VALUES(?,?,?)').run('cloudflare_stats',JSON.stringify(fakeStats),fakeStats.checkedAt);
assert.equal((await call('/auth/lock','POST',undefined,{cookie:validCookie})).status,200);
console.log('PASS: optional Composio dashboard observation owner-only, bounded, stale/unknown, separate from Cloudflare, no write/provider endpoint.');
assert((await(await call('/stats')).text()).includes('Ask Subhajit for an Encryption Key.'));

assert.equal((await call('/api/dashboard','GET',undefined,{origin:'https://evil.test',authorization:'Bearer '+bearer})).status,401);
assert.equal((await call('/api/dashboard','GET',undefined,{cookie:'__Host-pidailey_key='+bearer})).status,401);
assert.equal((await call('/api/request','POST',req,authorized)).status,200);
assert.equal((await call('/api/service/status','GET',undefined,authorized)).status,403);
assert.equal((await call('/api/sync','POST',data,authorized)).status,403);
assert.equal((await call('/auth/lock','POST',undefined,authorized)).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,authorized)).status,401);
assert.equal((await call('/auth/remember','POST',undefined,authorized)).status,401);
const expired=await call('/auth/unlock','POST',{proof},originHead),expiredToken=(await expired.json()).token;
const expiredHash=await hash('pages:'+expiredToken);
raw.prepare('UPDATE owner_sessions SET expires=? WHERE id=?').run(t0-1,expiredHash);
assert.equal((await call('/auth/remember','POST',undefined,{...originHead,authorization:'Bearer '+expiredToken})).status,401);
console.log('PASS: remembered device migration, 30-day expiry, daily renewal cap, cross-origin and revoked/expired rejection.');

console.log('PASS: exact Pages CORS, preflight, bearer isolated from cookies, no cross-origin service writes, auth revocation.');

const hookEnv={...env,GITHUB_WEBHOOK_SECRET:'test-only-secret-synthetic-123456789012345678'};
const event={repository:{full_name:'pidailey/videoworkflow',id:1510420184,owner:{id:316597086}},ref:'refs/heads/main',after:'a'.repeat(40),commits:[{modified:['runs/example/state.json','runs/example/artifacts.json','unrelated.md']}]};
const rawHook=JSON.stringify(event);
const hkey=await crypto.subtle.importKey('raw',new TextEncoder().encode(hookEnv.GITHUB_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
const sig='sha256='+Buffer.from(await crypto.subtle.sign('HMAC',hkey,new TextEncoder().encode(rawHook))).toString('hex');
const hook=(signature=sig)=>worker.fetch(new Request(base+'/hooks/github',{method:'POST',headers:{'X-Hub-Signature-256':signature,'X-GitHub-Event':'push','X-GitHub-Delivery':'00000000-1234-5678-9999-000000000000'},body:rawHook}),hookEnv);
assert.equal((await hook('sha256='+'0'.repeat(64))).status,403);
const ping=await worker.fetch(new Request(directBase+'/hooks/github',{method:'POST',headers:{'X-Hub-Signature-256':sig,'X-GitHub-Event':'ping'},body:rawHook}),{...hookEnv,DIRECT_CONSOLE_BROWSER_HOST:directHost});
assert.equal(ping.status,200);assert.deepEqual(await ping.json(),{ok:true});

async function rejectedHook(repository){const body=JSON.stringify({...event,repository});const signature='sha256='+Buffer.from(await crypto.subtle.sign('HMAC',hkey,new TextEncoder().encode(body))).toString('hex');return worker.fetch(new Request(base+'/hooks/github',{method:'POST',headers:{'X-Hub-Signature-256':signature,'X-GitHub-Event':'push','X-GitHub-Delivery':'00000000-1234-5678-9999-000000000001'},body}),hookEnv)}
for(const repo of [
 {...event.repository,full_name:'bbgshah/videoworkflow'},
 {...event.repository,full_name:'pidailey/other'},
 {...event.repository,id:1510420185},
 {...event.repository,id:'1510420184'},
 {...event.repository,owner:{id:316597087}},
 {...event.repository,owner:{id:'316597086'}},
 {full_name:event.repository.full_name,id:event.repository.id}
])assert.equal((await rejectedHook(repo)).status,403);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM sync_inbox WHERE id LIKE 'github:%'").get().n,0);

assert.equal((await hook()).status,202);assert.equal((await hook()).status,202);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM sync_inbox WHERE id LIKE 'github:%'").get().n,1);
const orig=globalThis.fetch;
globalThis.fetch=async(url,opts)=>{
 const u=new URL(url);assert.equal(opts.redirect,'error');
 if(u.hostname==='api.github.com'){assert(u.pathname.startsWith('/repos/pidailey/videoworkflow/'));
  const rt='b'.repeat(40),runs='c'.repeat(40);
  if(u.pathname.endsWith('/git/ref/heads/main'))return Response.json({ref:'refs/heads/main',object:{sha:event.after,type:'commit'}});
  if(u.pathname.endsWith('/git/commits/'+event.after))return Response.json({sha:event.after,tree:{sha:rt}});
  if(u.pathname.endsWith('/git/trees/'+rt))return Response.json({sha:rt,truncated:false,tree:[{type:'tree',mode:'040000',path:'runs',sha:runs}]});
  if(u.pathname.endsWith('/git/trees/'+runs))return Response.json({sha:runs,truncated:false,tree:[{type:'tree',mode:'040000',path:'example',sha:'d'.repeat(40)}]});
  throw Error('Unexpected GitHub request');
 }
 assert(url.startsWith('https://raw.githubusercontent.com/pidailey/videoworkflow/'+event.after+'/runs/example/'));return Response.json(url.endsWith('state.json')?{...run,revision:2,steps:{...run.steps,'09-render-qa':{state:'done'}}}:{artifacts:[]})
};
try{await processInbox(hookEnv)}finally{globalThis.fetch=orig}
assert.equal(raw.prepare("SELECT status FROM sync_inbox WHERE id LIKE 'github:%'").get().status,'done');
assert.equal(JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='workflow'").get().payload).runs[0].revision,2);
assert.equal(raw.prepare('SELECT expires FROM sync_lock WHERE id=1').get().expires,0);
console.log('PASS: signed GitHub push, forged signature rejection, deduplication, exact commit read and serial sync.');
// Drive email eligibility is deliberately binary, fresh, rate-limited, and
// does NOT authenticate, expose a roster or consume proof attempts.
raw.exec('DELETE FROM auth_rate');
const driveEmail='example@example.test',otherEmail='other@example.test',profileA='googledrive_a',profileB='googledrive_b';
raw.prepare('INSERT INTO drive_profiles(id,email,label,payload,updated,active) VALUES(?,?,?,?,?,1)').run(profileB,otherEmail,'Other',JSON.stringify({files:[{name:'other private report'}]}),t);
const challenge=email=>call('/auth/drive-challenge','POST',{email},originHead);
const disconnected=async r=>{assert.equal(r.status,403);assert.deepEqual(await r.json(),{error:'Email not connected with database',code:'drive_email_not_connected'});assert.equal(r.headers.get('set-cookie'),null)};
await disconnected(await challenge(driveEmail)); // Active, not yet registered.
await disconnected(await challenge('unknown@example.test'));
const saltA=await hash('Pidailey Drive key v1:'+driveEmail);
const cryptoNode=await import('node:crypto'),keyText='test-fixture-drive-key-not-a-real-secret',driveProof=cryptoNode.pbkdf2Sync(keyText,'Pidailey Studio key v1:'+saltA,600000,32,'sha256').toString('base64url');
raw.prepare('INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)').run(profileA,driveEmail,await hash(driveProof),'folder-a','key-a',t);
raw.prepare('INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)').run(profileB,otherEmail,await hash(proof),'folder-b','key-b',t);
const challengeA=await challenge('  EXAMPLE@Example.Test  ');
assert.equal(challengeA.status,200);assert.deepEqual(await challengeA.json(),{eligible:true,salt:saltA});assert.equal(challengeA.headers.get('set-cookie'),null);
const directChallenge=await call('/auth/drive-challenge','POST',{email:driveEmail});assert.equal(directChallenge.status,200);assert.deepEqual(await directChallenge.json(),{eligible:true,salt:saltA});
assert.equal((await call('/auth/drive-challenge','POST',{email:driveEmail},{origin:'https://evil.test'})).status,403);
raw.prepare('UPDATE drive_profiles SET active=0 WHERE id=?').run(profileA);await disconnected(await challenge(driveEmail));raw.prepare('UPDATE drive_profiles SET active=1 WHERE id=?').run(profileA);
raw.prepare('UPDATE drive_profiles SET email=? WHERE id=?').run(driveEmail,profileB);await disconnected(await challenge(driveEmail));raw.prepare('UPDATE drive_profiles SET email=? WHERE id=?').run(otherEmail,profileB);
raw.prepare('UPDATE drive_profiles SET email=? WHERE id=?').run('reassigned@example.test',profileA);await disconnected(await challenge(driveEmail));await disconnected(await challenge('reassigned@example.test'));raw.prepare('UPDATE drive_profiles SET email=? WHERE id=?').run(driveEmail,profileA);
// Eight eligibility attempts exhausted; existing proof budget untouched.
assert.equal((await challenge(driveEmail)).status,429);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM auth_rate WHERE id='global'").get().n,0);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_access_sessions').get().n,0);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM project_mail_events WHERE kind='drive_login'").get().n,0);
// Distinct IPs cannot bypass global challenge rate; no email in limiter keys.
raw.exec('DELETE FROM auth_rate');
for(let n=0;n<60;n++)assert.equal((await call('/auth/drive-challenge','POST',{email:driveEmail},{...originHead,'CF-Connecting-IP':'synthetic-ip-'+n})).status,200);
assert.equal((await call('/auth/drive-challenge','POST',{email:driveEmail},{...originHead,'CF-Connecting-IP':'synthetic-ip-60'})).status,429);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM auth_rate WHERE id='global'").get().n,0);
raw.exec('DELETE FROM auth_rate');
assert.equal((await call('/auth/drive-unlock','POST',{email:otherEmail,proof:driveProof},originHead)).status,401);
assert.equal((await call('/auth/drive-unlock','POST',{email:'unknown@example.test',proof:driveProof},originHead)).status,401);
assert.equal((await call('/auth/drive-unlock','POST',{email:driveEmail,proof:driveProof},{origin:'https://evil.test'})).status,403);
const dLogin=await call('/auth/drive-unlock','POST',{email:driveEmail.toUpperCase(),proof:driveProof},originHead);
assert.equal(dLogin.status,200);const dSession=await dLogin.json();assert.equal(dSession.access,'drive');
const dHead={...originHead,authorization:'Bearer '+dSession.token};
raw.prepare('UPDATE drive_profiles SET payload=? WHERE id=?').run(JSON.stringify({files:[{name:'private report'},{name:'key.txt'},{name:'key.subhajitkey'},{name:'auth.subhajitkey'},{name:'AUTH (1).SUBHAJITKEY'}]}),profileA);
const dDash=await(await call('/api/dashboard?profile='+profileB,'GET',undefined,dHead)).json();
assert.equal(dDash.access,'drive');assert.equal(dDash.account,profileA);assert.equal(dDash.profiles.length,1);assert.deepEqual(dDash.drive.files,[{name:'private report'}]);assert(!JSON.stringify(dDash).includes('other private report'));assert(!JSON.stringify(dDash).includes(otherEmail));assert(!JSON.stringify(dDash).includes(driveProof));assert(!('analytics' in dDash.workspace));
for(const [path,method,body] of [['/api/cloudflare-stats','GET'],['/api/native-sync','GET'],['/api/native-sync','POST',{source:'all'}],['/api/request','POST',req],['/api/push/config','GET']])assert.equal((await call(path,method,body,dHead)).status,403,path);
assert.equal((await call('/auth/remember','POST',undefined,dHead)).status,200);
for(const res of [await call('/api/cloudflare-stats','GET',undefined,dHead),await call('/api/cloudflare-stats','GET',undefined,{'cookie':'__Host-pidailey_drive='+dSession.token})]){assert([401,403].includes(res.status));assert(!JSON.stringify(await res.json()).includes('walletBalanceUsdCents'))}

raw.prepare('UPDATE drive_profiles SET active=0 WHERE id=?').run(profileA);
assert.equal((await call('/api/dashboard','GET',undefined,dHead)).status,401);
assert.equal((await call('/auth/drive-unlock','POST',{email:driveEmail,proof:driveProof},originHead)).status,401);
raw.prepare('UPDATE drive_profiles SET active=1,email=? WHERE id=?').run('changed@example.test',profileA);
assert.equal((await call('/api/dashboard','GET',undefined,dHead)).status,401);
raw.prepare('UPDATE drive_profiles SET email=? WHERE id=?').run(driveEmail,profileA);
raw.prepare('UPDATE drive_access_keys SET created=? WHERE profile=?').run('rotated',profileA);
assert.equal((await call('/api/dashboard','GET',undefined,dHead)).status,401);
const rotatedChallenge=await challenge(driveEmail);assert.equal(rotatedChallenge.status,200);assert.deepEqual(await rotatedChallenge.json(),{eligible:true,salt:saltA});
const directLogin=await call('/auth/drive-unlock','POST',{email:driveEmail,proof:driveProof});
assert.equal(directLogin.status,200);const dCookie=directLogin.headers.get('set-cookie').split(';')[0];assert(dCookie.startsWith('__Host-pidailey_drive='));const driveBeforeResume=raw.prepare('SELECT id,expires FROM drive_access_sessions ORDER BY id').all();assert.equal((await canonical('/auth/session','POST',undefined,{cookie:dCookie})).status,204);assert.deepEqual(raw.prepare('SELECT id,expires FROM drive_access_sessions ORDER BY id').all(),driveBeforeResume);
assert.equal((await call('/','GET',undefined,{cookie:dCookie})).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,{cookie:dCookie})).status,200);
for(const response of [await call('/api/cloudflare-stats','GET',undefined,{cookie:dCookie}),await pagesAlias.fetch(new Request(primary+'/api/cloudflare-stats',{headers:{cookie:dCookie}}),aliasEnv)]){assert.equal(response.status,403);assert(!JSON.stringify(await response.json()).includes('walletBalanceUsdCents'))}

assert.equal((await call('/api/request','POST',req,{cookie:dCookie})).status,403);
assert.equal((await call('/auth/lock','POST',undefined,{cookie:dCookie})).status,200);assert.equal((await canonical('/auth/session','POST',undefined,{cookie:dCookie})).status,401);
assert.equal((await call('/api/dashboard','GET',undefined,{cookie:dCookie})).status,401);
console.log('PASS: bounded binary Drive email eligibility, key proof, exact profile isolation, owner API denial, revoked identity and rotation, direct cookie and lock.');
raw.exec('DELETE FROM auth_rate');
for(let i=0;i<10;i++)await call('/auth/unlock','POST',{proof:invite});assert.equal((await call('/auth/unlock','POST',{proof})).status,429);
console.log('PASS: private key gate, setup single-use, rate limit, secure cookie, spoof rejection, cross-origin guard, unlock/lock, coordinator queue and private profile.');

// A login that read the old verifier before an owner-authorized key rotation
// must not insert a valid session after the rotation revoked old sessions.
// Race fixture uses real HTTP routes over the synthetic database only.
raw.exec('DELETE FROM auth_rate');
const ownerBefore=await call('/auth/unlock','POST',{proof},originHead),ownerBeforeToken=(await ownerBefore.json()).token;
const ownerBeforeHeaders={...originHead,authorization:'Bearer '+ownerBeforeToken};
const ownerRace=pauseAfter(sql=>sql.includes('FROM owner_key WHERE id=1')&&sql.includes('invite_hash')&&!sql.startsWith('UPDATE'));
const staleLogin=call('/auth/unlock','POST',{proof},originHead);
await ownerRace.reached;
const newProof=Buffer.alloc(32,12).toString('base64url'),newSalt='e'.repeat(64);
assert.equal((await call('/api/security/rotate-owner','POST',{confirmed:true,currentProof:proof,newProof,newSalt},ownerBeforeHeaders)).status,200);
ownerRace.release();
const stale=await staleLogin;assert.equal(stale.status,401,'Old proof was able to mint an owner session after rotation');
assert.equal(raw.prepare('SELECT COUNT(*) n FROM owner_sessions').get().n,0);
assert.equal((await call('/api/dashboard','GET',undefined,ownerBeforeHeaders)).status,401);
assert.equal((await call('/auth/unlock','POST',{proof},originHead)).status,401);
const after=await call('/auth/unlock','POST',{proof:newProof},originHead);assert.equal(after.status,200);
assert.equal((await call('/api/dashboard','GET',undefined,{...originHead,authorization:'Bearer '+(await after.json()).token})).status,200);
console.log('PASS: owner proof checked atomically at session issuance; key replacement cannot race old proof login.');

// A Drive profile's stable connector ID can be reassociated by a verified
// roster. An already authenticated stale request must not read new inventory.
raw.exec('DELETE FROM auth_rate');
const freshDrive=await call('/auth/drive-unlock','POST',{email:driveEmail,proof:driveProof},originHead);assert.equal(freshDrive.status,200);
const freshDriveHead={...originHead,authorization:'Bearer '+(await freshDrive.json()).token};
const driveRace=pauseAfter(sql=>sql.includes('FROM drive_access_sessions s JOIN drive_access_keys k')&&sql.includes('WHERE s.id=?'));
const staleDashboard=call('/api/dashboard','GET',undefined,freshDriveHead);
await driveRace.reached;
const {applyRoster}=await import('../worker/studio.js');
const changedIdentity={id:profileA,email:'new-identity@example.test',label:'New identity'};
await applyRoster(DB,{roster:[changedIdentity,{id:profileB,email:otherEmail,label:'Other'}],drives:[{...changedIdentity,files:[{name:'new identity private fixture'}]}]});
driveRace.release();
const staleDash=await staleDashboard;assert.equal(staleDash.status,401,'Stale profile session received the reassociated inventory');
assert(!(await staleDash.text()).includes('new identity private fixture'));
assert.equal((await call('/api/dashboard','GET',undefined,freshDriveHead)).status,401);
console.log('PASS: Drive dashboard revalidates exact active session and key generation atomically with inventory read.');

// Rotation/disconnection between a successful Drive proof read and issuance
// must reject the login rather than return a dead or stale credential.
await applyRoster(DB,{roster:[roster[0],{id:profileB,email:otherEmail,label:'Other'}],drives:[{...roster[0],files:[{name:'own inventory restored in fixture'}]}]});
raw.exec('DELETE FROM auth_rate');
const issuanceRace=pauseAfter(sql=>sql.includes('SELECT k.profile,k.email,k.verifier,k.created')&&sql.includes('WHERE k.email=?'));
const mailBeforeRace=raw.prepare("SELECT COUNT(*) n FROM project_mail_events WHERE kind='drive_login'").get().n;
const pendingDrive=call('/auth/drive-unlock','POST',{email:driveEmail,proof:driveProof});
await issuanceRace.reached;
const rotatedDriveProof=Buffer.alloc(32,15).toString('base64url');
raw.prepare('UPDATE drive_access_keys SET verifier=?,created=? WHERE profile=?').run(await hash(rotatedDriveProof),'fixture-new-generation',profileA);
raw.prepare('DELETE FROM drive_access_sessions WHERE profile=?').run(profileA);
issuanceRace.release();
const deniedDrive=await pendingDrive;assert.equal(deniedDrive.status,401);assert.equal(deniedDrive.headers.get('set-cookie'),null);assert.equal(raw.prepare("SELECT COUNT(*) n FROM project_mail_events WHERE kind='drive_login'").get().n,mailBeforeRace);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_access_sessions WHERE profile=?').get(profileA).n,0);
const newDrive=await call('/auth/drive-unlock','POST',{email:driveEmail,proof:rotatedDriveProof});assert.equal(newDrive.status,200);
const newCookie=newDrive.headers.get('set-cookie').split(';')[0];
assert.equal((await call('/api/dashboard','GET',undefined,{cookie:newCookie})).status,200);
const directRace=pauseAfter(sql=>sql.includes('FROM drive_access_sessions s JOIN drive_access_keys k')&&sql.includes('WHERE s.id=?'));
const pendingDirect=call('/api/dashboard','GET',undefined,{cookie:newCookie});
await directRace.reached;
assert.equal((await call('/auth/lock','POST',undefined,{cookie:newCookie})).status,200);
directRace.release();
assert.equal((await pendingDirect).status,401);
console.log('PASS: Drive issuance rejects stale proof after rotation; cookie dashboard rejects in-flight revoked session.');

// Drive access must not remain indefinitely valid while the authoritative
// connector roster cannot be checked. Staleness pauses access, not the
// existing registration or key; a verified subsequent roster resumes it.
raw.exec('DELETE FROM auth_rate');
const rosterLogin=await call('/auth/drive-unlock','POST',{email:driveEmail,proof:rotatedDriveProof},originHead);assert.equal(rosterLogin.status,200);
const rosterHead={...originHead,authorization:'Bearer '+(await rosterLogin.json()).token};
const ownerLive=await call('/auth/unlock','POST',{proof:newProof},originHead),ownerLiveHead={...originHead,authorization:'Bearer '+(await ownerLive.json()).token};
const staleAt=new Date(Date.now()-71*60000).toISOString();
raw.prepare("UPDATE workspace SET updated=? WHERE id='drive_roster'").run(staleAt);
let paused=await call('/api/dashboard','GET',undefined,rosterHead);
assert.equal(paused.status,503);assert.equal((await paused.json()).code,'drive_roster_stale');
assert.equal((await call('/auth/remember','POST',undefined,rosterHead)).status,503);
assert.equal((await call('/auth/drive-unlock','POST',{email:driveEmail,proof:rotatedDriveProof},originHead)).status,503);
assert.equal((await call('/auth/drive-unlock','POST',{email:'unknown@example.test',proof:rotatedDriveProof},originHead)).status,503);
for(const email of [driveEmail,'unknown@example.test']){const r=await challenge(email);assert.equal(r.status,503);assert.equal((await r.json()).code,'drive_roster_stale')}

assert.equal((await call('/api/dashboard','GET',undefined,ownerLiveHead)).status,200);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_access_keys WHERE profile=?').get(profileA).n,1);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_access_sessions WHERE profile=?').get(profileA).n,1);
await applyRoster(DB,{roster:[roster[0],{id:profileB,email:otherEmail,label:'Other'}],drives:[]});
assert.equal((await call('/api/dashboard','GET',undefined,rosterHead)).status,200);
assert.equal((await call('/auth/remember','POST',undefined,rosterHead)).status,200);
assert.equal((await challenge(driveEmail)).status,200);
await applyRoster(DB,{roster:[{id:profileB,email:otherEmail,label:'Other'}],drives:[]});
assert.equal((await call('/api/dashboard','GET',undefined,rosterHead)).status,401);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_access_sessions WHERE profile=?').get(profileA).n,0);
assert.equal(raw.prepare('SELECT active FROM drive_profiles WHERE id=?').get(profileA).active,0);
await disconnected(await challenge(driveEmail));
assert.deepEqual(JSON.parse(raw.prepare('SELECT payload FROM drive_profiles WHERE id=?').get(profileA).payload).files,[]);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_access_keys WHERE profile=?').get(profileA).n,1);
raw.prepare("DELETE FROM workspace WHERE id='drive_roster'").run();
for(const email of [driveEmail,'unknown@example.test']){const r=await challenge(email);assert.equal(r.status,503);assert.equal((await r.json()).code,'drive_roster_stale')}
console.log('PASS: stale authoritative roster pauses Drive access without deleting identity; fresh roster resumes and disconnect revokes immediately.');


// A successful explicit Drive-key unlock atomically queues a private notice.
// A restored session, owner key, failed proof or failed issuance never does.
await applyRoster(DB,{roster:[roster[0],{id:profileB,email:otherEmail,label:'Other'}],drives:[]});
raw.exec('DELETE FROM auth_rate');
const mailCount=()=>raw.prepare("SELECT COUNT(*) n FROM project_mail_events WHERE kind='drive_login'").get().n;
const initialMail=mailCount(),attemptId='a'.repeat(32);
assert.equal((await call('/auth/drive-unlock','POST',{email:driveEmail,proof:driveProof,attemptId},originHead)).status,401);
assert.equal(mailCount(),initialMail);
const previousSessions=raw.prepare('SELECT COUNT(*) n FROM drive_access_sessions').get().n;
failMailInsert=true;
assert.equal((await call('/auth/drive-unlock','POST',{email:driveEmail,proof:rotatedDriveProof,attemptId},originHead)).status,503);
failMailInsert=false;
assert.equal(mailCount(),initialMail);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_access_sessions').get().n,previousSessions);
const notified=await call('/auth/drive-unlock','POST',{email:driveEmail,proof:rotatedDriveProof,attemptId},originHead);
assert.equal(notified.status,200);const noticeToken=(await notified.json()).token,noticeHeaders={...originHead,authorization:'Bearer '+noticeToken};
assert.equal(mailCount(),initialMail+1);
const noticeEvent=raw.prepare("SELECT * FROM project_mail_events WHERE kind='drive_login' ORDER BY created DESC LIMIT 1").get();
assert.equal(noticeEvent.profile,profileA);assert.equal(noticeEvent.recipient,driveEmail);assert.equal(noticeEvent.status,'pending');assert.equal(noticeEvent.template_version,1);
assert.match(noticeEvent.event_key,/^pm-[a-f0-9]{24}$/);assert.equal(noticeEvent.message_id,null);
for(const secret of [noticeToken,rotatedDriveProof,attemptId,await hash('drive:pages:'+noticeToken)])assert(!JSON.stringify(noticeEvent).includes(secret));
assert.equal((await call('/auth/drive-unlock','POST',{email:driveEmail,proof:rotatedDriveProof,attemptId},originHead)).status,200);
assert.equal(mailCount(),initialMail+1);
assert.equal((await call('/auth/remember','POST',undefined,noticeHeaders)).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,noticeHeaders)).status,200);
assert.equal((await call('/auth/unlock','POST',{proof:newProof},originHead)).status,200);
assert.equal(mailCount(),initialMail+1);
raw.exec('DELETE FROM auth_rate');
const newNotice=await call('/auth/drive-unlock','POST',{email:driveEmail,proof:rotatedDriveProof,attemptId:'b'.repeat(32)});assert.equal(newNotice.status,200);
assert.equal(mailCount(),initialMail+2);
console.log('PASS: successful Drive session and durable notice atomic; retry deduped; no owner, failure, restore or refresh notice; no credentials retained.');
