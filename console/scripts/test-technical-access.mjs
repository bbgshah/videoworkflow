import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../worker/index.js';
import {applyRoster} from '../worker/studio.js';
const raw=new DatabaseSync(':memory:');
for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
let beforeRun,beforeProviderRead,providerReads=0;
const DB={prepare(sql){const p=raw.prepare(sql),bind=(...a)=>({first:async()=>{const result=p.get(...a);if(a.includes('provider_observations')){providerReads++;if(beforeProviderRead)await beforeProviderRead()}return result},all:async()=>({results:p.all(...a)}),run:async()=>{if(beforeRun)await beforeRun(sql);return {meta:p.run(...a)}}});return {bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{const out=[];for(const i of items)out.push(await i.run());raw.exec('COMMIT');return out}catch(e){raw.exec('ROLLBACK');throw e}}};
const base='https://console.pidailey.workers.dev',env={DB};
const hash=async x=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))).toString('hex');
const epoch=()=>Math.floor(Date.now()/1000);
const ownerToken=Buffer.alloc(32,51).toString('base64url'),ownerId=await hash(ownerToken),ownerCookie='__Host-pidailey_key='+ownerToken;
raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(ownerId,epoch()+86400);
const A={id:'googledrive_fixture_a',email:'a@example.test',label:'Fixture A'},B={id:'googledrive_fixture_b',email:'b@example.test',label:'Fixture B'},C={id:'googledrive_fixture_c',email:'c@example.test',label:'Fixture C'};
await applyRoster(DB,{roster:[A,B,C],drives:[]});
const proof=Buffer.alloc(32,3).toString('base64url'),verifier=await hash(proof);
for(const p of [A,B,C])raw.prepare('INSERT INTO drive_access_keys VALUES(?,?,?,?,?,?)').run(p.id,p.email,verifier,'folder-'+p.id,'key-'+p.id,'generation-'+p.id);
const call=(path,method='GET',data,cookie=null,head={})=>worker.fetch(new Request(base+path,{method,headers:{...(method==='POST'?{origin:base,'content-type':'application/json'}:{}),...(cookie?{cookie}:{}),...head},body:data===undefined?undefined:JSON.stringify(data)}),env);
const path='/api/drive-key/lifecycle';
const login=async p=>{const r=await call('/auth/drive-unlock','POST',{email:p.email,proof});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]};

const a=await login(A), b=await login(B), c=await login(C);
const now=()=>new Date().toISOString(),setRole=(p,mode)=>raw.prepare("INSERT INTO monitor_permissions(profile,email,mode,updated) VALUES(?,?,?,?) ON CONFLICT(profile) DO UPDATE SET mode=excluded.mode,updated=excluded.updated").run(p.id,p.email,mode,now());
setRole(A,'full');setRole(B,'read_only');
for(const suffix of ['', '/code','/config','/test','/delete']){
 const route='/api/discord/notifications'+suffix;
 for(const [who,status] of [[a,suffix?403:200],[b,suffix?403:200],[c,403]]){
  if(who===a&&suffix==='/test')continue; // explicit Full test is covered below with valid state
  assert.equal((await call(route,suffix?'POST':'GET',suffix?{confirmed:true}:undefined,who)).status,status)
 }
 assert.equal((await call(route,suffix?'POST':'GET',suffix?{confirmed:true}:undefined,null)).status,401)
}
// Optional provider observations are actual-owner canonical-cookie data.
{
 const route='/api/cloudflare-stats',at=new Date().toISOString(),reset=new Date(Date.now()+600000).toISOString();
 const snapshot={schema:1,observedAt:at,github:{source:'github_oauth_rate_limit',period:'current_rate_limit_window',observedAt:at,buckets:{core:{limit:100,used:3,remaining:97,resetAt:reset},graphql:null,search:null,code_search:null}},drive:null,vidiq:null};
 const get=who=>call(route,'GET',undefined,who);
 const store=value=>raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('provider_observations',?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated").run(JSON.stringify(value),at);
 assert.equal((await(await get(ownerCookie)).json()).providerObservations,undefined);
 store(snapshot);let n=providerReads;
 for(const [who,code] of [[a,200],[b,200],[c,403],[null,401]]){
  const r=await get(who);assert.equal(r.status,code);const data=await r.json();if(who===a||who===b)assert.equal(data.providerObservations.github.buckets.core.remaining,97);else assert.equal(data.providerObservations,undefined)
 }
 n+=2;assert.equal(providerReads,n); // no row access by None or anonymous
 let r=await call(route,'GET',undefined,ownerCookie,{origin:'https://pidailey.github.io'});assert.equal(r.status,403);assert.equal(providerReads,n);
 r=await call(route,'GET',undefined,ownerCookie,{origin:'https://else.test'});assert.equal(r.status,401);assert.equal(providerReads,n);
 r=await get(ownerCookie);assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
 const view=await r.json();assert.equal(view.providerObservations.github.buckets.core.remaining,97);assert.equal(view.providerObservations.github.buckets.core.status,'observed');assert.equal(view.providerObservations.drive,null);assert.equal(providerReads,n+1);
 const saved=raw.prepare("SELECT payload,updated FROM workspace WHERE id='provider_observations'").get();
 assert.notEqual((await call(route,'POST',snapshot,ownerCookie)).status,200);
 assert.deepEqual(raw.prepare("SELECT payload,updated FROM workspace WHERE id='provider_observations'").get(),saved);
 store({...snapshot,token:'fixture-private'});r=await get(ownerCookie);assert.equal(r.status,200);assert.equal((await r.json()).providerObservations,undefined);
 // Check actual owner still holds a live session after the optional read.
 store(snapshot);beforeProviderRead=async()=>{beforeProviderRead=null;raw.prepare('DELETE FROM owner_sessions WHERE id=?').run(ownerId)};
 r=await get(ownerCookie);assert.equal(r.status,401);assert.equal((await r.json()).providerObservations,undefined);
 raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(ownerId,epoch()+86400);
 raw.prepare("DELETE FROM workspace WHERE id='provider_observations'").run();
 console.log('PASS: provider observation GET canonical Full/Read-only, None denied, strict projection, no mutation and session revocation race');
}
// Discord identity is separate from delegated technical/monitor access.
{
 const route='/api/discord/verify',request={confirmed:true},bot={ok:true,health:'verified',id:'123456789012345678',username:'synthetic_bot',bot:true};
 let calls=0;
 const clearCooldown=()=>raw.prepare("DELETE FROM workspace WHERE id='discord_identity_cooldown'").run();
 const at=(cookie=ownerCookie,body=request,headers={})=>call(route,'POST',body,cookie,headers);
 const ok=async()=>{const r=await at();assert.equal(r.status,200);assert.deepEqual(await r.json(),bot);assert.equal(r.headers.get('cache-control'),'private, no-store')};
 let r=await at();assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false,health:'not_configured'});
 env.DISCORD_IDENTITY={verify:async(...args)=>{assert.equal(args.length,0);calls++;return {...bot,extra:'DO-NOT-RETURN',token:'fixture-only'}}};
 for(const [cookie,status] of [[b,403],[c,403],[null,401]])assert.equal((await at(cookie)).status,status);
 for(const origin of ['https://else.test','https://pidailey.github.io',''])assert.equal((await at(ownerCookie,request,{origin})).status,403);
 assert.equal((await call(route,'GET',undefined,ownerCookie,{origin:base})).status,405);
 for(const body of [null,{}, {confirmed:false},{confirmed:true,token:'fixture-only'}])assert.equal((await at(ownerCookie,body)).status,400);
 assert.equal((await at(ownerCookie,request,{'content-type':'text/plain'})).status,400);
 assert.equal((await call(route+'?other=x','POST',request,ownerCookie)).status,400);
 assert.equal(calls,0);assert(!raw.prepare("SELECT 1 FROM workspace WHERE id='discord_identity_cooldown'").get());
 const quotaTime=new Date().toISOString();
 raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('cloudflare_stats',?,?)").run(JSON.stringify({checkedAt:quotaTime,window:{todayUTC:quotaTime.slice(0,10)},workers:{today:{requests:95000}},limits:{requestsDaily:100000}}),quotaTime);
 r=await at();assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false,health:'deferred_quota'});assert.equal(calls,0);assert(!raw.prepare("SELECT 1 FROM workspace WHERE id='discord_identity_cooldown'").get());
 raw.prepare("DELETE FROM workspace WHERE id='cloudflare_stats'").run();

 const full=await at(a);assert.equal(full.status,200);assert.deepEqual(await full.json(),bot);assert.equal(calls,1);clearCooldown();calls=0;
 await ok();assert.equal(calls,1);
 r=await at();assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'60');assert.deepEqual(await r.json(),{ok:false,health:'cooldown'});assert.equal(calls,1);
 const stored=raw.prepare("SELECT payload,updated FROM workspace WHERE id='discord_identity_cooldown'").get();assert.equal(stored.payload,'{}');assert(Number.isFinite(Date.parse(stored.updated)));
 clearCooldown();const parallel=await Promise.all([at(),at()]);assert.deepEqual(parallel.map(x=>x.status).sort(),[200,429]);assert.equal(calls,2);
 for(const health of ['not_configured','authorization_failed','rate_limited','invalid_identity_response','unavailable']){
  clearCooldown();env.DISCORD_IDENTITY.verify=async()=>({ok:false,health,error:'fixture-only'});
  r=await at();assert.equal(r.status,['not_configured','unavailable'].includes(health)?503:200);assert.deepEqual(await r.json(),{ok:false,health})
 }
 clearCooldown();env.DISCORD_IDENTITY.verify=async()=>{throw Error('fixture-only')};r=await at();assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false,health:'unavailable'});
 clearCooldown();env.DISCORD_IDENTITY.verify=async()=>({...bot,bot:false,username:'<not-a-bot>'});r=await at();assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false,health:'unavailable'});
 // Revocation before atomic claim prevents any network call.
 clearCooldown();let invoked=0;env.DISCORD_IDENTITY.verify=async()=>{invoked++;return bot};
 beforeRun=async sql=>{if(sql.includes('discord_identity_cooldown')){beforeRun=null;raw.prepare('DELETE FROM owner_sessions WHERE id=?').run(ownerId)}};
 assert.equal((await at()).status,401);assert.equal(invoked,0);assert(!raw.prepare("SELECT 1 FROM workspace WHERE id='discord_identity_cooldown'").get());
 raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(ownerId,epoch()+86400);
 // Revocation during RPC prevents release of even the sanitized identity.
 env.DISCORD_IDENTITY.verify=async()=>{invoked++;raw.prepare('DELETE FROM owner_sessions WHERE id=?').run(ownerId);return bot};
 assert.equal((await at()).status,401);assert.equal(invoked,1);
 raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(ownerId,epoch()+86400);
 clearCooldown();delete env.DISCORD_IDENTITY;
 console.log('PASS: Discord verification Full only, exact origin/body and single rolling durable cooldown, no raw data, failure and revocation race');
}
const stepped=async(path,body,who=a)=>{
 if(who===ownerCookie)return call(path,'POST',body,who);
 raw.prepare("DELETE FROM auth_rate WHERE id LIKE 'stepup:%'").run();
 const challenge=await call('/api/security/step-up/challenge','POST',{action:path,payloadHash:await hash(JSON.stringify(body))},who);
 if(challenge.status!==200)return challenge;
 const {challenge:code}=await challenge.json();
 return call(path,'POST',body,who,{'X-Console-Step-Up':code,'X-Console-Step-Up-Proof':proof})
};
const roles='/api/monitor-permissions',lifecycle=path;
const list=async (p,who=ownerCookie)=>{const r=await call(p,'GET',undefined,who);assert.equal(r.status,200);return r.json()};
const change=async (p,mode,who=a,revision=null)=>stepped(roles,{profile:p.id,mode,revision:revision??(await list(roles,ownerCookie)).permissions.find(x=>x.profile===p.id).revision,confirmed:true},who);
const keyAction=async(p,action,who=a,rev=null)=>stepped(lifecycle,{profile:p.id,action,revision:rev??(await list(lifecycle,ownerCookie)).accounts.find(x=>x.profile===p.id).revision,confirmed:true},who);
const getPaths=['/api/reliability','/api/native-sync','/api/cloudflare-stats',roles,lifecycle,'/api/drive-key/rotations'];
for(const p of getPaths){assert.equal((await call(p,'GET',undefined,a)).status,200,p);assert.equal((await call(p,'GET',undefined,b)).status,200,p);assert.equal((await call(p,'GET',undefined,c)).status,403,p);assert.equal((await call(p)).status,401,p)}
assert.equal((await list('/api/dashboard',a)).profiles.length,3);
assert.equal((await list('/api/dashboard',b)).account,B.id);
assert.equal((await list('/api/dashboard',c)).account,C.id);
const tech=await list('/api/reliability',a);
assert(tech.sessionInfo&&tech.sessionInfo.sessions.some(x=>x.scope==='drive'&&x.profile===A.id&&x.current&&Number.isSafeInteger(x.loginAt)));
assert(tech.sessionInfo.sessions.some(x=>x.scope==='owner'&&x.loginAt===null));
assert(!JSON.stringify(tech.sessionInfo).includes(verifier));assert(!JSON.stringify(tech.sessionInfo).includes(ownerId));assert(!JSON.stringify(tech.sessionInfo).includes(A.email));
const readOnlyInfo=(await list('/api/reliability',b)).sessionInfo;
assert(readOnlyInfo.sessions.some(x=>x.scope==='drive'&&x.profile===B.id&&x.current));assert(readOnlyInfo.sessions.every(x=>x.current));
assert('providerRegistry' in tech);assert.deepEqual(tech.checkpoints,[]);assert.deepEqual(tech.queue.recent,[]);assert.deepEqual(tech.sources.map(x=>x.source),['github','drive','cloudflare']);
for(const [p,body] of [[roles,{profile:C.id,mode:'full',revision:'0'.repeat(64),confirmed:true}],[lifecycle,{profile:C.id,action:'revoke',revision:'0'.repeat(64),confirmed:true}],['/api/drive-key/rotate',{profile:C.id,confirmed:true}],['/api/security/revoke',{profile:C.id,scope:'drive',confirmed:true}],['/api/native-sync',{source:'cloudflare'}],['/api/reliability/retry',{source:'cloudflare',confirmed:true}]])assert.equal((await call(p,'POST',body,b)).status,403,p);
for(const [p,method,body,status] of [['/api/reliability/checkpoint','GET',undefined,400],['/api/planner-drafts','GET',undefined,200],['/api/request','POST',{},400],['/api/security/rotate-owner','POST',{},403],['/api/security/revoke','POST',{scope:'owner',confirmed:true},403],['/api/security/revoke','POST',{scope:'drive',confirmed:true},403],['/api/native-sync','POST',{source:'all'},202],['/api/native-sync','POST',{source:'drive'},202],['/api/reliability/retry','POST',{source:'github',confirmed:true},409],['/api/reliability/retry','POST',{source:'drive',confirmed:true},409]])assert.equal((await call(p,method,body,a)).status,status,p);
assert.equal((await call(lifecycle,'POST',{profile:C.id,action:'revoke',revision:'0'.repeat(64),confirmed:true},a,{origin:'https://else.test'})).status,403);
assert.equal((await change(C,'read_only')).status,200);
assert.equal((await call(lifecycle,'GET',undefined,c)).status,200);
assert.equal((await change(C,'full',c)).status,403);
assert.equal((await change(C,'none')).status,200);
assert.equal((await call(lifecycle,'GET',undefined,c)).status,403);
// Current actor loses permission between read and CAS: no role escalation and
// no exact provider action may be queued. Explicit owner can restore.
beforeRun=async sql=>{if(sql.includes('INSERT INTO monitor_permissions')){beforeRun=null;setRole(A,'read_only')}};
assert.equal((await change(C,'full')).status,403);
assert.equal(raw.prepare('SELECT mode FROM monitor_permissions WHERE profile=?').get(C.id).mode,'none');
setRole(A,'full');
beforeRun=async sql=>{if(sql.includes('INSERT INTO drive_key_lifecycle')){beforeRun=null;setRole(A,'none')}};
assert.equal((await keyAction(C,'revoke')).status,409);
assert(raw.prepare('SELECT 1 FROM drive_access_keys WHERE profile=?').get(C.id));
setRole(A,'full');
beforeRun=async sql=>{if(sql.includes('INSERT OR IGNORE INTO drive_key_rotations')){beforeRun=null;setRole(A,'read_only')}};
assert.equal((await stepped('/api/drive-key/rotate',{profile:C.id,confirmed:true},a)).status,403);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_key_rotations').get().n,0);
setRole(A,'full');
beforeRun=async sql=>{if(sql.includes('DELETE FROM drive_access_sessions WHERE profile=')){beforeRun=null;setRole(A,'none')}};
assert.equal((await stepped('/api/security/revoke',{profile:B.id,scope:'drive',confirmed:true},a)).status,403);
assert.equal((await call('/api/dashboard','GET',undefined,b)).status,200);
setRole(A,'full');
assert.equal((await stepped('/api/security/revoke',{profile:B.id,scope:'drive',confirmed:true},a)).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,b)).status,401);
const b2=await login(B);
assert.equal((await keyAction(B,'revoke')).status,202);
assert.equal((await call('/api/dashboard','GET',undefined,b2)).status,401);
assert.equal((await keyAction(B,'generate')).status,409);
raw.prepare("UPDATE drive_key_lifecycle SET status='revoked' WHERE email=?").run(B.email);
assert.equal((await keyAction(B,'generate')).status,202);
assert.equal((await stepped('/api/drive-key/rotate',{profile:C.id,confirmed:true},a)).status,202);
assert.equal((await keyAction(C,'revoke')).status,409);
// Self role demotion takes effect immediately, but never revokes master owner.
assert.equal((await change(A,'read_only')).status,200);
assert.equal((await call('/api/drive-key/rotate','POST',{profile:A.id,confirmed:true},a)).status,403);
assert.equal((await call(lifecycle,'GET',undefined,a)).status,200);
assert.equal((await change(A,'full',ownerCookie)).status,200);
const a2=await login(A);
assert.equal((await stepped('/api/security/revoke',{profile:A.id,scope:'drive',confirmed:true},a)).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,a)).status,401);
assert.equal((await call('/api/dashboard','GET',undefined,a2)).status,401);
assert.equal((await call('/api/dashboard','GET',undefined,ownerCookie)).status,200);
// Actual owner proof issuance records only successful explicit authentication.
const ownerProof=Buffer.alloc(32,13).toString('base64url'),ownerVerifier=await hash(ownerProof);
raw.prepare("INSERT INTO owner_key(id,salt,verifier) VALUES(1,'synthetic-salt',?)").run(ownerVerifier);
const ownerLogin=await call('/auth/unlock','POST',{proof:ownerProof},null,{'user-agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1'});
assert.equal(ownerLogin.status,200);const freshOwner=ownerLogin.headers.get('set-cookie').split(';')[0];
const info=(await list('/api/reliability',freshOwner)).sessionInfo;
const own=info.sessions.find(x=>x.current);assert.equal(own.scope,'owner');assert.equal(own.browser,'Safari');assert.equal(own.os,'iOS');assert(Number.isSafeInteger(own.loginAt));
assert(!JSON.stringify(info).includes(ownerProof));
const beforeLogout=raw.prepare('SELECT COUNT(*) n FROM session_info').get().n;
assert.equal((await call('/auth/lock','POST',undefined,freshOwner)).status,200);
assert.equal(raw.prepare('SELECT COUNT(*) n FROM session_info').get().n,beforeLogout-1);
const a3=await login(A);
raw.prepare("UPDATE workspace SET updated='2000-01-01T00:00:00Z' WHERE id='drive_roster'").run();
assert.notEqual((await call(lifecycle,'GET',undefined,a3)).status,200);
assert.notEqual((await keyAction(A,'revoke',a3,'0'.repeat(64))).status,202);
await applyRoster(DB,{roster:[A,B,C],drives:[]});
assert.equal((await keyAction(A,'revoke',a3)).status,202);
assert.equal((await call('/api/dashboard','GET',undefined,a3)).status,401);
assert.equal((await call('/api/dashboard','GET',undefined,ownerCookie)).status,200);
assert.equal((await call('/api/dashboard','GET',undefined,c)).status,200);
console.log('PASS: unified Full/Read-only/None matrix, exact selected Drive controls, current-role atomic CAS, self demotion/revoke, root credential safety');
