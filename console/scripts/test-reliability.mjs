import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
import worker,{processInbox,githubRuns} from '../worker/index.js';
const raw=new DatabaseSync(':memory:');
for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
const DB={prepare(sql){const p=raw.prepare(sql);const bind=(...a)=>({first:async()=>p.get(...a),all:async()=>({results:p.all(...a)}),run:async()=>({meta:p.run(...a)})});return{bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{const r=[];for(const item of items)r.push(await item.run());raw.exec('COMMIT');return r}catch(e){raw.exec('ROLLBACK');throw e}}};
const env={DB,GITHUB_WEBHOOK_SECRET:'only-a-fictitious-webhook-secret-for-regression-test'};
const base='https://studio.test',origin='https://pidailey.github.io',shaA='a'.repeat(40),shaB='b'.repeat(40),shaC='c'.repeat(40);
const proof=Buffer.alloc(32,7).toString('base64url'),newProof=Buffer.alloc(32,9).toString('base64url');
const hash=async s=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex');
raw.prepare('INSERT INTO owner_key(id,salt,verifier) VALUES(1,?,?)').run('fixture-salt',await hash(proof));
const req=(p,m='GET',d=null,h={},ctx)=>worker.fetch(new Request(base+p,{method:m,headers:{origin,...h,...(m==='POST'?{'content-type':'application/json'}:{})},body:d?JSON.stringify(d):undefined}),env,ctx);
let ownerToken=(await(await req('/auth/unlock','POST',{proof})).json()).token;
const ownerHeaders=()=>({authorization:'Bearer '+ownerToken});
const run={run:'example',topic:'Original idea',format:'short',version:4,revision:1,steps:{'01-research':{state:'pending'},'09-render-qa':{state:'pending'}},approvals:{render:'pending'},artifacts:[]};
const profile={id:'googledrive_fixture',email:'account@example.test',label:'Drive'};
const queue=(id,payload,at=new Date().toISOString())=>raw.prepare("INSERT INTO sync_inbox(id,payload,status,created,updated) VALUES(?,?,'pending',?,?)").run(id,JSON.stringify(payload),at,at);
const status=id=>raw.prepare('SELECT status,attempts,next_attempt,payload,failure_kind,result FROM sync_inbox WHERE id=?').get(id);
const workflow=()=>JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='workflow'").get().payload);
const actualFetch=globalThis.fetch;
let branch=shaA,listing=['example'],readCount=0,providerCalls=0,httpError=0,retryHeader='300',immutableState={...run},badRunsTree=null;
const rootTree='e'.repeat(40),runsTree='f'.repeat(40);
const githubFetch=async url=>{
 const u=new URL(url);providerCalls++;
 if(httpError)return Response.json({error:'unavailable'},{status:httpError,headers:httpError===429?{'Retry-After':retryHeader}:{}});
 if(u.hostname==='api.github.com'){assert(u.pathname.startsWith('/repos/pidailey/videoworkflow/'));
  if(u.pathname.endsWith('/git/ref/heads/main'))return Response.json({ref:'refs/heads/main',object:{sha:branch,type:'commit'}});
  if(u.pathname.endsWith('/git/commits/'+branch))return Response.json({sha:branch,tree:{sha:rootTree}});
  if(u.pathname.endsWith('/git/trees/'+rootTree))return Response.json({sha:rootTree,truncated:false,tree:[{type:'tree',mode:'040000',path:'runs',sha:runsTree}]});
  if(u.pathname.endsWith('/git/trees/'+runsTree))return Response.json(badRunsTree||{sha:runsTree,truncated:false,tree:listing.map(path=>({path,type:'tree',mode:'040000',sha:'1'.repeat(40)}))});
  throw Error('Unexpected GitHub request');
 }
 assert.equal(u.hostname,'raw.githubusercontent.com');assert(u.pathname.startsWith('/pidailey/videoworkflow/'));assert(u.pathname.includes('/'+branch+'/runs/example/'));readCount++;
 return Response.json(u.pathname.endsWith('/state.json')?immutableState:{artifacts:[]});
};
globalThis.fetch=githubFetch;
try{
 // Initial complete trusted coordinator observation; no provider work.
 let at=new Date().toISOString();
 queue('coord-start',{runs:[run],qa:{},roster:[profile],drives:[{...profile,files:[]}],githubHead:shaA,observedAt:at},at);
 await processInbox(env);assert.equal(status('coord-start').status,'done');assert.equal(workflow().runs.length,1);
 // Malformed/truncated or nonregular runs trees cannot imply deletion.
 branch=shaB;badRunsTree={sha:runsTree,truncated:true,tree:[]};
 queue('native:github:truncated-tree',{native:'github'});await processInbox(env);
 assert.equal(status('native:github:truncated-tree').status,'failed');assert.equal(workflow().runs.length,1);
 badRunsTree=null;branch=shaA;
 assert.equal((await req('/api/request','POST',{kind:'render_backend',value:'internal',profile:profile.id,run:run.run,revision:1,confirmed:true},ownerHeaders())).status,200);
 const pending=raw.prepare("SELECT id FROM requests WHERE status='pending'").get().id;
 const eventId=raw.prepare('SELECT id FROM handoffs LIMIT 1').get().id;
 raw.prepare("INSERT INTO push_deliveries(event_id,subscription_id,payload,status,attempts,next_attempt,updated) VALUES(?,?,?,'pending',0,?,?)").run(eventId,'dummy','{}',at,at);
 // Signed deletion arrives late, and reads current main (not older after SHA).
 const hookEvent={repository:{full_name:'pidailey/videoworkflow',id:1510420184,owner:{id:316597086}},ref:'refs/heads/main',after:shaA,commits:[{removed:['runs/example/state.json','runs/example/artifacts.json']}]};
 assert.deepEqual(githubRuns(hookEvent),['example']);
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.GITHUB_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 async function signedHook(event,id){
  const body=JSON.stringify(event),sig='sha256='+Buffer.from(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(body))).toString('hex');
  return worker.fetch(new Request(base+'/hooks/github',{method:'POST',headers:{'X-Hub-Signature-256':sig,'X-GitHub-Event':'push','X-GitHub-Delivery':id},body}),env)
 }
 const deletionID='12345678-0000-0000-0000-000000000001';
 branch=shaB;listing=[];
 assert.equal((await signedHook(hookEvent,deletionID)).status,202);await processInbox(env);
 assert.equal(status('github:'+deletionID).status,'done');assert.equal(workflow().runs.length,0);assert.equal(readCount,0);
 const observation=()=>JSON.parse(raw.prepare("SELECT payload FROM workspace WHERE id='github_observation'").get().payload);
 const nativeProof=observation().nativeEvidence;assert.equal(nativeProof.schema,1);assert.equal(nativeProof.runsTree,runsTree);assert.match(nativeProof.projectionSha256,/^[a-f0-9]{64}$/);
 // Same-head stamped coordinator enrichment preserves trusted proof; injected
 // evidence cannot overwrite the verified tree or survive a changed commit.
 const cacheAt=new Date().toISOString();queue('coord-same-tree',{runs:[],githubHead:shaB,observedAt:cacheAt,nativeEvidence:{schema:1,runsTree:'2'.repeat(40)}},cacheAt);
 await processInbox(env);assert.equal(status('coord-same-tree').status,'done');assert.deepEqual(observation().nativeEvidence,nativeProof);
 let cachedCalls=providerCalls;queue('native:github:cache-tree',{native:'github'});await processInbox(env);
 assert.equal(status('native:github:cache-tree').status,'done');assert.equal(providerCalls-cachedCalls,1);

 assert.equal(raw.prepare('SELECT status FROM requests WHERE id=?').get(pending).status,'cancelled');
 assert.equal(raw.prepare('SELECT status FROM push_deliveries WHERE event_id=?').get(eventId).status,'failed');
 let dash=await(await req('/api/dashboard','GET',null,ownerHeaders())).json();
 assert.equal(dash.events.length,0);assert.equal(dash.historicalEvents.length,1);
 // A job that was held earlier must not revive a removed run.
 queue('coord-old',{runs:[run],githubHead:shaA,observedAt:'2020-01-01T00:00:00.000Z'},'2020-01-01T00:00:00.000Z');
 await processInbox(env);assert.equal(status('coord-old').failure_kind,'stale');assert.equal(workflow().runs.length,0);
 // A delayed old snapshot created later, but without immutable HEAD evidence,
 // cannot resurrect deleted state when GitHub is temporarily inaccessible.
 httpError=503;queue('coord-legacy',{runs:[run],qa:{}});
 await processInbox(env);assert.equal(status('coord-legacy').status,'done');assert.equal(workflow().runs.length,0);
 // Permission denial is terminal, not interpreted as an empty run listing.
 httpError=403;queue('native:github:denied',{native:'github'});
 await processInbox(env);assert.equal(status('native:github:denied').status,'failed');assert.equal(status('native:github:denied').failure_kind,'permission');
 // 429 backoff honors Retry-After, three bounded attempts; scrub terminal payload.
 httpError=429;const flaky='native:github:rate-limited';queue(flaky,{native:'github'});await processInbox(env);
 assert.equal(status(flaky).status,'pending');assert(Date.parse(status(flaky).next_attempt)-Date.now()>295000);
 await processInbox(env);assert.equal(status(flaky).attempts,1);
 for(let i=0;i<2;i++){if(i===1)retryHeader='90000';raw.prepare('UPDATE sync_inbox SET next_attempt=? WHERE id=?').run('2020-01-01T00:00:00Z',flaky);await processInbox(env)}
 assert.equal(status(flaky).status,'failed');assert.equal(status(flaky).attempts,3);assert.equal(status(flaky).payload,'{}');
 const terminalUntil=status(flaky).next_attempt;
 assert(Date.parse(terminalUntil)-Date.now()>89990000);
 let callsBefore=providerCalls;
 const deferred=await(await req('/api/native-sync','POST',{source:'github'},ownerHeaders())).json();
 assert.equal(deferred.jobs[0].status,'deferred_backoff');assert.equal(deferred.jobs[0].nextAttempt,terminalUntil);
 assert.equal((await req('/api/reliability/retry','POST',{source:'github',confirmed:true},ownerHeaders())).status,429);
 const duringID='12345678-0000-0000-0000-000000000003';
 assert.equal((await signedHook(hookEvent,duringID)).status,202);
 assert.equal(status('github:'+duringID).next_attempt,terminalUntil);
 // A pre-existing queued native job gets moved to the cooldown without
 // taking an attempt; verified connector snapshot proceeds normally.
 queue('native:github:already-waiting',{native:'github'},new Date(Date.now()-10).toISOString());
 let seenAt=new Date().toISOString();
 queue('coord-during-backoff',{runs:[],qa:{},githubHead:shaB,observedAt:seenAt},seenAt);
 await processInbox(env);
 assert.equal(status('native:github:already-waiting').attempts,0);
 assert.equal(status('native:github:already-waiting').next_attempt,terminalUntil);
 assert.equal(status('coord-during-backoff').status,'done');assert.equal(providerCalls,callsBefore);
 const cooldownView=await(await req('/api/reliability','GET',null,ownerHeaders())).json();
 assert.equal(cooldownView.sources.find(s=>s.source==='github').cooldownUntil,terminalUntil);
 // Fixture: advance only the synthetic provider's horizon before retrying.
 raw.prepare("UPDATE sync_inbox SET next_attempt=? WHERE id IN (?, ?, ?)").run('2020-01-01T00:00:00Z',flaky,'github:'+duringID,'native:github:already-waiting');
 httpError=0;retryHeader='300';await processInbox(env);await processInbox(env);
 assert.equal(status('github:'+duringID).status,'done');
 assert.equal(status('native:github:already-waiting').status,'done');

 // Owner-only status/backup and free-tier guards use measured current usage.
 let reliability=await(await req('/api/reliability','GET',null,ownerHeaders())).json();
 assert(reliability.providerRegistry.stale);assert(reliability.providerRegistry.items.every(i=>i.status==='unknown'));
 const metadata={schema:1,observedAt:new Date().toISOString(),items:[{toolkit:'github',status:'connected',privateAccounts:1,email:'private@example.test',id:'private-account'},{toolkit:'gmail',status:'not_connected',privateAccounts:0},{toolkit:'vidiq_mcp',status:'connected',privateAccounts:0},{toolkit:'malicious',status:'connected',privateAccounts:999}]};
 raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('provider_registry',?,?)").run(JSON.stringify(metadata),metadata.observedAt);
 reliability=await(await req('/api/reliability','GET',null,ownerHeaders())).json();
 assert.equal(reliability.providerRegistry.stale,false);
 assert.equal(reliability.providerRegistry.items.find(i=>i.toolkit==='github').status,'connected');
 assert.equal(reliability.providerRegistry.items.find(i=>i.toolkit==='gmail').status,'not_connected');
 assert.equal(reliability.providerRegistry.items.find(i=>i.toolkit==='vidiq_mcp').status,'unknown');
 assert(!JSON.stringify(reliability.providerRegistry).includes('private@example.test'));
 assert(!JSON.stringify(reliability.providerRegistry).includes('private-account'));
 assert(!JSON.stringify(reliability.providerRegistry).includes('malicious'));
 assert.equal(reliability.mailDelivery.available,true);
 assert.equal(reliability.mailDelivery.totals.sent,0);
 assert.deepEqual(reliability.mailDelivery.loginSecurity,{accepted:0,lastAccepted:null,unresolved:{pending:0,sending:0,uncertain:0}});
 const mailInsert=raw.prepare('INSERT INTO project_mail_events(event_key,profile,recipient,kind,template_version,status,created,updated,message_id) VALUES(?,?,?,?,?,?,?,?,?)');
 const mailAt=new Date().toISOString(),loginAt=new Date(Date.now()-5*60000).toISOString(),earlierLoginAt=new Date(Date.now()-3600000).toISOString(),oldMailAt='2020-01-01T00:00:00Z';
 mailInsert.run('private-ref-1','private-profile','private@example.test','welcome',1,'sent',mailAt,mailAt,'private-provider-message');
 // Multiple accepted logins from different profiles and separate ages;
 // the latest welcome must not masquerade as the latest accepted login.
 mailInsert.run('private-ref-login','other-private-profile','other-private@example.test','drive_login',1,'sent',loginAt,loginAt,'other-private-provider-message');
 mailInsert.run('private-ref-login-earlier','private-profile','private@example.test','drive_login',1,'sent',earlierLoginAt,earlierLoginAt,'private-provider-message-earlier');
 mailInsert.run('private-ref-login-outside-period','private-profile','private@example.test','drive_login',1,'sent',oldMailAt,oldMailAt,'private-provider-message-old');
 // Open counts include every unresolved age and remain separate from
 // historical accepted or cancelled entries and other mail kinds.
 for(const [n,status,at] of [[1,'pending',mailAt],[2,'pending',oldMailAt],[3,'sending',oldMailAt],[4,'uncertain',mailAt],[5,'uncertain',oldMailAt],[6,'cancelled',mailAt]]){
  mailInsert.run('private-ref-login-open-'+n,'private-profile','private@example.test','drive_login',1,status,at,at,null);
 }
 mailInsert.run('private-ref-2','private-profile','private@example.test','run_update',1,'uncertain',mailAt,mailAt,null);
 mailInsert.run('private-ref-3','private-profile','private@example.test','key_replaced',1,'sending','2020-01-01T00:00:00Z','2020-01-01T00:00:00Z',null);
 reliability=await(await req('/api/reliability','GET',null,ownerHeaders())).json();
 assert.equal(reliability.mailDelivery.totals.sent,3);
 assert.equal(reliability.mailDelivery.acceptedByKind.welcome,1);
 assert.equal(reliability.mailDelivery.acceptedByKind.drive_login,2);
 assert.deepEqual(reliability.mailDelivery.loginSecurity,{accepted:2,lastAccepted:loginAt,unresolved:{pending:2,sending:1,uncertain:2}});
 assert.equal(reliability.mailDelivery.lastAccepted,mailAt);
 assert.deepEqual(reliability.mailDelivery.unresolved,{pending:2,sending:2,uncertain:3});
 assert.equal(reliability.mailDelivery.totals.pending,1);
 assert.equal(reliability.mailDelivery.totals.uncertain,2);
 assert.equal(reliability.mailDelivery.totals.sending,0);
 for(const secret of ['private-ref','private-profile','private@example.test','private-provider-message'])assert(!JSON.stringify(reliability.mailDelivery).includes(secret));
 assert(reliability.queue.failed>=3);assert(reliability.queue.deadLetter.some(j=>j.source==='github'));assert.equal(reliability.quota.status,'unknown');
 assert(!JSON.stringify(reliability).includes('fixture-salt'));assert(!JSON.stringify(reliability).includes(proof));
 assert(reliability.checkpoints.length>=2);
 const checkpoint=await(await req('/api/reliability/checkpoint?id='+reliability.checkpoints[0].id,'GET',null,ownerHeaders())).json();
 assert.equal(checkpoint.snapshot.schema,1);assert(!('analytics' in checkpoint.snapshot));assert(!('roster' in checkpoint.snapshot));
 assert.equal((await req('/api/reliability')).status,401);
 assert.equal((await req('/api/reliability','GET',null,{...ownerHeaders(),origin:'https://other.test'})).status,401);

 queue('native:github:retry-fixture',{native:'github'});
 httpError=403;await processInbox(env);assert.equal(status('native:github:retry-fixture').status,'failed');
 const date=new Date().toISOString(),today=date.slice(0,10);
 raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('cloudflare_stats',?,?)").run(JSON.stringify({checkedAt:date,window:{todayUTC:today},workers:{today:{requests:85000}},limits:{requestsDaily:100000}}),date);
 reliability=await(await req('/api/reliability','GET',null,ownerHeaders())).json();assert.equal(reliability.quota.status,'near_limit');
 assert.equal((await req('/api/reliability/retry','POST',{source:'github',confirmed:true},ownerHeaders())).status,429);
 raw.prepare("DELETE FROM workspace WHERE id='cloudflare_stats'").run();
 assert.equal((await req('/api/reliability/retry','POST',{source:'github',confirmed:false},ownerHeaders())).status,400);
 const retry=await req('/api/reliability/retry','POST',{source:'github',confirmed:true},ownerHeaders());assert.equal(retry.status,202);
 httpError=0;await processInbox(env);assert.equal(workflow().runs.length,0);
 // Canonical run with same ID may be independently recreated. Its new
 // generation has its own active handoffs, old generation remains historical.
 branch=shaC;listing=['example'];immutableState={...run,topic:'New generation'};
 const recreateID='12345678-0000-0000-0000-000000000002';
 assert.equal((await signedHook({...hookEvent,commits:[{added:['runs/example/state.json']}]},recreateID)).status,202);await processInbox(env);
 assert.equal(workflow().runs[0].topic,'New generation');assert.equal(workflow().eventEpochs.example,2);
 dash=await(await req('/api/dashboard','GET',null,ownerHeaders())).json();
 assert.equal(dash.events.length,1);assert(dash.events[0].id.includes(':g2:'));assert.equal(dash.historicalEvents.length,1);
 assert.equal((await req('/api/request','POST',{kind:'render_backend',value:'internal',profile:profile.id,run:run.run,revision:1,confirmed:true},ownerHeaders())).status,200);
 assert.equal(raw.prepare("SELECT COUNT(*) n FROM requests WHERE status='pending'").get().n,1);
 // Trusted coordinator current immutable observation allows update while
 // native is denied; an inconsistent same-HEAD payload is rejected.
 const badAt=new Date().toISOString();queue('coord-inconsistent',{runs:[],githubHead:shaC,observedAt:badAt},badAt);await processInbox(env);
 assert.equal(status('coord-inconsistent').status,'failed');assert.equal(workflow().runs.length,1);
 const validAt=new Date().toISOString();queue('coord-delete',{runs:[],githubHead:'d'.repeat(40),observedAt:validAt},validAt);await processInbox(env);
 assert.equal(status('coord-delete').status,'done');assert.equal(workflow().runs.length,0);assert(!('nativeEvidence' in observation()));
 // Drive key actions remain owner-only, and only explicit owner confirmation
 // creates a simulated rotation request. No real external operation occurs.
 raw.prepare('INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)').run(profile.id,profile.email,await hash(newProof),'fixture-root','fixture-key',date);
 const dLogin=await(await req('/auth/drive-unlock','POST',{email:profile.email,proof:newProof})).json();
 assert.equal(dLogin.access,'drive');const driveHeaders={authorization:'Bearer '+dLogin.token};
 const driveMailDash=await(await req('/api/dashboard','GET',null,driveHeaders)).json();assert(!Object.hasOwn(driveMailDash,'mailDelivery'));assert(!JSON.stringify(driveMailDash).includes('loginSecurity'));
 for(const path of ['/api/reliability','/api/reliability/checkpoint?id='+checkpoint.id,'/api/drive-key/rotations','/api/planner-drafts?profile='+profile.id])assert.equal((await req(path,'GET',null,driveHeaders)).status,403);
 for(const path of ['/api/security/revoke','/api/security/rotate-owner','/api/reliability/retry','/api/drive-key/rotate','/api/planner-drafts'])assert.equal((await req(path,'POST',{confirmed:true},driveHeaders)).status,403);
 assert.equal((await req('/api/drive-key/rotations','GET',null,ownerHeaders())).status,200);
 const plan={profile:profile.id,expectedRevision:0,confirmed:true,drafts:{ideas:[{title:'draft only'}]}};
 assert.equal((await req('/api/planner-drafts','GET',null,ownerHeaders())).status,200);
 assert.equal((await req('/api/planner-drafts','POST',plan,{...ownerHeaders(),origin:'https://other.test'})).status,403);
 assert.equal((await req('/api/planner-drafts','POST',plan,ownerHeaders())).status,200);
 assert.equal((await req('/api/planner-drafts','POST',plan,ownerHeaders())).status,409);
 assert.equal((await(await req('/api/planner-drafts?profile='+profile.id,'GET',null,ownerHeaders())).json()).drafts.ideas[0].title,'draft only');
 
 assert.equal((await req('/api/drive-key/rotate','POST',{confirmed:false,profile:profile.id},ownerHeaders())).status,400);
 assert.equal((await req('/api/drive-key/rotate','POST',{confirmed:true,profile:profile.id},{...ownerHeaders(),origin:'https://other.test'})).status,403);
 assert.equal((await req('/api/drive-key/rotate','POST',{confirmed:true,profile:profile.id},ownerHeaders())).status,202);
 assert.equal(raw.prepare('SELECT COUNT(*) n FROM drive_key_rotations').get().n,1);
 assert.equal((await req('/api/security/revoke','POST',{scope:'drive',profile:profile.id,confirmed:true},ownerHeaders())).status,200);
 assert.equal((await req('/api/dashboard','GET',null,driveHeaders)).status,401);
 // Owner rotation needs current proof plus explicit confirmation. No
 // presented proof or owner verifier is returned by owner status API.
 const newSalt='9'.repeat(64);
 assert.equal((await req('/api/security/rotate-owner','POST',{currentProof:newProof,newProof:proof,newSalt,confirmed:true},ownerHeaders())).status,403);
 assert.equal((await req('/api/security/rotate-owner','POST',{currentProof:proof,newProof,newSalt,confirmed:true},ownerHeaders())).status,200);
 assert.equal((await req('/api/dashboard','GET',null,ownerHeaders())).status,401);
 assert.equal((await req('/auth/unlock','POST',{proof})).status,401);
 const newLogin=await(await req('/auth/unlock','POST',{proof:newProof})).json();ownerToken=newLogin.token;
 assert(ownerToken);assert.equal((await req('/api/dashboard','GET',null,ownerHeaders())).status,200);
 raw.exec('DROP TABLE project_mail_events');
 assert.deepEqual((await(await req('/api/reliability','GET',null,ownerHeaders())).json()).mailDelivery,{available:false});
 assert.equal((await req('/api/security/revoke','POST',{scope:'owner',confirmed:true},ownerHeaders())).status,200);
 assert.equal((await req('/api/dashboard','GET',null,ownerHeaders())).status,401);
}finally{globalThis.fetch=actualFetch}
console.log('PASS: trusted exact snapshots, delayed deletion webhook, no stale resurrection, bounded retry and dead-letter, generations, checkpoint integrity, owner-only reliability/security, quota guard and confirmed rotation queue.');
