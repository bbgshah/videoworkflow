// Routes are reached only after index.js has authenticated a technical actor,
// including origin/CSRF checks for writes. Never expose key verifiers or files.
import {technicalGuard,technicalBindings,technicalAllowed} from './monitor.js';
const bounds=()=>[new Date(Date.now()-70*60000).toISOString(),new Date(Date.now()+5000).toISOString()];
const safe='id,profile,status,created,updated,result';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
 'content-type':'application/json;charset=utf-8','cache-control':'private, no-store',
 'x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
export async function driveKeyApi(req,env,path,actor){
 const db=env.DB;
 if(!await technicalAllowed(db,actor,bounds(),req.method!=='GET'))return json({error:'Technical access required'},403);
 if(path==='/api/drive-key/rotations'&&req.method==='GET'){
  const r=await db.prepare('SELECT '+safe+' FROM drive_key_rotations ORDER BY created DESC LIMIT 50').all();
  if(!await technicalAllowed(db,actor,bounds()))return json({error:'Technical access required'},403);
  return json({jobs:r.results});
 }
 if(path!=='/api/drive-key/rotate'||req.method!=='POST')return json({error:'Not found'},404);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>1024)return json({error:'Invalid request'},400);
 let body;try{const t=await req.text();if(t.length>1024)return json({error:'Invalid request'},400);body=JSON.parse(t)}catch{return json({error:'Invalid request'},400)}
 if(!body||Object.keys(body).sort().join(',')!=='confirmed,profile'||body.confirmed!==true||typeof body.profile!=='string'||!/^googledrive_[A-Za-z0-9_-]{1,128}$/.test(body.profile))return json({error:'Choose and confirm a connected profile.'},400);
 const key=await db.prepare('SELECT k.profile,k.email,k.folder_id,k.key_file_id,k.created FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND lower(p.email)=k.email AND p.active=1 WHERE k.profile=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1').bind(body.profile).first();
 if(!key)return json({error:'Profile is not active and registered.'},409);
 const pending=await db.prepare("SELECT "+safe+" FROM drive_key_rotations WHERE profile=? AND status IN ('pending','processing')").bind(key.profile).first();
 if(pending){if(!await technicalAllowed(db,actor,bounds(),true))return json({error:'Technical access required'},403);return json({job:pending},202);}
 const at=new Date().toISOString(),id=crypto.randomUUID();
 const inserted=await db.prepare("INSERT OR IGNORE INTO drive_key_rotations(id,profile,email,folder_id,key_file_id,key_created,status,created,updated) SELECT ?,k.profile,k.email,k.folder_id,k.key_file_id,k.created,'pending',?,? FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND k.email=? AND k.folder_id=? AND k.key_file_id=? AND k.created=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1 AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?)) AND "+technicalGuard(actor,true)).bind(id,at,at,key.profile,key.email,key.folder_id,key.key_file_id,key.created,...bounds(),...technicalBindings(actor,bounds())).run();
 if(!inserted.meta?.changes&&!await technicalAllowed(db,actor,bounds(),true))return json({error:'Technical access required'},403);
 const job=await db.prepare("SELECT "+safe+" FROM drive_key_rotations WHERE profile=? AND status IN ('pending','processing')").bind(key.profile).first();
 if(!job)return json({error:'Could not queue key replacement.'},409);
 return json({job},202);
}
