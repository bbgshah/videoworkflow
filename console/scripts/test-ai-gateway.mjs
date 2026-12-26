import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../worker/index.js';
import {applyRoster} from '../worker/studio.js';
import {AI_GATEWAY_CONFIG_ROW,AI_GATEWAY_OBSERVATION_ROW,projectGatewayObservation} from '../worker/ai-gateway.js';
const raw=new DatabaseSync(':memory:');
for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
let beforeRun,beforeRead,external=0;
const originalFetch=globalThis.fetch;globalThis.fetch=async()=>{external++;throw Error('Unexpected external request')};
const DB={prepare(sql){const p=raw.prepare(sql),bind=(...a)=>({first:async()=>{const r=p.get(...a);if(beforeRead)await beforeRead(sql);return r},all:async()=>({results:p.all(...a)}),run:async()=>{if(beforeRun)await beforeRun(sql);return {meta:p.run(...a)}}});return {bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{const out=[];for(const i of items)out.push(await i.run());raw.exec('COMMIT');return out}catch(e){raw.exec('ROLLBACK');throw e}}};
const base='https://console.pidailey.workers.dev',env={DB},path='/api/ai-gateway',hash=async x=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))).toString('hex'),epoch=()=>Math.floor(Date.now()/1000),token=n=>Buffer.alloc(32,n).toString('base64url');
const ownerProof=token(9),ownerToken=token(10),ownerId=await hash(ownerToken),master='__Host-pidailey_key='+ownerToken;
raw.prepare('INSERT INTO owner_key(id,salt,verifier) VALUES(1,?,?)').run('a'.repeat(64),await hash(ownerProof));
raw.prepare('INSERT INTO owner_sessions VALUES(?,?)').run(ownerId,epoch()+86400);
const A={id:'googledrive_fixture_a',email:'a@example.test',label:'Fixture A'},B={id:'googledrive_fixture_b',email:'b@example.test',label:'Fixture B'},C={id:'googledrive_fixture_c',email:'c@example.test',label:'Fixture C'};
const proof=token(22),verifier=await hash(proof);
await applyRoster(DB,{roster:[A,B,C],drives:[A,B,C].map(x=>({...x,files:[]}))});
for(const p of [A,B,C])raw.prepare('INSERT INTO drive_access_keys VALUES(?,?,?,?,?,?)').run(p.id,p.email,verifier,'folder-'+p.id,'key-'+p.id,'generation-'+p.id);
let roleSeq=0;const role=(p,mode)=>raw.prepare("INSERT INTO monitor_permissions VALUES(?,?,?,?) ON CONFLICT(profile) DO UPDATE SET mode=excluded.mode,updated=excluded.updated").run(p.id,p.email,mode,new Date(Date.now()+roleSeq++).toISOString());
role(A,'full');role(B,'read_only');
const call=(route=path,method='GET',body,who,headers={},host=base)=>worker.fetch(new Request(host+route,{method,headers:{...(method==='POST'?{origin:host,'content-type':'application/json'}:{}),...(who?{cookie:who}:{}),...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)}),env);
const login=async p=>{const r=await call('/auth/drive-unlock','POST',{email:p.email,proof});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0]};
const a=await login(A),b=await login(B),c=await login(C);
const prefs=(rev,provider=null)=>({confirmed:true,expectedRevision:rev,enabled:false,provider,model:null});
const row=()=>raw.prepare('SELECT payload,updated FROM workspace WHERE id=?').get(AI_GATEWAY_CONFIG_ROW);
const assertUnknown=v=>{assert.equal(v.engine,'fcc');assert.equal(v.capability,'text_assistance');assert.equal(v.executionReady,false);assert.equal(v.config.enabled,false);assert.equal(v.config.model,null);assert.equal(v.observedAt,null);assert.deepEqual(v.usage,{calls:null,inputTokens:null,outputTokens:null,costUsdMicros:null,period:null});assert.deepEqual(v.options.map(x=>[x.provider,x.models]),[['nvidia_nim',[]],['openrouter_free',[]]]);assert(!JSON.stringify(v).includes('@'))};
for(const who of [master,a,b]){
 const r=await call(path,'GET',undefined,who);assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);const v=await r.json();assertUnknown(v);assert.equal(v.availability,'not_configured');assert.equal(v.config.revision,0);
}
assert.equal(row(),undefined);
assert.equal((await call()).status,401);
assert.equal((await call(path,'GET',undefined,c)).status,403);
assert.equal((await call(path,'GET',undefined,master,{origin:'https://pidailey.github.io'})).status,403);
assert.equal((await call(path,'GET',undefined,master,{},'https://other.pidailey.workers.dev')).status,403);
assert.equal((await call(path+'?source=local','GET',undefined,master)).status,403);
assert.equal((await call(path,'POST',prefs(0),b)).status,403);
assert.equal((await call(path,'POST',prefs(0),c)).status,403);
assert.equal((await call(path,'POST',prefs(0),a)).status,403);
assert.equal((await call(path,'POST',prefs(0),master,{origin:'https://example.test'})).status,403);
assert.equal((await call(path,'POST',prefs(0),master,{'content-type':'text/plain'})).status,400);
for(const bad of [
 {...prefs(0),url:'http://169.254.169.254/latest/meta-data'}, {...prefs(0),endpoint:'http://localhost:8082'},
 {...prefs(0),apiKey:'fixture-secret'}, {...prefs(0),provider:'https://example.test'},
 {...prefs(0,'openrouter_free'),model:'openrouter/free'}, {...prefs(0,'nvidia_nim'),model:'org/fixture'},
 {...prefs(0),confirmed:false}, {...prefs(0),expectedRevision:-1}, {...prefs(0),expectedRevision:0.1},
 JSON.stringify({...prefs(0),extra:'z'.repeat(600)})
])assert.equal((await call(path,'POST',bad,master)).status,400);
assert.equal((await call(path,'POST',{...prefs(0,'openrouter_free'),enabled:true},master)).status,409);assert(!row());
let r=await call(path,'POST',prefs(0,'nvidia_nim'),master);assert.equal(r.status,200);let v=await r.json();assertUnknown(v);assert.equal(v.availability,'unverified');assert.equal(v.config.provider,'nvidia_nim');assert.equal(v.config.revision,1);
assert.equal((await call(path,'POST',prefs(0,'openrouter_free'),master)).status,409);
assert.equal(JSON.parse(row().payload).provider,'nvidia_nim');
const clear=()=>raw.prepare("DELETE FROM auth_rate WHERE id LIKE 'stepup:%'").run();
const step=async body=>{clear();const r=await call('/api/security/step-up/challenge','POST',{action:path,payloadHash:await hash(JSON.stringify(body))},a);assert.equal(r.status,200);return (await r.json()).challenge};
const finish=(body,code)=>call(path,'POST',body,a,{'X-Console-Step-Up':code,'X-Console-Step-Up-Proof':proof});
let body=prefs(1,'openrouter_free'),code=await step(body);
assert.equal((await finish(prefs(1,'nvidia_nim'),code)).status,403);
assert.equal((await finish(body,code)).status,200);assert.equal(JSON.parse(row().payload).revision,2);
assert.equal((await finish(body,code)).status,403);
body=prefs(2,null);code=await step(body);
beforeRun=async sql=>{if(sql.startsWith('UPDATE workspace SET payload=')){beforeRun=null;role(A,'read_only')}};
assert.equal((await finish(body,code)).status,403);assert.equal(JSON.parse(row().payload).revision,2);
role(A,'full');
beforeRead=async sql=>{if(sql.includes('AS configId')){beforeRead=null;role(A,'none')}};
assert.equal((await call(path,'GET',undefined,a)).status,403);role(A,'full');
beforeRun=async sql=>{if(sql.startsWith('UPDATE workspace SET payload=')){beforeRun=null;const q=JSON.parse(row().payload);q.revision+=1;raw.prepare('UPDATE workspace SET payload=? WHERE id=?').run(JSON.stringify(q),AI_GATEWAY_CONFIG_ROW)}};
assert.equal((await call(path,'POST',prefs(2,null),master)).status,409);assert.equal(JSON.parse(row().payload).revision,3);
const observedAt=new Date().toISOString(),catalog={verified:true,purpose:'public_synthetic_benchmark',provider:'openrouter_free',model:'fixture/model:free'},observation={schema:1,source:'private_runner_verified',provider:catalog.provider,model:catalog.model,observedAt,availability:'available',usage:{calls:0,inputTokens:0,outputTokens:0,costUsdMicros:1,period:'benchmark_session'}};
const obsRow=x=>({payload:JSON.stringify(x),updated:observedAt});
assert.equal(projectGatewayObservation(obsRow(observation)),null);
assert.equal(projectGatewayObservation(obsRow(observation),{...catalog,verified:false}),null);
assert.equal(projectGatewayObservation(obsRow(observation),{...catalog,model:'openrouter/free'}),null);
assert.equal(projectGatewayObservation(obsRow({...observation,source:'browser'}),catalog),null);
assert.deepEqual(projectGatewayObservation(obsRow(observation),catalog).usage,observation.usage);
assert.equal(projectGatewayObservation(obsRow(observation),catalog).availability,'verified');
assert.equal(projectGatewayObservation(obsRow(observation),catalog,Date.now()+25*3600000).availability,'stale');
assert.equal(projectGatewayObservation(obsRow({...observation,usage:{...observation.usage,calls:-1,inputTokens:'0',outputTokens:1e20,costUsdMicros:null}}),catalog).usage.calls,null);
assert.equal(projectGatewayObservation(obsRow({...observation,usage:{...observation.usage,apiKey:'fixture'}}),catalog),null);
raw.prepare('INSERT INTO workspace VALUES(?,?,?)').run(AI_GATEWAY_OBSERVATION_ROW,JSON.stringify(observation),observedAt);
v=await (await call(path,'GET',undefined,b)).json();assertUnknown(v);assert.equal(v.availability,'unverified');
raw.prepare('UPDATE workspace SET payload=? WHERE id=?').run(JSON.stringify({...JSON.parse(row().payload),enabled:true,secret:'fixture-not-a-key'}),AI_GATEWAY_CONFIG_ROW);
r=await call(path,'GET',undefined,master);assert.equal(r.status,503);assert(!(await r.text()).includes('fixture-not-a-key'));
assert.equal((await call(path,'POST',prefs(3),master)).status,503);
assert.equal(external,0);globalThis.fetch=originalFetch;
console.log('PASS: gateway exact cookie/role/step-up/CSRF/CAS, SSRF and disabled activation, no browser telemetry, zero vs unknown, no external requests.');
