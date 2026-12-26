// Canonical technical role endpoint. No raw key, verifier or file ID in output.
import {technicalGuard,technicalBindings,technicalAllowed,technicalLabel} from "./monitor.js";
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json;charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
const bounds=()=>[new Date(Date.now()-70*60000).toISOString(),new Date(Date.now()+5000).toISOString()];
const fresh="EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?))";

const active="p.active=1 AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=lower(p.email))=1";
const select="SELECT p.id AS profile,p.label,lower(p.email) AS email,k.created AS generation,k.folder_id,k.key_file_id,l.job,l.status,l.updated,l.result,l.profile AS jobProfile,EXISTS(SELECT 1 FROM drive_key_rotations r WHERE r.profile=p.id AND r.status IN ('pending','processing')) AS rotating FROM drive_profiles p LEFT JOIN drive_access_keys k ON k.profile=p.id AND k.email=lower(p.email) LEFT JOIN drive_key_lifecycle l ON l.email=lower(p.email) WHERE "+active;
const revision=async p=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([p.profile,p.email,p.generation,p.key_file_id,p.job,p.status,p.jobProfile])))),x=>x.toString(16).padStart(2,'0')).join('');
const view=async p=>({profile:p.profile,label:technicalLabel(p.label),status:p.generation?'registered':p.status==='generated'? 'unregistered':p.status||'unregistered',revision:await revision(p),updated:p.updated||null,result:p.result||'',rotating:!!p.rotating,needsReconnect:p.status==='revoke_pending'&&p.jobProfile!==p.profile});
const stale=()=>json({error:'Drive connection status is temporarily unverified. Retry after sync.'},503);
export async function driveLifecycleApi(req,env,actor){
 const db=env.DB;
 const write=req.method!=='GET',owner=technicalGuard(actor,true);
 if(!await technicalAllowed(db,actor,bounds(),write))return json({error:'Technical access required'},403);
 if(!await db.prepare("SELECT 1 WHERE "+fresh).bind(...bounds()).first())return stale();
 if(req.method==='GET'){
  const rows=(await db.prepare(select+" ORDER BY p.id LIMIT 51").all()).results;
  if(rows.length>50)return json({error:'Account list unavailable'},503);
  const accounts=await Promise.all(rows.map(view));if(!await technicalAllowed(db,actor,bounds()))return json({error:'Technical access required'},403);return json({accounts});
 }
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Owner confirmation required'},403);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>1024)return json({error:'Invalid request'},400);
 let b;try{const t=await req.text();if(t.length>1024)throw Error();b=JSON.parse(t)}catch{return json({error:'Invalid request'},400)}
 if(!b||Object.keys(b).sort().join(',')!=='action,confirmed,profile,revision'||b.confirmed!==true||!['revoke','generate'].includes(b.action)||typeof b.profile!=='string'||!/^googledrive_[A-Za-z0-9_-]{1,128}$/.test(b.profile)||typeof b.revision!=='string'||!(/^[a-f0-9]{64}$/).test(b.revision))return json({error:'Select and confirm an account.'},400);
 const p=await db.prepare(select+" AND p.id=?").bind(b.profile).first();
 if(!p||await revision(p)!==b.revision||p.rotating)return json({error:'Registration changed or rotation pending. Refresh.'},409);
 const now=new Date().toISOString(),job=crypto.randomUUID(),auth=[...technicalBindings(actor,bounds()),...bounds()];
 let r;
 if(b.action==='revoke'&&p.generation){
  r=await db.prepare("INSERT INTO drive_key_lifecycle(email,profile,folder_id,key_file_id,key_created,job,status,updated,result) SELECT k.email,k.profile,k.folder_id,k.key_file_id,k.created,?,'revoke_pending',?,'Access revoked; Drive cleanup pending' FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND lower(p.email)=k.email WHERE "+active+" AND k.profile=? AND k.email=? AND k.created=? AND k.key_file_id=? AND "+owner+" AND "+fresh+" AND NOT EXISTS(SELECT 1 FROM drive_key_rotations WHERE profile=k.profile AND status IN ('pending','processing')) ON CONFLICT(email) DO UPDATE SET profile=excluded.profile,folder_id=excluded.folder_id,key_file_id=excluded.key_file_id,key_created=excluded.key_created,job=excluded.job,status=excluded.status,updated=excluded.updated,result=excluded.result WHERE drive_key_lifecycle.status='generated'").bind(job,now,p.profile,p.email,p.generation,p.key_file_id,...auth).run();
 }else if((b.action==='generate'&&p.status==='revoked')||(b.action==='revoke'&&p.status==='revoke_pending'&&p.jobProfile!==p.profile)){
  const next=b.action==='generate'?'generate_pending':'revoke_pending';
  r=await db.prepare("UPDATE drive_key_lifecycle SET profile=?,job=?,status=?,updated=?,result=? WHERE email=? AND job=? AND status=? AND "+owner+" AND "+fresh+" AND EXISTS(SELECT 1 FROM drive_profiles p WHERE p.id=? AND lower(p.email)=drive_key_lifecycle.email AND "+active+") AND NOT EXISTS(SELECT 1 FROM drive_access_keys WHERE email=drive_key_lifecycle.email OR profile=?)").bind(p.profile,job,next,now,next==='generate_pending'?'New key creation pending':'Access revoked; Drive cleanup pending',p.email,p.job,p.status,...auth,p.profile,p.profile).run();
 }else return json({error:'Key operation is not available in the current state.'},409);
 if(!r.meta?.changes)return json({error:'Account or session changed. Refresh.'},409);
 return json({ok:true,status:b.action==='generate'?'generate_pending':'revoke_pending'},202);
}
