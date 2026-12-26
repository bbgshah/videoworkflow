// Fixed Discord application registration. Only the existing private named
// service binding may call Discord. This module never receives the token.
import {policyReady,noticeCooldownActive} from './discord-notifications.js';
import {technicalGuard,technicalBindings,technicalAllowed,driveRosterBounds} from './monitor.js';
const ROW='discord_setup_command_registration';
const STATES=new Set(['registering','registered','conflict','uncertain','blocked','rate_limited','unavailable']);
const retryable=s=>s==='rate_limited'||s==='unavailable';
const iso=ms=>new Date(ms).toISOString();
export const registrationReady=env=>policyReady(env)&&typeof env.DISCORD_IDENTITY?.notify==='function'&&typeof env.DISCORD_IDENTITY?.registerSetupCommand==='function';
function parse(row,app,ms){
 if(!row)return {state:'not_checked',retryAt:null};
 try{
  const x=JSON.parse(row.payload),at=Date.parse(row.updated);
  if(!x||Object.keys(x).sort().join(',')!=='applicationId,attempt,retryAt,schema,state'||x.schema!==1||x.applicationId!==app||!STATES.has(x.state)||typeof x.attempt!=='string'||!(/^[a-f0-9-]{36}$/).test(x.attempt)||!Number.isFinite(at)||at>ms+5000||x.retryAt!==null&&(!Number.isFinite(Date.parse(x.retryAt))||Date.parse(x.retryAt)<at))return {state:'blocked',retryAt:null};
  if(retryable(x.state)!==(x.retryAt!==null))return {state:'blocked',retryAt:null};
  if(x.state==='registering'&&ms-at>=60000)return {state:'uncertain',retryAt:null};
  return {state:x.state,retryAt:x.retryAt};
 }catch{return {state:'blocked',retryAt:null}}
}
const read=db=>db.prepare('SELECT payload,updated FROM workspace WHERE id=? AND length(payload)<=1024').bind(ROW).first();
export async function registrationView(env,ms=Date.now()){
 const available=registrationReady(env);let state;try{state=parse(await read(env.DB),env.DISCORD_APPLICATION_ID,ms)}catch{state={state:'blocked',retryAt:null}}
 return {registrationReady:available,ready:available&&state.state==='registered',registration:state.state,registrationRetryAt:state.retryAt}
}
export async function registerCommand(env,actor,ms=Date.now()){
 const db=env.DB;
 if(!registrationReady(env)||!await technicalAllowed(db,actor,driveRosterBounds(),true))return {status:403};
 if(await noticeCooldownActive(db,ms))return {status:429};
 const old=await read(db),v=parse(old,env.DISCORD_APPLICATION_ID,ms);
 if(v.state==='registered')return {status:200}; // no second RPC
 if(v.state!=='not_checked'&&!(retryable(v.state)&&Date.parse(v.retryAt)<=ms))return {status:409};
 const stamp=iso(ms),attempt=crypto.randomUUID(),payload=JSON.stringify({schema:1,applicationId:env.DISCORD_APPLICATION_ID,state:'registering',attempt,retryAt:null});
 const guard=technicalGuard(actor,true),args=technicalBindings(actor,driveRosterBounds());
 const claim=old?await db.prepare('UPDATE workspace SET payload=?,updated=? WHERE id=? AND payload=? AND updated=? AND '+guard).bind(payload,stamp,ROW,old.payload,old.updated,...args).run():await db.prepare('INSERT OR IGNORE INTO workspace(id,payload,updated) SELECT ?,?,? WHERE '+guard).bind(ROW,payload,stamp,...args).run();
 if(!claim?.meta?.changes)return {status:await technicalAllowed(db,actor,driveRosterBounds(),true)?409:403};
 let result={status:'unavailable'};
 if(await technicalAllowed(db,actor,driveRosterBounds(),true)){
  try{result=await env.DISCORD_IDENTITY.registerSetupCommand(env.DISCORD_APPLICATION_ID,env.DISCORD_PUBLIC_KEY)}catch{result={status:'uncertain'}}
 }
 // Preserve the provider outcome even if the caller is revoked during the
 // RPC. No actor data, command contents, provider response or token stored.
 const ended=Date.now();let state=result?.status;
 if(!STATES.has(state)||state==='registering')state='uncertain';
 let retryAt=null;
 if(state==='unavailable')retryAt=iso(ended+60000); // GET-only failure; explicitly retry later
 if(state==='rate_limited'){
  const wait=result?.retryAfterMs;
  if(!Number.isSafeInteger(wait)||wait<1000||wait>31536000000)state='blocked';
  else retryAt=iso(ended+wait);
 }
 const next=JSON.stringify({schema:1,applicationId:env.DISCORD_APPLICATION_ID,state,attempt,retryAt});
 const statements=[db.prepare('UPDATE workspace SET payload=?,updated=? WHERE id=? AND payload=? AND updated=?').bind(next,iso(ended),ROW,payload,stamp)];
 if(state==='rate_limited')statements.push(db.prepare('UPDATE discord_notification_config SET cooldown_until=MAX(cooldown_until,?) WHERE id=1').bind(Math.ceil(Date.parse(retryAt)/1000)));
 const saved=await db.batch(statements);if(!saved?.[0]?.meta?.changes)return {status:409};
 if(!await technicalAllowed(db,actor,driveRosterBounds(),true))return {status:403};
 return {status:200};
}
