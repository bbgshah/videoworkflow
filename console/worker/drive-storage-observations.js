// Private paired Drive storage observations. Full sees verified aliases and emails; Read-only sees only numeric
// aliases; no public/Drive-file data or
// arbitrary connector selector is accepted from a browser.
import {driveRosterBounds,technicalGuard,technicalBindings} from './monitor.js';
import {PROVIDER_OBSERVATIONS_MAX_AGE} from './provider-observations.js';
export const DRIVE_STORAGE_ROW='drive_storage_observation';
const MAX=16384,MAX_ACCOUNTS=20,BYTES=1e15;
const fields=['limitBytes','usageBytes','usageInDriveBytes','usageInDriveTrashBytes'];
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const iso=v=>{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)||!Number.isFinite(Date.parse(v)))return null;
 const t=new Date(v).toISOString();return t===(v.includes('.')?v:v.slice(0,-1)+'.000Z')?t:null
};
const profile=v=>typeof v==='string'&&/^googledrive_[A-Za-z0-9_-]{1,128}$/.test(v);
const email=v=>{
 if(typeof v!=='string'||v.length>254||v!==v.trim())return false;
 const [local,domain,...rest]=v.split('@');
 return !rest.length&&!!domain&&local.length<=64&&/^[A-Za-z0-9_%+-]+(?:[.][A-Za-z0-9_%+-]+)*$/.test(local)&&/^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?[.])+[A-Za-z]{2,63}$/.test(domain)
};
const amount=v=>v===null||Number.isSafeInteger(v)&&v>=0&&v<=BYTES;
const future=(t,now)=>Date.parse(t)>now+5000;
const freshRoster=(t,now)=>{const [start,end]=driveRosterBounds(now);return t>=start&&t<=end};
const activeProfilesSql="(SELECT json_group_array(json_object('profile',id,'email',email)) FROM (SELECT id,email FROM drive_profiles WHERE active=1 ORDER BY id LIMIT 21))";
// Internal evidence stays on the server; exported projection omits all raw
// profile selectors, roster metadata and the original payload.
function verified(row,now){
 if(!Number.isFinite(now)||typeof row?.payload!=='string'||row.payload.length>MAX||typeof row.rosterProfiles!=='string'||row.rosterProfiles.length>MAX)return null;
 try{
  const v=JSON.parse(row.payload),roster=JSON.parse(row.rosterProfiles),liveRoster=iso(row.rosterUpdated),stored=iso(row.updated);
  if(!liveRoster||!freshRoster(liveRoster,now)||!stored||future(stored,now)||!Array.isArray(roster)||roster.length>MAX_ACCOUNTS)return null;
  if(!exact(v,['schema','source','period','observedAt','accounts'])||v.schema!==1||v.source!=='drive_storage_quota_verified'||v.period!=='point_in_time'||!Array.isArray(v.accounts)||!v.accounts.length||v.accounts.length>MAX_ACCOUNTS)return null;
  const at=iso(v.observedAt);if(!at||stored!==at)return null;
  const active=new Map(),emails=new Map();
  for(const r of roster){
   if(!exact(r,['profile','email'])||!profile(r.profile)||!email(r.email)||active.has(r.profile))return null;
   const e=r.email.toLowerCase();active.set(r.profile,e);emails.set(e,(emails.get(e)||0)+1);
  }
  const ids=new Set(),profiles=new Set(),pairedEmails=new Set(),timestamps=[],accounts=[],pairs=[];
  for(const a of v.accounts){
   if(!exact(a,['id','profile','email','observedAt','rosterVerifiedAt',...fields])||typeof a.id!=='string'||!/^drive-(?:[1-9]|1[0-9]|20)$/.test(a.id)||ids.has(a.id)||!profile(a.profile)||profiles.has(a.profile)||!email(a.email)||pairedEmails.has(a.email.toLowerCase())||!fields.every(k=>amount(a[k])))return null;
   if(a.usageBytes!==null&&a.usageInDriveBytes!==null&&a.usageInDriveBytes>a.usageBytes||a.usageInDriveBytes!==null&&a.usageInDriveTrashBytes!==null&&a.usageInDriveTrashBytes>a.usageInDriveBytes)return null;
   const t=iso(a.observedAt),r=iso(a.rosterVerifiedAt),e=a.email.toLowerCase();
   if(!t||future(t,now)||!r||!freshRoster(r,Date.parse(t)))return null;
   ids.add(a.id);profiles.add(a.profile);pairedEmails.add(e);timestamps.push(t);
   // A missing/changed/ambiguous registration or expired observation never
   // releases an email; remaining independent verified account pairs may survive.
   if(now-Date.parse(t)>=PROVIDER_OBSERVATIONS_MAX_AGE||liveRoster<r||active.get(a.profile)!==e||emails.get(e)!==1||!fields.some(k=>a[k]!==null))continue;
   accounts.push({id:a.id,email:a.email,observedAt:t,limitBytes:a.limitBytes,usageBytes:a.usageBytes,usageInDriveBytes:a.usageInDriveBytes,usageInDriveTrashBytes:a.usageInDriveTrashBytes,stale:false,status:'observed'});
   pairs.push({profile:a.profile,email:e});
  }
  if(timestamps.sort().at(-1)!==at||!accounts.length)return null;
  return {data:{source:v.source,period:v.period,observedAt:accounts.map(a=>a.observedAt).sort().at(-1),accounts},pairs};
 }catch{return null}
}
export function projectDriveStorageObservation(row,now=Date.now()){return verified(row,now)?.data??null}
export async function readDriveStorageObservation(db,actor){
 // The same SQL snapshot validates live authority, fresh roster and all
 // active profile/email matches. Do not join the owner-only provider row.
 try{
  const bounds=driveRosterBounds(),includeEmail=actor.scope==='owner'||actor.role!=='read_only',guard=technicalGuard(actor,includeEmail);
  const row=await db.prepare("SELECT o.payload,o.updated,r.updated AS rosterUpdated,"+activeProfilesSql+" AS rosterProfiles FROM workspace r LEFT JOIN workspace o ON o.id=? AND length(o.payload)<=? WHERE r.id='drive_roster' AND julianday(r.updated) BETWEEN julianday(?) AND julianday(?) AND "+guard).bind(DRIVE_STORAGE_ROW,MAX,...bounds,...technicalBindings(actor,bounds)).first();
  const value=verified(row,Date.now());if(!value)return null;
  // Revalidate after the read: if an account, role, session, roster or
  // observation was changed, suppress the paired email/usage response.
  const current=driveRosterBounds();
  const ok=await db.prepare("SELECT 1 AS ok WHERE "+guard+" AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND updated=? AND julianday(updated) BETWEEN julianday(?) AND julianday(?)) AND EXISTS(SELECT 1 FROM workspace WHERE id=? AND updated=? AND payload=?) AND NOT EXISTS(SELECT 1 FROM json_each(?) AS e WHERE NOT EXISTS(SELECT 1 FROM drive_profiles p WHERE p.active=1 AND p.id=json_extract(e.value,'$.profile') AND lower(p.email)=json_extract(e.value,'$.email')) OR (SELECT COUNT(*) FROM drive_profiles p WHERE p.active=1 AND lower(p.email)=json_extract(e.value,'$.email'))<>1)").bind(...technicalBindings(actor,current),row.rosterUpdated,...current,DRIVE_STORAGE_ROW,row.updated,row.payload,JSON.stringify(value.pairs)).first();
  if(!ok)return null;const data=projectDriveStorageObservation(row);return includeEmail?data:{...data,accounts:data.accounts.map(({email,...safe})=>safe)}
 }catch{return null}
}
