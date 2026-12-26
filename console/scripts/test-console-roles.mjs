import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker,{DiscordSetup} from '../worker/index.js';
import {applyRoster,ingest} from '../worker/studio.js';
import {DELEGATED_CLAIM_SQL,DELEGATED_PREAPPLY_SQL,DELEGATED_RESOLVE_SQL,delegatedRequestGuard,cancelInvalidDelegatedRequests,pruneExpiredSessions,pruneExpiredRateBuckets} from '../worker/console-roles.js';
const raw=new DatabaseSync(':memory:');
for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
let beforeRun,beforeRead;
const DB={prepare(sql){const p=raw.prepare(sql),bind=(...a)=>({first:async()=>{const r=p.get(...a);if(beforeRead)await beforeRead(sql);return r},all:async()=>({results:p.all(...a)}),run:async()=>{if(beforeRun)await beforeRun(sql);return {meta:p.run(...a)}}});return {bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{const out=[];for(const i of items)out.push(await i.run());raw.exec('COMMIT');return out}catch(e){raw.exec('ROLLBACK');throw e}}};
const base='https://console.pidailey.workers.dev',env={DB},hash=async x=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))).toString('hex'),epoch=()=>Math.floor(Date.now()/1000),token=n=>Buffer.alloc(32,n).toString('base64url');
const ownerProof=token(9),ownerVerifier=await hash(ownerProof),ownerToken=token(10),ownerId=await hash(ownerToken),master='__Host-pidailey_key='+ownerToken;
raw.prepare('INSERT INTO owner_key(id,salt,verifier) VALUES(1,?,?)').run('a'.repeat(64),ownerVerifier);
raw.prepare('INSERT INTO owner_sessions VALUES(?,?)').run(ownerId,epoch()+86400);
const A={id:'googledrive_fixture_a',email:'a@example.test',label:'Fixture A'},B={id:'googledrive_fixture_b',email:'b@example.test',label:'Fixture B'},C={id:'googledrive_fixture_c',email:'c@example.test',label:'Fixture C'};
const proof=token(22),verifier=await hash(proof);
await applyRoster(DB,{roster:[A,B,C],drives:[{...A,files:[{name:'own-a'}]},{...B,files:[{name:'private-b'}]},{...C,files:[{name:'none-c'}]}]});
for(const p of [A,B,C])raw.prepare('INSERT INTO drive_access_keys VALUES(?,?,?,?,?,?)').run(p.id,p.email,verifier,'folder-'+p.id,'key-'+p.id,'generation-'+p.id);
let roleSeq=0;const role=(p,mode)=>raw.prepare("INSERT INTO monitor_permissions VALUES(?,?,?,?) ON CONFLICT(profile) DO UPDATE SET mode=excluded.mode,updated=excluded.updated").run(p.id,p.email,mode,new Date(Date.now()+roleSeq++).toISOString());
role(A,'full');role(B,'read_only');
const call=(path,method='GET',body,who,headers={})=>worker.fetch(new Request(base+path,{method,headers:{...(method==='POST'?{origin:base,'content-type':'application/json'}:{}),...(who?{cookie:who}:{}),...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)}),env);
const login=async(p,who)=>{const r=await call('/auth/drive-unlock','POST',{email:p.email,proof},who);assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]};
let a=await login(A),b=await login(B),c=await login(C);
const clear=()=>raw.prepare("DELETE FROM auth_rate WHERE id LIKE 'stepup:%'").run();
const challenge=async(path,body,who=a)=>{clear();return call('/api/security/step-up/challenge','POST',{action:path,payloadHash:await hash(JSON.stringify(body))},who)};
const step=async(path,body,who=a)=>{const r=await challenge(path,body,who);assert.equal(r.status,200);return (await r.json()).challenge};
const finish=(path,body,code,who=a,derived=proof)=>call(path,'POST',body,who,{'X-Console-Step-Up':code,'X-Console-Step-Up-Proof':derived});
const dashboard=async(who,profile)=>{const r=await call('/api/dashboard'+(profile?'?profile='+profile:''),'GET',undefined,who);assert.equal(r.status,200);return r.json()};
const run={run:'fixture-run',revision:1,format:'short',steps:{'09-render-qa':{state:'pending'}},approvals:{render:'pending'}};
await ingest(DB,{runs:[run]},env);
const head='c'.repeat(40);raw.prepare("INSERT INTO workspace VALUES('github_observation',?,?)").run(JSON.stringify({sha:head,observedAt:new Date().toISOString(),runs:[{run:run.run,revision:1}]}),new Date().toISOString());
raw.prepare("INSERT INTO run_lifecycle VALUES(?,1,1,?)").run(run.run,new Date().toISOString());
for(const [who,mode] of [[master,'full'],[a,'full'],[b,'read_only'],[c,'none']])assert.equal((await dashboard(who)).role,mode);
assert.equal((await dashboard(a,B.id)).account,B.id);
assert.equal((await dashboard(a,B.id)).actorProfile,A.id);
for(const [who,profile,file] of [[b,B.id,'private-b'],[c,C.id,'none-c']]){
 const d=await dashboard(who,A.id);assert.equal(d.account,profile);assert.equal(d.actorProfile,profile);assert.equal(d.drive.files[0].name,file);assert.equal(d.profiles.length,1);assert(!JSON.stringify(d).includes('@'));assert.equal(d.workspace.runs[0].run,run.run);
}
for(const path of ['/api/cloudflare-stats','/api/reliability','/api/native-sync','/api/monitor-permissions','/api/drive-key/lifecycle','/api/discord/notifications']){
 assert.equal((await call(path,'GET',undefined,b)).status,200);assert.equal((await call(path,'GET',undefined,c)).status,403);
}
const target='/api/security/recover-owner',body={confirmed:true,newSalt:'b'.repeat(64),newProof:token(31)};
assert.equal((await challenge(target,body,b)).status,403);assert.equal((await challenge(target,body,c)).status,403);
assert.equal((await call(target,'POST',body,a)).status,403);
assert.equal((await challenge('/api/service/status',body,a)).status,400);
let code=await step(target,body);
assert(!JSON.stringify(raw.prepare('SELECT * FROM console_stepup').all()).includes(code));assert(!JSON.stringify(raw.prepare('SELECT * FROM console_stepup').all()).includes(proof));
assert.equal((await finish(target,{...body,newSalt:'c'.repeat(64)},code)).status,403);
assert.equal((await finish(target,body,code,a,token(99))).status,403);
assert.equal((await finish('/api/security/revoke',{scope:'owner',confirmed:true},code)).status,403);
assert.equal((await finish(target,body,code,b)).status,403);
raw.prepare('UPDATE console_stepup SET expires=?').run(epoch()-1);assert.equal((await finish(target,body,code)).status,403);
code=await step(target,body);role(A,'read_only');role(A,'full');assert.equal((await finish(target,body,code)).status,403);
code=await step(target,body);raw.prepare('UPDATE owner_key SET salt=? WHERE id=1').run('d'.repeat(64));assert.equal((await finish(target,body,code)).status,403);
raw.prepare('INSERT OR IGNORE INTO owner_sessions VALUES(?,?)').run(ownerId,epoch()+86400);
code=await step(target,body);beforeRun=async sql=>{if(sql.startsWith('UPDATE owner_key SET salt=')){beforeRun=null;role(A,'read_only')}};
assert.equal((await finish(target,body,code)).status,409);assert.equal(raw.prepare('SELECT verifier FROM owner_key').get().verifier,ownerVerifier);assert(raw.prepare('SELECT 1 FROM owner_sessions WHERE id=?').get(ownerId));
role(A,'full');code=await step(target,body);
const success=await finish(target,body,code);assert.equal(success.status,200);assert.equal(raw.prepare('SELECT verifier FROM owner_key').get().verifier,await hash(body.newProof));assert.equal(raw.prepare('SELECT COUNT(*) n FROM owner_sessions').get().n,0);assert.equal((await finish(target,body,code)).status,403);assert.equal((await dashboard(a)).role,'full');assert.equal((await dashboard(b)).role,'read_only');
assert(!JSON.stringify(await success.json()).includes(body.newProof));
// Alternate credential retirement and ambiguous dual live cookies.
const masterLogin=await call('/auth/unlock','POST',{proof:body.newProof},a);assert.equal(masterLogin.status,200);assert.equal((await call('/api/dashboard','GET',undefined,a)).status,401);const master2=masterLogin.headers.get('set-cookie').split(';')[0];
a=await login(A,master2);assert.equal((await call('/api/dashboard','GET',undefined,master2)).status,401);assert.equal((await dashboard(a)).role,'full');
const otherMaster=await call('/auth/unlock','POST',{proof:body.newProof});const master3=otherMaster.headers.get('set-cookie').split(';')[0];
assert.equal((await call('/api/dashboard','GET',undefined,master3+'; '+a)).status,403);
assert.equal((await call('/auth/session','POST',{},master3+'; '+a)).status,403);
// Exact Full workflow request source and generation-bound claim. No live provider call.
const request={profile:B.id,run:run.run,revision:1,kind:'render_backend',value:'internal',confirmed:true};
assert.equal((await call('/api/request','POST',request,b)).status,403);assert.equal((await call('/api/request','POST',request,c)).status,403);
const r=await call('/api/request','POST',request,a);assert.equal(r.status,200);const queued=await r.json();
assert(!queued.id.includes(a));assert.equal((await call('/api/request','POST',request,a)).status,200);
const stored=raw.prepare('SELECT * FROM requests WHERE id=?').get(queued.id);assert.equal(stored.actor,'cloudflare-drive:'+A.id);assert.equal(stored.actor_target_email,B.email);assert.equal(stored.actor_run_epoch,1);assert.equal(stored.actor_run_head,head);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM requests WHERE id=? AND "+delegatedRequestGuard).get(queued.id).n,1);
let claim='fixture-claim-1';
const claimArgs=[claim,stored.id,stored.profile,stored.run,stored.revision,stored.kind,stored.value,stored.created,head];
assert(raw.prepare(DELEGATED_CLAIM_SQL).get(...claimArgs));assert.equal(raw.prepare(DELEGATED_CLAIM_SQL).get(...claimArgs),undefined);
assert(raw.prepare(DELEGATED_PREAPPLY_SQL).get(stored.id,claim));
role(A,'read_only');assert.equal(raw.prepare(DELEGATED_PREAPPLY_SQL).get(stored.id,claim),undefined);
assert.equal(raw.prepare(DELEGATED_RESOLVE_SQL).run('cancelled','No external action',stored.id,claim).changes,1);
role(A,'full');
const r2=await call('/api/request','POST',request,a);const queued2=await r2.json();assert.equal(r2.status,200);const s2=raw.prepare('SELECT * FROM requests WHERE id=?').get(queued2.id);claim='fixture-claim-2';
assert(raw.prepare(DELEGATED_CLAIM_SQL).get(claim,s2.id,s2.profile,s2.run,s2.revision,s2.kind,s2.value,s2.created,head));
raw.prepare('UPDATE requests SET claim_expires=? WHERE id=?').run(epoch()-1,s2.id);await cancelInvalidDelegatedRequests(DB);assert.equal(raw.prepare('SELECT status FROM requests WHERE id=?').get(s2.id).status,'blocked');
assert.equal(raw.prepare(DELEGATED_RESOLVE_SQL).run('applied','unverified',s2.id,claim).changes,0);
// Exact target change or source revision invalidates pending authority.
role(A,'full');const r3=await call('/api/request','POST',request,a);assert.equal(r3.status,200);const q3=await r3.json();
raw.prepare('UPDATE drive_access_keys SET created=? WHERE profile=?').run('replacement-generation',B.id);await cancelInvalidDelegatedRequests(DB);assert.equal(raw.prepare('SELECT status FROM requests WHERE id=?').get(q3.id).status,'cancelled');
// Signed delegated setup uses the same exact step-up and still-live role at
// interaction consumption, not a forged master principal.
const app='123456789012345678',guild='123456789012345679',channel='123456789012345680';
const signing=await crypto.subtle.generateKey({name:'Ed25519'},true,['sign','verify']);
env.DISCORD_APPLICATION_ID=app;env.DISCORD_PUBLIC_KEY=Buffer.from(await crypto.subtle.exportKey('raw',signing.publicKey)).toString('hex');
env.DISCORD_NOTIFICATION_POLICY_READY='true';env.DISCORD_INTERACTIONS_READY='true';env.DISCORD_IDENTITY={registerSetupCommand:async()=>({status:'registered'}),notify:async()=>{throw Error('No real sends in fixture')}};
const signed=async(code,n)=>{const t=String(epoch()),data={application_id:app,version:1,type:2,id:'123456789012345'+n,guild_id:guild,channel_id:channel,channel:{id:channel,type:0},context:0,authorizing_integration_owners:{'0':guild},member:{permissions:'32'},app_permissions:'3072',data:{type:1,name:'setup',options:[{name:'code',type:3,value:code}]}};const bytes=new TextEncoder().encode(JSON.stringify(data)),sig=Buffer.from(await crypto.subtle.sign('Ed25519',signing.privateKey,Buffer.concat([Buffer.from(t),bytes]))).toString('hex');return [bytes,sig,t]};
const discordPath='/api/discord/notifications/code',setupBody={confirmed:true},registrationPath='/api/discord/notifications/register';
let registrationCode=await step(registrationPath,setupBody);assert.equal((await finish(registrationPath,setupBody,registrationCode)).status,200);
code=await step(discordPath,setupBody);let setupCode=await finish(discordPath,setupBody,code);assert.equal(setupCode.status,200);let setupValue=(await setupCode.json()).code;
const setup=new DiscordSetup({},env);role(A,'read_only');assert.equal(await setup.accept(...await signed(setupValue,701)),'denied');
role(A,'full');code=await step(discordPath,setupBody);setupCode=await finish(discordPath,setupBody,code);assert.equal(setupCode.status,200);setupValue=(await setupCode.json()).code;
assert.equal(await setup.accept(...await signed(setupValue,702)),'bound');assert.equal(await setup.accept(...await signed(setupValue,703)),'denied');
const fullNotice=await(await call('/api/discord/notifications','GET',undefined,a)).json();assert.equal(fullNotice.config.channelId,channel);assert.equal(fullNotice.config.enabled,false);
b=await login(B);const roNotice=await(await call('/api/discord/notifications','GET',undefined,b)).json();assert.equal(roNotice.config.channelId,null);assert.equal(roNotice.config.linked,true);
// New root+delegated Full push subscriptions are session-scoped. Rebinding
// requires exact inactive endpoint/key/auth, and old pending deliveries are retired.
const v=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
env.VAPID_PRIVATE_JWK=JSON.stringify(await crypto.subtle.exportKey('jwk',v.privateKey));env.VAPID_SUBJECT=base;
const device=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
const sub={endpoint:'https://web.push.apple.com/fixture-no-network',keys:{p256dh:Buffer.from(await crypto.subtle.exportKey('raw',device.publicKey)).toString('base64url'),auth:Buffer.alloc(16,4).toString('base64url')}};
const subscription=await call('/api/push/subscribe','POST',sub,master3);assert.equal(subscription.status,200);const sid=(await subscription.json()).id;
assert(raw.prepare("SELECT 1 FROM push_subscriptions WHERE id=? AND actor LIKE 'console-master:%' AND active=1").get(sid));
assert.equal((await call('/api/push/subscribe','POST',sub,a)).status,400); // active distinct actor is not transferable
assert.equal((await call('/auth/lock','POST',undefined,master3)).status,200);assert.equal(raw.prepare('SELECT active FROM push_subscriptions WHERE id=?').get(sid).active,0);
raw.prepare("INSERT INTO push_deliveries(event_id,subscription_id,payload,status,next_attempt,updated) VALUES(?,?,?,'pending',?,?)").run('old-fixture-event',sid,'{}',new Date().toISOString(),new Date().toISOString());
assert.equal((await call('/api/push/subscribe','POST',{...sub,keys:{...sub.keys,auth:Buffer.alloc(16,7).toString('base64url')}},a)).status,400);
assert.equal((await call('/api/push/subscribe','POST',sub,a)).status,200);assert(raw.prepare("SELECT 1 FROM push_subscriptions WHERE id=? AND actor LIKE 'console-delegated:%' AND active=1").get(sid));assert.equal(raw.prepare("SELECT status FROM push_deliveries WHERE event_id='old-fixture-event'").get().status,'failed');
role(A,'read_only');assert.equal(raw.prepare('SELECT active FROM push_subscriptions WHERE id=?').get(sid).active,0);assert.equal((await call('/api/push/subscribe','POST',sub,a)).status,403);
role(A,'full');assert.equal(raw.prepare('SELECT active FROM push_subscriptions WHERE id=?').get(sid).active,0);
// Legacy migration pauses only canonical global master rows, not private Site rows.
const migrationFixture=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')&&!x.startsWith('0015')).sort())migrationFixture.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
for(const actor of ['cloudflare-owner','site-fixture'])migrationFixture.prepare('INSERT INTO push_subscriptions(id,actor,endpoint,p256dh,auth,created,updated) VALUES(?,?,?,?,?,?,?)').run(actor,actor,'fixture','fixture','fixture','fixture','fixture');
migrationFixture.exec(readFileSync(new URL('../migrations/0015_console_roles.sql',import.meta.url),'utf8'));assert.equal(migrationFixture.prepare("SELECT active FROM push_subscriptions WHERE actor='cloudflare-owner'").get().active,0);assert.equal(migrationFixture.prepare("SELECT active FROM push_subscriptions WHERE actor='site-fixture'").get().active,1);
// Expired rate rows only; current and previous bucket preserved.
const bucket=Math.floor(Date.now()/600000);raw.prepare('INSERT INTO auth_rate VALUES(?,?,?)').run('old-fixture',bucket-2,8);raw.prepare('INSERT INTO auth_rate VALUES(?,?,?)').run('previous-fixture',bucket-1,8);raw.prepare('INSERT INTO auth_rate VALUES(?,?,?)').run('current-fixture',bucket,8);await pruneExpiredRateBuckets(DB);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM auth_rate WHERE id='old-fixture'").get().n,0);assert.equal(raw.prepare("SELECT COUNT(*) n FROM auth_rate WHERE id IN ('previous-fixture','current-fixture')").get().n,2);
// Daily expiry maintenance: exact cutoff, bounded indexed batches and the
// existing session deletion trigger scopes. Independent in-memory fixture.
{
 const expireDb=new DatabaseSync(':memory:');
 expireDb.exec('PRAGMA foreign_keys=ON');
 for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())expireDb.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const bound={prepare(sql){const p=expireDb.prepare(sql);return {bind(...args){return {run:async()=>({meta:p.run(...args)})}}}},batch:async items=>{expireDb.exec('BEGIN');try{const out=[];for(const i of items)out.push(await i.run());expireDb.exec('COMMIT');return out}catch(e){expireDb.exec('ROLLBACK');throw e}}};
 const cutoff=1800000000,profile='googledrive_expiry_fixture',email='expiry@example.test',generation='fixture-generation',stamp='2026-01-01T00:00:00Z';
 expireDb.prepare('INSERT INTO drive_profiles(id,email,payload,updated,active) VALUES(?,?,?,?,1)').run(profile,email,'{}',stamp);
 expireDb.prepare('INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)').run(profile,email,'fixture-verifier','fixture-folder','fixture-file',generation);
 expireDb.prepare('INSERT INTO monitor_permissions(profile,email,mode,updated) VALUES(?,?,?,?)').run(profile,email,'full',stamp);
 for(let i=0;i<101;i++){
  expireDb.prepare('INSERT INTO owner_sessions VALUES(?,?)').run('m-exp-'+i,cutoff-100+i);
  expireDb.prepare('INSERT INTO drive_access_sessions VALUES(?,?,?,?,?)').run('d-exp-'+i,profile,email,generation,cutoff-100+i);
 }
 expireDb.prepare('INSERT INTO owner_sessions VALUES(?,?)').run('m-live',cutoff+1);
 expireDb.prepare('INSERT INTO drive_access_sessions VALUES(?,?,?,?,?)').run('d-live',profile,email,generation,cutoff+1);
 for(const [scope,id] of [['owner','m-exp-0'],['owner','m-live'],['drive','d-exp-0'],['drive','d-live']]){
  const fk=scope==='owner'?'owner_id':'drive_id';
  expireDb.prepare('INSERT INTO session_info(display_id,'+fk+',first_seen,last_seen) VALUES(?,?,?,?)').run(id,id,cutoff-200,cutoff-100);
  expireDb.prepare('INSERT INTO push_subscriptions(id,actor,endpoint,p256dh,auth,created,updated) VALUES(?,?,?,?,?,?,?)').run(id,(scope==='owner'?'console-master:':'console-delegated:')+id,'fixture-endpoint','fixture-p256dh','fixture-auth',stamp,stamp);
 }
 expireDb.prepare('INSERT INTO push_subscriptions(id,actor,endpoint,p256dh,auth,created,updated) VALUES(?,?,?,?,?,?,?)').run('site','site-fixture','fixture','fixture','fixture',stamp,stamp);
 expireDb.prepare("INSERT INTO push_deliveries(event_id,subscription_id,payload,status,next_attempt,updated) VALUES('accepted-fixture','d-exp-0','{}','accepted',?,?)").run(stamp,stamp);
 expireDb.prepare("INSERT INTO push_deliveries(event_id,subscription_id,payload,status,next_attempt,updated) VALUES('pending-fixture','d-live','{}','pending',?,?)").run(stamp,stamp);
 for(const [id,state,actor] of [['expired-pending','pending','d-exp-0'],['live-pending','pending','d-live'],['expired-applying','applying','d-exp-0']]){
  expireDb.prepare('INSERT INTO requests(id,actor,profile,run,revision,kind,value,status,created,updated,actor_session) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,'fixture',profile,'',0,'refresh','accounts',state,stamp,stamp,actor);
 }
 expireDb.prepare("INSERT INTO console_stepup(id,session_id,profile,key_created,role_updated,action,payload_hash,expires) VALUES('valid-proof','d-live',?,?,?,'/api/security/revoke','fixture-hash',?)").run(profile,generation,stamp,cutoff+120);
 await assert.rejects(pruneExpiredSessions(bound,NaN),/Invalid session cleanup time/);
 const count=table=>expireDb.prepare('SELECT COUNT(*) n FROM '+table).get().n;
 await pruneExpiredSessions(bound,cutoff*1000);
 assert.equal(count('owner_sessions'),2);assert.equal(count('drive_access_sessions'),2);
 assert(expireDb.prepare("SELECT 1 FROM owner_sessions WHERE id='m-exp-100'").get());
 assert(expireDb.prepare("SELECT 1 FROM drive_access_sessions WHERE id='d-exp-100'").get());
 assert.equal(count('session_info'),2);
 for(const id of ['m-exp-0','d-exp-0'])assert.equal(expireDb.prepare('SELECT active FROM push_subscriptions WHERE id=?').get(id).active,0);
 for(const id of ['m-live','d-live','site'])assert.equal(expireDb.prepare('SELECT active FROM push_subscriptions WHERE id=?').get(id).active,1);
 assert.equal(expireDb.prepare("SELECT status FROM requests WHERE id='expired-pending'").get().status,'cancelled');
 assert.equal(expireDb.prepare("SELECT status FROM requests WHERE id='live-pending'").get().status,'pending');
 assert.equal(expireDb.prepare("SELECT status FROM requests WHERE id='expired-applying'").get().status,'applying');
 assert.equal(expireDb.prepare("SELECT status FROM push_deliveries WHERE event_id='accepted-fixture'").get().status,'accepted');
 assert.equal(expireDb.prepare("SELECT status FROM push_deliveries WHERE event_id='pending-fixture'").get().status,'pending');
 assert.equal(count('drive_access_keys'),1);assert.equal(count('monitor_permissions'),1);
 assert(expireDb.prepare("SELECT 1 FROM console_stepup WHERE id='valid-proof' AND session_id='d-live'").get());
 await pruneExpiredSessions(bound,cutoff*1000);assert.equal(count('owner_sessions'),1);assert.equal(count('drive_access_sessions'),1);
 const before=expireDb.prepare('SELECT total_changes() n').get().n;
 await pruneExpiredSessions(bound,cutoff*1000);assert.equal(expireDb.prepare('SELECT total_changes() n').get().n,before);
 expireDb.close();
 console.log('PASS bounded expired-session cleanup, exact cutoff, valid-session/step-up preservation, scoped trigger and accepted-history retention.');
}
console.log('PASS unified roles: exact scoped dashboards, Full privilege proof binding/replay/expiry/downgrade, master CAS and session isolation, dual cookies, delegated request atomic claim/expiry/target fences, bounded rate retention; no live provider operations.');
