import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../worker/index.js';
import {applyRoster,driveRosterBounds as studioBounds} from '../worker/studio.js';
import {driveRosterBounds} from '../worker/monitor.js';
assert.equal(studioBounds,driveRosterBounds);
const instant=Date.parse('2026-12-26T12:00:00Z');
assert.deepEqual(driveRosterBounds(instant),['2026-12-26T10:50:00.000Z','2026-12-26T12:00:05.000Z']);
const raw=new DatabaseSync(':memory:');
for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
let beforeRun=null,beforeRead=null;
const DB={prepare(sql){const p=raw.prepare(sql),bind=(...a)=>({first:async()=>{const result=p.get(...a);if(beforeRead)await beforeRead(sql);return result},all:async()=>({results:p.all(...a)}),run:async()=>{if(beforeRun)await beforeRun(sql);return {meta:p.run(...a)}}});return {bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{const out=[];for(const i of items)out.push(await i.run());raw.exec('COMMIT');return out}catch(e){raw.exec('ROLLBACK');throw e}}};
const base='https://console.pidailey.workers.dev',env={DB,CLOUDFLARE_ACCOUNT_ID:'1'.repeat(32),CLOUDFLARE_READ_TOKEN:'synthetic-metadata-only-token-not-real'};
const hash=async x=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))).toString('hex');
const now=()=>new Date().toISOString(),epoch=()=>Math.floor(Date.now()/1000);
const hashProof=async n=>{const proof=Buffer.alloc(32,n).toString('base64url');return {proof,hash:await hash(proof)}};
const ownerToken=Buffer.alloc(32,51).toString('base64url'),ownerId=await hash(ownerToken),ownerCookie='__Host-pidailey_key='+ownerToken;
raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(ownerId,epoch()+86400);
const A={id:'googledrive_fixture_a',email:'a@example.test',label:'Fixture A'},B={id:'googledrive_fixture_b',email:'b@example.test',label:'Fixture B'},C={id:'googledrive_fixture_new',email:'new@example.test',label:'Fixture C'};
const roster=[A,B,C],keys=new Map();
await applyRoster(DB,{roster,drives:[]});
for(const [i,p] of roster.entries()){
 const k=await hashProof(i+1),created='fixture-generation-'+i;
 keys.set(p.id,{...k,created});raw.prepare('INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)').run(p.id,p.email,k.hash,'folder-fixture','key-fixture',created)
}
const call=(path,method='GET',data,cookie=null,head={})=>worker.fetch(new Request(base+path,{method,headers:{...(method==='POST'?{origin:base,'content-type':'application/json'}:{}),...(cookie?{cookie}:{}),...head},body:data===undefined?undefined:JSON.stringify(data)}),env);
const login=async p=>{const res=await call('/auth/drive-unlock','POST',{email:p.email,proof:keys.get(p.id).proof});assert.equal(res.status,200);return res.headers.get('set-cookie').split(';')[0]};
const rows=async()=>{const res=await call('/api/monitor-permissions','GET',undefined,ownerCookie);assert.equal(res.status,200);return (await res.json()).permissions};
const set=async(profile,mode,revision=null)=>call('/api/monitor-permissions','POST',{profile,mode,revision:revision??(await rows()).find(x=>x.profile===profile).revision,confirmed:true},ownerCookie);
const count=()=>raw.prepare("SELECT COUNT(*) n FROM sync_inbox WHERE id LIKE 'native:%'").get().n;
const read=async cookie=>call('/api/cloudflare-stats','GET',undefined,cookie);
const cloudSync=cookie=>call('/api/native-sync','POST',{source:'cloudflare'},cookie);
const view=async cookie=>{const res=await call('/api/dashboard','GET',undefined,cookie);assert.equal(res.status,200);return res.json()};
const originalFetch=globalThis.fetch;globalThis.fetch=async()=>{throw Error('No live provider calls in fixture')};
try{
 const a=await login(A),b=await login(B),c=await login(C);
 const initial=await rows();assert.equal(initial.length,3);assert(initial.every(x=>x.mode==='none'&&/^[a-f0-9]{64}$/.test(x.revision)&&x.updated===null));assert(!JSON.stringify(initial).includes('@'));assert(!JSON.stringify(initial).includes(keys.get(A.id).hash));
 assert.equal((await view(a)).monitorAccess,'none');assert.equal((await read(a)).status,403);assert.equal((await read(c)).status,403);
 assert.equal((await read(null)).status,401);assert.equal((await call('/api/monitor-permissions','GET',undefined,a)).status,403);
 // Initial grants: guarded exact existing registrations; new account remains None.
 const seed=raw.prepare("INSERT INTO monitor_permissions(profile,email,mode,updated) SELECT p.id,k.email,'full',? FROM drive_profiles p JOIN drive_access_keys k ON k.profile=p.id AND k.email=lower(p.email) WHERE p.active=1 AND p.id=? AND k.email=? AND k.created=? AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?)) ON CONFLICT(profile) DO NOTHING");
 const bounds=[new Date(Date.now()-70*60000).toISOString(),new Date(Date.now()+5000).toISOString()];
 assert.equal(seed.run(now(),A.id,A.email,'wrong-generation',...bounds).changes,0);
 for(const p of [A,B])assert.equal(seed.run(now(),p.id,p.email,keys.get(p.id).created,...bounds).changes,1);
 assert.equal(seed.run(now(),A.id,A.email,keys.get(A.id).created,...bounds).changes,0);
 assert.equal((await view(a)).monitorAccess,'full');assert.equal((await view(b)).monitorAccess,'full');assert.equal((await view(c)).monitorAccess,'none');
 const mailCount=raw.prepare("SELECT COUNT(*) n FROM project_mail_events").get().n;
 const previous=(await rows()).find(x=>x.profile===B.id).revision;
 assert.equal((await set(B.id,'read_only',previous)).status,200);assert.equal((await set(B.id,'full',previous)).status,409,'stale role CAS must not overwrite later policy');
 assert.equal((await view(b)).monitorAccess,'read_only');
 // A role update may not overwrite an in-flight concurrent role change.
 const concurrent=(await rows()).find(x=>x.profile===A.id).revision;
 beforeRun=async sql=>{if(sql.includes('INSERT INTO monitor_permissions')){beforeRun=null;raw.prepare("UPDATE monitor_permissions SET mode='read_only',updated=? WHERE profile=?").run(new Date(Date.now()+10).toISOString(),A.id)}};
 assert.equal((await set(A.id,'none',concurrent)).status,409);
 assert.equal((await view(a)).monitorAccess,'read_only');
 assert.equal((await set(A.id,'full')).status,200);

 assert.equal(raw.prepare("SELECT COUNT(*) n FROM project_mail_events").get().n,mailCount);
 // Fails closed for stale confirmation, extra payload, non-owner, and other origins.
 assert.equal((await call('/api/monitor-permissions','POST',{profile:A.id,mode:'none',revision:initial[0].revision,confirmed:true},a)).status,403);
 assert.equal((await call('/api/monitor-permissions','POST',{profile:A.id,mode:'none',revision:initial[0].revision,confirmed:true},ownerCookie,{origin:'https://evil.test'})).status,403);
 assert.equal((await call('/api/monitor-permissions','POST',{profile:A.id,mode:'admin',revision:initial[0].revision,confirmed:true},ownerCookie)).status,400);
 assert.equal((await call('/api/monitor-permissions','POST',{profile:A.id,mode:'full',revision:initial[0].revision,confirmed:false},ownerCookie)).status,400);
 assert.equal((await call('/api/monitor-permissions','GET',undefined,ownerCookie,{origin:'https://pidailey.github.io'})).status,403);
 // Same sanitized visible data for owner, Full and Read-only.
 const t=now(),day=t.slice(0,10),cf={status:'ok',checkedAt:t,window:{start:t,end:t,todayUTC:day},token:'SECRET_FIXTURE',accountId:'PRIVATE_ACCOUNT',workers:{count:2,today:{requests:20},last24h:{requests:100,errors:2,cpuP99Ms:5,unknownSecret:'SECRET_FIXTURE'},studio:{requests:12},hourly:[{time:t,requests:2}],items:[{name:'console',url:'https://console.pidailey.workers.dev/',publicEndpoint:true,token:'SECRET_FIXTURE'},{name:'private@example.test',url:'https://x:SECRET_FIXTURE@bad.workers.dev/',publicEndpoint:true}],outcomes:[{status:'success',requests:5,errors:0},{status:'SECRET_FIXTURE',requests:1}]},d1:{count:1,storageBytes:1234,items:[{name:'workspace',storageBytes:1234,tables:4,uuid:'PRIVATE_ID'}],days:[{date:day,database:'workspace',readQueries:2,writeQueries:1,rowsRead:4,rowsWritten:2,p90Ms:3}]},deployments:[{at:t,message:'SECRET_FIXTURE',source:'api',versions:[{id:'PRIVATE_ID',percent:100}]}],cron:[{schedule:'*/2 * * * *',createdAt:t}],build:{has_reached_build_minutes_limit:false},limits:{requestsDaily:100000,workers:100}};
 raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('cloudflare_stats',?,?)").run(JSON.stringify(cf),t);
 const cu={schema:2,source:'dashboard_observation',observedAt:t,accounts:[{id:'account-1',observedAt:t,toolCallsTotal:5,walletBalanceUsdCents:20,chargedLast30DaysUsdCents:0,email:'private@example.test',token:'SECRET_FIXTURE'}]};
 raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('composio_usage',?,?)").run(JSON.stringify(cu),t);
 const ownerStats=await(await read(ownerCookie)).json(),aStats=await(await read(a)).json(),bStats=await(await read(b)).json();
 assert.deepEqual(aStats,ownerStats);assert.deepEqual(bStats,ownerStats);assert.equal(ownerStats.workers.last24h.requests,100);assert.equal(ownerStats.composioUsage.accounts[0].walletBalanceUsdCents,20);assert.equal(ownerStats.d1.days[0].p90Ms,3);
 for(const x of ['SECRET_FIXTURE','private@example.test','PRIVATE_ID','PRIVATE_ACCOUNT'])assert(!JSON.stringify(ownerStats).includes(x),x);
 assert.equal(ownerStats.workers.items[1].name,'Worker 2');assert.equal(ownerStats.workers.items[1].url,null);assert.equal(ownerStats.deployments[0].message,'Deployment');assert.equal(ownerStats.deployments[0].versions[0].id,'Version 1');
 assert.equal((await read(c)).status,403);
 assert.equal(ownerStats.composioAccountIdentities,undefined);
 // Independently verified, paired Drive storage data is visible to an actual
 // owner and live Full only; the separate owner provider row never joins it.
 {
  const rosterAt=raw.prepare("SELECT updated FROM workspace WHERE id='drive_roster'").get().updated;
  const storage={schema:1,source:'drive_storage_quota_verified',period:'point_in_time',observedAt:t,accounts:[{id:'drive-1',profile:A.id,email:A.email,observedAt:t,rosterVerifiedAt:rosterAt,limitBytes:100,usageBytes:50,usageInDriveBytes:20,usageInDriveTrashBytes:0},{id:'drive-2',profile:B.id,email:B.email,observedAt:t,rosterVerifiedAt:rosterAt,limitBytes:200,usageBytes:120,usageInDriveBytes:30,usageInDriveTrashBytes:1}]};
  const upsert=(data=storage)=>raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('drive_storage_observation',?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated").run(JSON.stringify(data),t);
  upsert();
  const ownerObservation={schema:1,observedAt:t,github:{source:'github_oauth_rate_limit',period:'current_rate_limit_window',observedAt:t,buckets:{core:{limit:10,used:1,remaining:9,resetAt:new Date(Date.now()+600000).toISOString()},graphql:null,search:null,code_search:null}},drive:null,vidiq:null};
  raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('provider_observations',?,?)").run(JSON.stringify(ownerObservation),t);
  let reads=0;beforeRead=async sql=>{if(sql.includes('AS rosterProfiles'))reads++};
  for(const who of [ownerCookie,a]){
   const res=await read(who),data=await res.json();assert.equal(res.status,200);assert.match(res.headers.get('cache-control'),/no-store/);
   assert.deepEqual(data.driveProviderObservations.accounts.map(x=>[x.id,x.email,x.usageBytes]),[['drive-1',A.email,50],['drive-2',B.email,120]]);
   assert(!JSON.stringify(data.driveProviderObservations).includes(A.id));assert(!JSON.stringify(data.driveProviderObservations).includes(B.id));assert.equal(data.driveProviderObservations.accounts[0].rosterVerifiedAt,undefined);
   assert.equal(data.providerObservations.github.buckets.core.remaining,9);
  }
  assert.equal(reads,2);
  for(const [who,code] of [[b,200],[c,403],[null,401]]){const res=await read(who);assert.equal(res.status,code);const d=await res.json();if(who===b){assert.deepEqual(d.driveProviderObservations.accounts.map(x=>[x.id,x.usageBytes]),[['drive-1',50],['drive-2',120]]);assert(d.driveProviderObservations.accounts.every(x=>!Object.hasOwn(x,'email')));assert.equal(d.providerObservations.github.buckets.core.remaining,9)}else assert.equal(d.driveProviderObservations,undefined)}
  assert.equal(reads,3);beforeRead=null; // no None/anonymous paired query
  const evil=await call('/api/cloudflare-stats','GET',undefined,ownerCookie,{origin:'https://evil.test'});assert.equal(evil.status,401);assert.equal((await evil.json()).driveProviderObservations,undefined);
  upsert({...storage,token:'fixture-secret'});assert.equal((await(await read(ownerCookie)).json()).driveProviderObservations,undefined);upsert();
  // Full downgrade during the paired data read wins the final authority fence.
  beforeRead=async sql=>{if(sql.includes('AS rosterProfiles')){beforeRead=null;raw.prepare("UPDATE monitor_permissions SET mode='read_only' WHERE profile=?").run(A.id)}};
  assert.equal((await(await read(a)).json()).driveProviderObservations,undefined);assert.equal((await set(A.id,'full')).status,200);
  // Target disconnect/reassociation in-flight hides data; later reads keep only
  // the unaffected pair. Existing Full requester remains active.
  beforeRead=async sql=>{if(sql.includes('AS rosterProfiles')){beforeRead=null;raw.prepare("UPDATE drive_profiles SET active=0 WHERE id=?").run(B.id)}};
  assert.equal((await(await read(a)).json()).driveProviderObservations,undefined);
  assert.deepEqual((await(await read(a)).json()).driveProviderObservations.accounts.map(x=>x.email),[A.email]);
  raw.prepare("UPDATE drive_profiles SET active=1 WHERE id=?").run(B.id);
  // The existing disconnect trigger deliberately deletes the role; restore
  // the fixture only through the actual owner's authorized role path.
  assert.equal((await set(B.id,'read_only')).status,200);
  raw.prepare("UPDATE workspace SET updated=? WHERE id='drive_roster'").run(new Date(Date.now()-71*60000).toISOString());
  assert.equal((await(await read(ownerCookie)).json()).driveProviderObservations,undefined);
  raw.prepare("UPDATE workspace SET updated=? WHERE id='drive_roster'").run(rosterAt);
  // Session revocation between data read and send cannot release the email pair.
  const transient=await login(A),transientId=await hash('drive:cookie:'+transient.split('=')[1]);
  beforeRead=async sql=>{if(sql.includes('AS rosterProfiles')){beforeRead=null;raw.prepare('DELETE FROM drive_access_sessions WHERE id=?').run(transientId)}};
  assert.equal((await(await read(transient)).json()).driveProviderObservations,undefined);
  raw.prepare("DELETE FROM workspace WHERE id='drive_storage_observation'").run();
  raw.prepare("DELETE FROM workspace WHERE id='provider_observations'").run();
  console.log('PASS Drive storage pair: Full emails, Read-only numeric aliases, None denied, private IDs omitted, stale/revoked and concurrent role/profile/session fences');
 }

 const identity={schema:1,source:'owner_verified',accounts:[{id:'account-1',email:'verified-account@example.test'},{id:'account-2',email:'not-observed@example.test'}]};
 raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('composio_account_identities',?,?)").run(JSON.stringify(identity),t);
 for(const cookie of [ownerCookie,a]){const x=await(await read(cookie)).json();assert.deepEqual(x.composioAccountIdentities,[{id:'account-1',email:'verified-account@example.test'}]);assert.equal(Object.hasOwn(x.composioUsage.accounts[0],'email'),false);assert(!JSON.stringify(x).includes('not-observed@example.test'));assert(!JSON.stringify(x).includes('private@example.test'))}
 const readOnlyIdentity=await(await read(b)).json();assert.equal(readOnlyIdentity.composioAccountIdentities,undefined);assert(!JSON.stringify(readOnlyIdentity).includes('verified-account@example.test'));assert.equal(readOnlyIdentity.composioUsage.accounts[0].walletBalanceUsdCents,20);
 for(const cookie of [null,c]){const response=await read(cookie);assert.equal(response.status,cookie?403:401);assert(!await response.text().then(x=>x.includes('verified-account@example.test')))}
 const unauthorizedOrigin=await call('/api/cloudflare-stats','GET',undefined,a,{origin:'https://evil.test'});assert.equal(unauthorizedOrigin.status,401);assert(!await unauthorizedOrigin.text().then(x=>x.includes('verified-account@example.test')));
 const dashboard=await view(a);assert(!JSON.stringify(dashboard).includes('verified-account@example.test'));
 for(const bad of [{...identity,source:'unverified'},{...identity,secret:'fixture'},{...identity,accounts:[{id:'account-21',email:'bad@example.test'}]},{...identity,accounts:[{id:'account-1',email:'<img src=x onerror=1>@example.test'}]},{...identity,accounts:[{id:'account-1',email:'a..b@example.test'}]},{...identity,accounts:[{id:'account-1',email:'one@example.test',token:'fixture'}]},{...identity,accounts:[identity.accounts[0],identity.accounts[0]]},{...identity,accounts:[{id:'account-2',email:'not-observed@example.test'}]}]){
  raw.prepare("UPDATE workspace SET payload=? WHERE id='composio_account_identities'").run(JSON.stringify(bad));for(const cookie of [ownerCookie,a,b]){const x=await(await read(cookie)).json();assert.equal(x.composioAccountIdentities,undefined);assert.equal(x.composioUsage.accounts[0].walletBalanceUsdCents,20)}
 }
 raw.prepare("UPDATE workspace SET payload=?,updated=? WHERE id='composio_account_identities'").run(JSON.stringify(identity),new Date(Date.now()+60000).toISOString());assert.equal((await(await read(ownerCookie)).json()).composioAccountIdentities,undefined);
 raw.prepare("UPDATE workspace SET updated=? WHERE id='composio_account_identities'").run(t);
 // Sync control limited exactly to Full Cloudflare source; no other privileges.
 for(const source of ['github','drive'])assert.equal((await call('/api/native-sync','POST',{source},a)).status,202);
 raw.prepare("DELETE FROM sync_inbox WHERE id LIKE 'native:%'").run();
 assert.equal((await cloudSync(b)).status,403);assert.equal((await cloudSync(c)).status,403);assert.equal(count(),0);
 const job=await cloudSync(a);assert.equal(job.status,202);assert.equal((await job.json()).jobs[0].source,'cloudflare');assert.equal(count(),1);
 assert.equal((await cloudSync(a)).status,202);assert.equal(count(),1);
 const status=await(await call('/api/native-sync','GET',undefined,a)).json();assert.deepEqual(status.sources.map(x=>x.source),['github','drive','cloudflare']);assert.equal((await call('/api/native-sync','GET',undefined,b)).status,200);
 assert.equal((await(await call('/api/native-sync','GET',undefined,ownerCookie)).json()).sources.length,3);
 for(const [path,method,body,status] of [['/api/request','POST',{},400],['/api/reliability/checkpoint','GET',undefined,400],['/api/security/rotate-owner','POST',{},403],['/api/planner-drafts','GET',undefined,200],['/api/push/config','GET',undefined,200]])assert.equal((await call(path,method,body,a)).status,status,path);
 assert.equal((await call('/api/cloudflare-stats','GET',undefined,a,{origin:'https://evil.test'})).status,401);
 assert.equal((await call('/api/native-sync','POST',{source:'cloudflare'},a,{origin:'https://evil.test'})).status,403);
 // Quota guard still applies to Full users.
 raw.prepare("DELETE FROM sync_inbox WHERE id LIKE 'native:%'").run();
 raw.prepare("UPDATE workspace SET payload=? WHERE id='cloudflare_stats'").run(JSON.stringify({...cf,workers:{...cf.workers,today:{requests:90000}}}));
 const deferred=await cloudSync(a);assert.equal(deferred.status,202);assert.equal((await deferred.json()).jobs[0].status,'deferred_quota');assert.equal(count(),0);
 raw.prepare("UPDATE workspace SET payload=? WHERE id='cloudflare_stats'").run(JSON.stringify(cf));
 // Permission restriction wins an in-flight queue CAS; no unauthorized job.
 beforeRun=async sql=>{if(sql.includes("INSERT OR IGNORE INTO sync_inbox")&&sql.includes("monitor_permissions")){beforeRun=null;raw.prepare("UPDATE monitor_permissions SET mode='read_only',updated=? WHERE profile=?").run(now(),A.id)}};
 assert.equal((await cloudSync(a)).status,403);assert.equal(count(),0);
 assert.equal((await view(a)).monitorAccess,'read_only');const downgraded=await(await read(a)).json();assert.equal(downgraded.composioAccountIdentities,undefined);assert(!JSON.stringify(downgraded).includes('verified-account@example.test'));assert.equal(downgraded.composioUsage.accounts[0].walletBalanceUsdCents,20);assert.equal((await set(A.id,'full')).status,200);
 // Ordinary key rotation invalidates the old session but retains account role.
 const newKey=await hashProof(7);keys.set(A.id,{...newKey,created:'fixture-rotated'});
 raw.prepare("UPDATE drive_access_keys SET verifier=?,created=? WHERE profile=?").run(newKey.hash,'fixture-rotated',A.id);
 assert.equal((await read(a)).status,401);assert.equal(raw.prepare("SELECT mode FROM monitor_permissions WHERE profile=?").get(A.id).mode,'full');
 const rotated=await login(A);assert.equal((await view(rotated)).monitorAccess,'full');assert.equal((await read(rotated)).status,200);
 // Stale roster pauses all Drive reads and writes, not owner access.
 raw.prepare("UPDATE workspace SET updated=? WHERE id='drive_roster'").run(new Date(Date.now()-71*60000).toISOString());
 assert.equal((await read(rotated)).status,503);assert.equal((await cloudSync(rotated)).status,503);assert.equal((await call('/api/monitor-permissions','GET',undefined,ownerCookie)).status,503);assert.equal((await read(ownerCookie)).status,200);
 await applyRoster(DB,{roster,drives:[]});assert.equal((await read(rotated)).status,200);
 // A session revoked after the initial gateway lookup cannot read metrics.
 const rotatedId=await hash('drive:cookie:'+rotated.split('=')[1]);
 beforeRead=async sql=>{if(sql.startsWith('SELECT s.id,s.profile,s.expires')){beforeRead=null;raw.prepare('DELETE FROM drive_access_sessions WHERE id=?').run(rotatedId)}};
 assert.equal((await read(rotated)).status,401);
 const retained=await login(A);assert.equal((await read(retained)).status,200);
 // Verified disconnect deletes grant; reconnection does not resurrect it.
 await applyRoster(DB,{roster:[B,C],drives:[]});
 assert.equal((await read(retained)).status,401);assert.equal(raw.prepare("SELECT mode FROM monitor_permissions WHERE profile=?").get(A.id),undefined);
 await applyRoster(DB,{roster,drives:[]});const reconnected=await login(A);assert.equal((await view(reconnected)).monitorAccess,'none');assert.equal((await read(reconnected)).status,403);
 // Reassociation invalidates grant even if profile ID is stable.
 const changed={...B,email:'changed@example.test'};
 await applyRoster(DB,{roster:[A,changed,C],drives:[]});
 assert.equal(raw.prepare("SELECT mode FROM monitor_permissions WHERE profile=?").get(B.id),undefined);assert.equal((await read(b)).status,401);
 const changedKey=await hashProof(8);keys.set(B.id,{...changedKey,created:'fixture-reassociated'});
 raw.prepare("UPDATE drive_access_keys SET email=?,verifier=?,created=? WHERE profile=?").run(changed.email,changedKey.hash,'fixture-reassociated',B.id);
 const newIdentity=await login(changed);assert.equal((await view(newIdentity)).monitorAccess,'none');assert.equal((await read(newIdentity)).status,403);
 // Owner session revocation between CAS read and write prevents a grant.
 const ownerRevision=(await rows()).find(x=>x.profile===C.id).revision;
 beforeRun=async sql=>{if(sql.includes('INSERT INTO monitor_permissions')){beforeRun=null;raw.prepare('DELETE FROM owner_sessions WHERE id=?').run(ownerId)}};
 assert.equal((await set(C.id,'full',ownerRevision)).status,401);
 assert.equal(raw.prepare('SELECT mode FROM monitor_permissions WHERE profile=?').get(C.id),undefined);

 console.log('PASS monitor ACL: default None, exact initial seed, owner CAS, shared sanitized telemetry, Full provider refresh quota/queue guard, read-only, stale/revoked/disconnect/reassociation and same-identity rotation.');
}finally{globalThis.fetch=originalFetch}
