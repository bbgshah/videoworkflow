import {technicalGuard,technicalBindings,technicalAllowed,driveRosterBounds,MONITOR_SESSION_FROM} from './monitor.js';
// Standalone Console core. Integrate via actual-owner cookie routes and the
// existing ingest batch/cron lease only; do not call from browser-supplied
// identities or run state. D1 must be the existing private Console database.
import {NOTICE_CATEGORIES,snowflake} from './discord-protocol.js';
import {verifyInteraction,validSetupCode} from './discord-interaction.js';
const epoch=ms=>Math.floor(ms/1000);
const sha=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,'0')).join('');
const random=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const principal=v=>typeof v==='string'?{scope:'owner',id:v,role:'full'}:v;
const validActor=v=>v&&['owner','drive'].includes(v.scope)&&typeof v.id==='string'&&/^[a-f0-9]{64}$/.test(v.id);
const guard=(a,write=true)=>technicalGuard(a,write);
const args=(a,ms=Date.now())=>a.scope==='owner'?[a.id,epoch(ms)]:technicalBindings(a,driveRosterBounds(ms));
const validGeneration=v=>Number.isSafeInteger(v)&&v>=1&&v<Number.MAX_SAFE_INTEGER;
const changed=r=>r?.meta?.changes===1;

const eligible="(e.category='test' OR (c.enabled=1 AND ((CASE e.category WHEN 'run_connected' THEN 1 WHEN 'stage_completed' THEN 2 WHEN 'handoff' THEN 4 WHEN 'approval_waiting' THEN 8 WHEN 'workflow_complete' THEN 16 ELSE 0 END)&c.category_mask)>0))";
export const policyReady=env=>env?.DISCORD_NOTIFICATION_POLICY_READY==='true'&&env.DISCORD_INTERACTIONS_READY==='true'&&snowflake(env.DISCORD_APPLICATION_ID)&&typeof env.DISCORD_PUBLIC_KEY==='string'&&/^[A-Fa-f0-9]{64}$/.test(env.DISCORD_PUBLIC_KEY);
export async function issueSetupCode(db,actor,ready,ms=Date.now(),rng=random){
 actor=principal(actor);if(!ready||!validActor(actor))return null;
 const now=epoch(ms),code=rng();if(!validSetupCode(code))throw Error('Setup code generation failed');
 const result=await db.prepare("UPDATE discord_notification_config SET setup_hash=?,setup_session=?,setup_scope=?,setup_role_updated=?,setup_expires=?,updated=? WHERE id=1 AND "+guard(actor))
   .bind(await sha(code),actor.id,actor.scope,actor.roleUpdated||null,now+300,now,...args(actor,ms)).run();
 return changed(result)?{code,expiresAt:new Date((now+300)*1000).toISOString()}:null;
}
// Called only by the private, named Console entrypoint. Verify again; no
// trust in claims from public Worker. Owner session must still be valid when
// the code is consumed; one atomic UPDATE disables and invalidates old queue.
export async function acceptSignedSetup(db,env,raw,signature,timestamp,ms=Date.now(),clock=Date.now){
 if(!policyReady(env))return 'unavailable';
 const p=await verifyInteraction(raw,signature,timestamp,{applicationId:env.DISCORD_APPLICATION_ID,publicKey:env.DISCORD_PUBLIC_KEY},ms);
 if(p?.type!=='setup')return 'denied';
 const h=await sha(p.code),t=epoch(clock());
 const result=await db.prepare("UPDATE discord_notification_config SET generation=generation+1,guild_id=?,channel_id=?,enabled=0,category_mask=0,setup_hash=NULL,setup_session=NULL,setup_expires=NULL,setup_role_updated=NULL,last_interaction=?,updated=? WHERE id=1 AND setup_hash=? AND setup_expires>? AND (last_interaction IS NULL OR last_interaction<>?) AND ((setup_scope='owner' AND EXISTS(SELECT 1 FROM owner_sessions WHERE id=discord_notification_config.setup_session AND expires>?)) OR (setup_scope='drive' AND EXISTS(SELECT 1 "+MONITOR_SESSION_FROM+" WHERE s.id=discord_notification_config.setup_session AND s.expires>? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=s.email)=1 AND m.mode='full' AND m.updated=discord_notification_config.setup_role_updated)))")
  .bind(p.guildId,p.channelId,p.interactionId,t,h,t,p.interactionId,t,...driveRosterBounds(clock()),t).run();
 return changed(result)?'bound':'denied';
}
export async function ownerNoticeConfig(db,actor,ms=Date.now(),clock=Date.now){
 actor=principal(actor);if(!validActor(actor))return null;
 const t=epoch(ms);
 const c=await db.prepare("SELECT generation,guild_id,channel_id,enabled,category_mask,cooldown_until FROM discord_notification_config WHERE id=1 AND "+guard(actor,false)).bind(...args(actor,ms)).first();
 if(!c)return null;
 const counts=await db.prepare("SELECT status,COUNT(*) n FROM discord_notice_outbox WHERE generation=? GROUP BY status").bind(c.generation).all();
 const recent=await db.prepare("SELECT status,COUNT(*) n FROM discord_notice_outbox WHERE created>=? GROUP BY status").bind(t-30*86400).all();
 // Recheck owner after aggregate read; no identities or raw event IDs in journal.
 if(!await db.prepare('SELECT 1 WHERE '+guard(actor,false)).bind(...args(actor,clock())).first())return null;
 const result={generation:c.generation,linked:snowflake(c.guild_id)&&snowflake(c.channel_id),guildId:actor.role==='read_only'?null:c.guild_id,channelId:actor.role==='read_only'?null:c.channel_id,enabled:c.enabled===1,categories:Object.keys(NOTICE_CATEGORIES).filter(k=>(c.category_mask&NOTICE_CATEGORIES[k])!==0),cooldownUntil:c.cooldown_until>t?new Date(c.cooldown_until*1000).toISOString():null,counts:{},last30Days:{}};
 for(const status of ['pending','sending','accepted','uncertain','failed','cancelled']){result.counts[status]=counts.results.find(x=>x.status===status)?.n??0;result.last30Days[status]=recent.results.find(x=>x.status===status)?.n??0}
 return result;
}
export async function updateNoticeConfig(db,actor,body,ready,ms=Date.now()){
 actor=principal(actor);if(!validActor(actor)||!body||Object.keys(body).sort().join(',')!=='categories,confirmed,enabled,expectedGeneration'||body.confirmed!==true||
    !validGeneration(body.expectedGeneration)||typeof body.enabled!=='boolean'||!Array.isArray(body.categories)||body.categories.length>Object.keys(NOTICE_CATEGORIES).length||
    new Set(body.categories).size!==body.categories.length||body.categories.some(v=>typeof v!=='string'||!Object.hasOwn(NOTICE_CATEGORIES,v)))return false;
 const mask=body.categories.reduce((m,k)=>m|NOTICE_CATEGORIES[k],0);
 // Disabling is always permitted even when policy gate is off.
 if(body.enabled&&(!ready||!mask))return false;
 const t=epoch(ms);
 const result=await db.prepare("UPDATE discord_notification_config SET generation=generation+1,enabled=?,category_mask=?,setup_hash=NULL,setup_session=NULL,setup_expires=NULL,setup_role_updated=NULL,updated=? WHERE id=1 AND generation=? AND (?=0 OR (guild_id IS NOT NULL AND channel_id IS NOT NULL)) AND "+guard(actor))
  .bind(body.enabled?1:0,mask,t,body.expectedGeneration,body.enabled?1:0,...args(actor,ms)).run();
 return changed(result);
}
// Return D1 statement for the EXISTING ingest transaction, BEFORE inserting
// the handoff event. A duplicate previously committed event will never be
// replayed into a later configuration, even if its old outbox row is pruned.
export function eventNoticeStatement(db,eventId,category,ready,ms=Date.now()){
 if(!ready||typeof eventId!=='string'||eventId.length<1||eventId.length>256||typeof category!=='string'||!Object.hasOwn(NOTICE_CATEGORIES,category))return null;
 const t=epoch(ms),mask=NOTICE_CATEGORIES[category];
 return db.prepare("INSERT OR IGNORE INTO discord_notice_outbox(event_id,generation,category,status,created,updated,next_attempt) SELECT ?,generation,?,'pending',?,?,? FROM discord_notification_config WHERE id=1 AND enabled=1 AND (category_mask&?)>0 AND guild_id IS NOT NULL AND channel_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM handoffs WHERE id=?) AND (SELECT COUNT(*) FROM discord_notice_outbox WHERE status IN ('pending','sending'))<100")
  .bind(eventId,category,t,t,t,mask,eventId);
}
// A test is only queued after explicit actual-owner confirmation and only
// for the bound current generation. One test per minute, even on retries.
export async function queueNoticeTest(db,actor,body,ready,ms=Date.now(),rng=random){
 actor=principal(actor);if(!ready||!validActor(actor)||!body||Object.keys(body).sort().join(',')!=='confirmed,expectedGeneration'||body.confirmed!==true||!validGeneration(body.expectedGeneration))return false;
 const t=epoch(ms),id='test:'+rng();if(!/^test:[A-Za-z0-9_-]{22}$/.test(id))return false;
 const result=await db.prepare("INSERT OR IGNORE INTO discord_notice_outbox(event_id,generation,category,status,created,updated,next_attempt) SELECT ?,generation,'test','pending',?,?,? FROM discord_notification_config WHERE id=1 AND generation=? AND guild_id IS NOT NULL AND channel_id IS NOT NULL AND "+guard(actor)+" AND NOT EXISTS(SELECT 1 FROM discord_notice_outbox WHERE category='test' AND created>?) AND (SELECT COUNT(*) FROM discord_notice_outbox WHERE status IN ('pending','sending'))<100")
  .bind(id,t,t,t,body.expectedGeneration,...args(actor,ms),t-60).run();
 return changed(result);
}
async function finish(db,id,status,t,next=t){
 await db.prepare("UPDATE discord_notice_outbox SET status=?,updated=?,next_attempt=? WHERE event_id=? AND status='sending'").bind(status,t,next,id).run();
}
// Use one call per invocation of the existing processInbox lease, after the
// workflow batch and within the existing quota/provider request budget.
// No separate cron, no unbounded queue reads, no automatic ambiguity retry.
export async function drainNotice(db,service,ready,ms=Date.now(),clock=Date.now,allowSend=()=>true){
 const t=epoch(ms);
 if(!ready||!service||typeof service.notify!=='function')return {status:'disabled'};
 if(!await db.prepare("SELECT 1 FROM discord_notice_outbox WHERE status IN ('pending','sending') LIMIT 1").first())return {status:'idle'};
 // A stale sending item may have reached Discord. Never resend automatically.
 await db.prepare("UPDATE discord_notice_outbox SET status='uncertain',updated=? WHERE event_id IN (SELECT event_id FROM discord_notice_outbox WHERE status='sending' AND updated<=? LIMIT 100)").bind(t,t-60).run();
 await db.prepare("UPDATE discord_notice_outbox SET status='cancelled',updated=? WHERE event_id IN (SELECT e.event_id FROM discord_notice_outbox e LEFT JOIN discord_notification_config c ON c.id=1 AND c.generation=e.generation WHERE e.status='pending' AND (c.id IS NULL OR e.created<=? OR NOT "+eligible+") LIMIT 100)").bind(t,t-86400).run();
 const row=await db.prepare("SELECT e.event_id,e.generation,e.category,e.attempts,c.guild_id,c.channel_id FROM discord_notice_outbox e JOIN discord_notification_config c ON c.id=1 AND c.generation=e.generation WHERE e.status='pending' AND e.attempts<3 AND e.next_attempt<=? AND c.cooldown_until<=? AND "+eligible+" ORDER BY e.created,e.event_id LIMIT 1").bind(t,t).first();
 if(!row||!snowflake(row.guild_id)||!snowflake(row.channel_id))return {status:'idle'};
 if(!await allowSend())return {status:'deferred_quota'};
 const claim=await db.prepare("UPDATE discord_notice_outbox SET status='sending',attempts=attempts+1,updated=? WHERE event_id=? AND status='pending' AND attempts=? AND next_attempt<=? AND EXISTS(SELECT 1 FROM discord_notification_config c JOIN discord_notice_outbox e ON e.generation=c.generation WHERE c.id=1 AND e.event_id=? AND c.cooldown_until<=? AND "+eligible+")")
  .bind(t,row.event_id,row.attempts,t,row.event_id,t).run();
 if(!changed(claim))return {status:'idle'};
 // Recheck current configuration immediately before invoking the private
 // sender. Disable cannot retract an already-in-flight HTTP request.
 const nonce=(await sha(row.event_id)).slice(0,24);
 const destination=await db.prepare("SELECT c.guild_id,c.channel_id FROM discord_notification_config c JOIN discord_notice_outbox e ON e.generation=c.generation WHERE c.id=1 AND e.event_id=? AND e.status='sending' AND "+eligible).bind(row.event_id).first();
 if(!destination||destination.guild_id!==row.guild_id||destination.channel_id!==row.channel_id){await finish(db,row.event_id,'cancelled',epoch(clock()));return {status:'cancelled'}}
 let result;try{result=await service.notify({guildId:row.guild_id,channelId:row.channel_id,category:row.category,nonce})}catch{}
 const end=epoch(clock());
 if(result?.status==='accepted'&&snowflake(result.messageId)){
  if(Number.isSafeInteger(result.retryAfterMs)&&result.retryAfterMs>=1000&&result.retryAfterMs<=31536000000){
   const next=end+Math.ceil(result.retryAfterMs/1000);
   await db.batch([
    db.prepare("UPDATE discord_notification_config SET cooldown_until=MAX(cooldown_until,?) WHERE id=1").bind(next),
    db.prepare("UPDATE discord_notice_outbox SET status='accepted',updated=? WHERE event_id=? AND status='sending'").bind(end,row.event_id)
   ])
  }else await finish(db,row.event_id,'accepted',end);
  return {status:'accepted'}
 }
 if(result?.status==='rate_limited'&&Number.isSafeInteger(result.retryAfterMs)&&result.retryAfterMs>=1000&&result.retryAfterMs<=31536000000){
  const next=end+Math.ceil(result.retryAfterMs/1000),status=row.attempts+1<3&&next<t+86400?'pending':'failed';
  // Preserve provider-wide horizon even across a channel rebind; no sooner retry.
  await db.batch([
   db.prepare("UPDATE discord_notification_config SET cooldown_until=MAX(cooldown_until,?) WHERE id=1").bind(next),
   db.prepare("UPDATE discord_notice_outbox SET status=?,updated=?,next_attempt=? WHERE event_id=? AND status='sending'").bind(status,end,next,row.event_id)
  ]);
  return {status:'rate_limited'}
 }
 if(['blocked','not_configured','blocked_rate_limit','rejected','invalid_request'].includes(result?.status)){
  // Pause current generation after provider denial; do not drain a series
  // of identical failures. Existing owner can explicitly re-enable later.
  await db.batch([
   db.prepare("UPDATE discord_notice_outbox SET status='failed',updated=? WHERE event_id=? AND status='sending'").bind(end,row.event_id),
   db.prepare("UPDATE discord_notification_config SET enabled=0,generation=generation+1,updated=? WHERE id=1 AND generation=?").bind(end,row.generation)
  ]);
  return {status:'failed'};
 }
 await finish(db,row.event_id,'uncertain',end);return {status:'uncertain'};
}

export async function deleteNoticeData(db,actor,body,ms=Date.now()){
 actor=principal(actor);if(!validActor(actor)||!body||Object.keys(body).sort().join(',')!=='confirmed,expectedGeneration'||body.confirmed!==true||!validGeneration(body.expectedGeneration))return false;
 const t=epoch(ms),condition="generation=? AND "+guard(actor)+" AND NOT EXISTS(SELECT 1 FROM discord_notice_outbox WHERE status='sending')";
 // Both statements run in one atomic D1 batch. Never delete an in-flight
 // record; a completed Discord message is not deleted by local deletion.
 const result=await db.batch([
  db.prepare("DELETE FROM discord_notice_outbox WHERE EXISTS(SELECT 1 FROM discord_notification_config WHERE id=1 AND "+condition+")").bind(body.expectedGeneration,...args(actor,ms)),
  db.prepare("UPDATE discord_notification_config SET generation=generation+1,guild_id=NULL,channel_id=NULL,enabled=0,category_mask=0,setup_hash=NULL,setup_session=NULL,setup_expires=NULL,setup_role_updated=NULL,last_interaction=NULL,updated=? WHERE id=1 AND "+condition).bind(t,body.expectedGeneration,...args(actor,ms))
 ]);
 return changed(result?.[1]);
}
export async function pruneNoticeData(db,ms=Date.now()){
 const t=epoch(ms);
 await db.batch([
  db.prepare("UPDATE discord_notification_config SET setup_hash=NULL,setup_session=NULL,setup_expires=NULL,setup_role_updated=NULL WHERE id=1 AND setup_expires<=?").bind(t),
  db.prepare("UPDATE discord_notice_outbox SET status='uncertain',updated=? WHERE event_id IN (SELECT event_id FROM discord_notice_outbox WHERE status='sending' AND updated<=? LIMIT 100)").bind(t,t-60),
  db.prepare("DELETE FROM discord_notice_outbox WHERE event_id IN (SELECT event_id FROM discord_notice_outbox WHERE created<? AND status<>'sending' ORDER BY created LIMIT 1000)").bind(t-30*86400)
 ]);
}
export async function noticeCooldownActive(db,ms=Date.now()){
 return !!await db.prepare("SELECT 1 FROM discord_notification_config WHERE id=1 AND cooldown_until>?").bind(epoch(ms)).first();
}
