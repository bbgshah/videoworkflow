// Owner-only, independently observed provider aggregates. This module neither
// fetches providers nor grants monitor access; use the existing trusted D1
// observation coordinator. Never put account selectors, personal data or raw
// responses in this workspace row.
export const PROVIDER_OBSERVATIONS_ROW='provider_observations';
export const PROVIDER_OBSERVATIONS_MAX_BYTES=16384;
export const PROVIDER_OBSERVATIONS_MAX_AGE=6*3600000;
const GITHUB_BUCKETS=['core','graphql','search','code_search'];
const MAX_COUNT=1e12,MAX_BYTES=1e15;
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const counter=(v,max=MAX_COUNT)=>v===null||(Number.isSafeInteger(v)&&v>=0&&v<=max);
const date=(v,precise=false)=>{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)&&!(precise&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{1,6}Z$/.test(v)))return null;
 const ms=Date.parse(v);if(!Number.isFinite(ms))return null;
 const [whole,fraction='']=v.slice(0,-1).split('.');
 const iso=new Date(ms).toISOString();
 if(iso!==whole+'.'+fraction.padEnd(3,'0').slice(0,3)+'Z')return null;
 // Preserve verified provider renewal precision (vidIQ may return microseconds).
 return precise?v:iso;
};
const observed=(v,now)=>{const t=date(v);return t&&Date.parse(t)<=now+5000?t:null};
const expired=(t,now)=>t===null||Date.parse(t)<=now;
const aged=(t,now)=>now-Date.parse(t)>=PROVIDER_OBSERVATIONS_MAX_AGE;
const status=(available,stale)=>!available?'unavailable':stale?'stale':'observed';
const numbers=(v,fields,max=MAX_COUNT)=>fields.every(k=>counter(v[k],max));
const amountPresent=(v,fields)=>fields.some(k=>v[k]!==null);

function github(v,now){
 const keys=['source','period','observedAt','buckets'];
 if(!exact(v,keys)||v.source!=='github_oauth_rate_limit'||v.period!=='current_rate_limit_window'||!exact(v.buckets,GITHUB_BUCKETS))return null;
 const at=observed(v.observedAt,now);if(!at)return null;
 const buckets={};let any=false,stale=aged(at,now);
 for(const key of GITHUB_BUCKETS){
  const b=v.buckets[key];if(b===null){buckets[key]=null;continue}
  const counts=['limit','used','remaining'];
  if(!exact(b,[...counts,'resetAt'])||!numbers(b,counts))return null;
  const resetAt=b.resetAt===null?null:date(b.resetAt);
  if(b.resetAt!==null&&(!resetAt||Date.parse(resetAt)>Date.parse(at)+24*3600000))return null;
  if(b.limit!==null&&b.remaining!==null&&b.remaining>b.limit)return null;
  if(b.limit!==null&&b.used!==null&&b.remaining!==null&&b.used+b.remaining!==b.limit)return null;
  const available=amountPresent(b,counts),old=aged(at,now)||expired(resetAt,now);
  any||=available;stale||=available&&old;
  buckets[key]={limit:b.limit,used:b.used,remaining:b.remaining,resetAt,stale:old,status:status(available,old)};
 }
 return {source:v.source,period:v.period,observedAt:at,buckets,stale,status:status(any,stale)};
}
const DRIVE_FIELDS=['limitBytes','usageBytes','usageInDriveBytes','usageInDriveTrashBytes'];
function drive(v,now){
 if(!exact(v,['source','period','observedAt','accounts'])||v.source!=='drive_storage_quota'||v.period!=='point_in_time'||!Array.isArray(v.accounts)||!v.accounts.length||v.accounts.length>20)return null;
 const at=observed(v.observedAt,now);if(!at)return null;
 const seen=new Set(),accounts=[];let any=false;
 for(const a of v.accounts){
  if(!exact(a,['id','observedAt',...DRIVE_FIELDS])||typeof a.id!=='string'||!/^drive-(?:[1-9]|1[0-9]|20)$/.test(a.id)||seen.has(a.id)||!numbers(a,DRIVE_FIELDS,MAX_BYTES))return null;
  const t=observed(a.observedAt,now);if(!t)return null;
  seen.add(a.id);
  // Storage usage may legitimately exceed the quota. Do not invent a quota or
  // derive personal storage from an organization-pooled aggregate.
  if(a.usageBytes!==null&&a.usageInDriveBytes!==null&&a.usageInDriveBytes>a.usageBytes)return null;
  if(a.usageInDriveBytes!==null&&a.usageInDriveTrashBytes!==null&&a.usageInDriveTrashBytes>a.usageInDriveBytes)return null;
  const available=amountPresent(a,DRIVE_FIELDS),stale=aged(t,now);any||=available;
  accounts.push({id:a.id,observedAt:t,limitBytes:a.limitBytes,usageBytes:a.usageBytes,usageInDriveBytes:a.usageInDriveBytes,usageInDriveTrashBytes:a.usageInDriveTrashBytes,stale,status:status(available,stale)});
 }
 if(accounts.map(a=>a.observedAt).sort().at(-1)!==at)return null;
 const stale=accounts.some(a=>a.stale);
 return {source:v.source,period:v.period,observedAt:at,accounts,stale,status:status(any,stale)};
}
function vidiq(v,now){
 const fields=['totalCredits','renewableCredits','maxRenewableCredits','addOnCredits','maxAddOnCredits'];
 if(!exact(v,['source','period','observedAt','type','renewableResetsAt',...fields])||v.source!=='vidiq_credit_balance'||v.period!=='current_credit_balance'||!['limited','unlimited'].includes(v.type)||!numbers(v,fields))return null;
 const at=observed(v.observedAt,now);if(!at)return null;
 const reset=v.renewableResetsAt===null?null:date(v.renewableResetsAt,true);
 if(v.renewableResetsAt!==null&&!reset)return null;
 if(v.type==='unlimited'&&(v.totalCredits!==null||v.renewableCredits!==null||v.maxRenewableCredits!==null||reset!==null))return null;
 if(v.type==='limited'&&v.totalCredits!==null&&v.renewableCredits!==null&&v.addOnCredits!==null&&v.totalCredits!==v.renewableCredits+v.addOnCredits)return null;
 if(v.maxAddOnCredits!==null&&v.addOnCredits!==null&&v.addOnCredits>v.maxAddOnCredits)return null;
 const available=v.type==='unlimited'||amountPresent(v,fields),stale=aged(at,now)||(reset!==null&&expired(reset,now));
 return {source:v.source,period:v.period,observedAt:at,type:v.type,totalCredits:v.totalCredits,renewableCredits:v.renewableCredits,maxRenewableCredits:v.maxRenewableCredits,addOnCredits:v.addOnCredits,maxAddOnCredits:v.maxAddOnCredits,renewableResetsAt:reset,stale,status:status(available,stale)};
}

// The projection is for the actual owner only. Do not add this row to the
// shared monitor snapshot or accept caller-provided observation data.
export function projectProviderObservations(row,now=Date.now()){
 if(!Number.isFinite(now)||typeof row?.payload!=='string'||row.payload.length>PROVIDER_OBSERVATIONS_MAX_BYTES)return null;
 try{
  const v=JSON.parse(row.payload);
  if(!exact(v,['schema','observedAt','github','drive','vidiq'])||v.schema!==1)return null;
  const at=observed(v.observedAt,now),stored=observed(row.updated,now);if(!at||stored!==at)return null;
  const out={schema:1,observedAt:at,github:null,drive:null,vidiq:null};
  for(const [key,project] of [['github',github],['drive',drive],['vidiq',vidiq]]){
   if(v[key]!==null){out[key]=project(v[key],now);if(!out[key])return null}
  }
  const observedAt=[out.github?.observedAt,out.drive?.observedAt,out.vidiq?.observedAt].filter(Boolean).sort().at(-1);
  return observedAt===at?out:null;
 }catch{return null}
}
