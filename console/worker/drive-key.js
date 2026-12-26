// Routes are reached ONLY after index.js has authenticated an owner session,
// including origin/CSRF checks for writes. Never expose key verifiers or files.
const safe='id,profile,status,created,updated,result';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
 'content-type':'application/json;charset=utf-8','cache-control':'private, no-store',
 'x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
export async function driveKeyApi(req,env,path){
 const db=env.DB;
 if(path==='/api/drive-key/rotations'&&req.method==='GET'){
  const r=await db.prepare('SELECT '+safe+' FROM drive_key_rotations ORDER BY created DESC LIMIT 50').all();
  return json({jobs:r.results});
 }
 if(path!=='/api/drive-key/rotate'||req.method!=='POST')return json({error:'Not found'},404);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>1024)return json({error:'Invalid request'},400);
 let body;try{const t=await req.text();if(t.length>1024)return json({error:'Invalid request'},400);body=JSON.parse(t)}catch{return json({error:'Invalid request'},400)}
 if(!body||Object.keys(body).sort().join(',')!=='confirmed,profile'||body.confirmed!==true||typeof body.profile!=='string'||!/^googledrive_[A-Za-z0-9_-]{1,128}$/.test(body.profile))return json({error:'Choose and confirm a connected profile.'},400);
 const key=await db.prepare('SELECT k.profile,k.email,k.folder_id,k.key_file_id,k.created FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND lower(p.email)=k.email AND p.active=1 WHERE k.profile=?').bind(body.profile).first();
 if(!key)return json({error:'Profile is not active and registered.'},409);
 const pending=await db.prepare("SELECT "+safe+" FROM drive_key_rotations WHERE profile=? AND status IN ('pending','processing')").bind(key.profile).first();
 if(pending)return json({job:pending},202);
 const at=new Date().toISOString(),id=crypto.randomUUID();
 await db.prepare("INSERT OR IGNORE INTO drive_key_rotations(id,profile,email,folder_id,key_file_id,key_created,status,created,updated) VALUES(?,?,?,?,?,?,'pending',?,?)").bind(id,key.profile,key.email,key.folder_id,key.key_file_id,key.created,at,at).run();
 const job=await db.prepare("SELECT "+safe+" FROM drive_key_rotations WHERE profile=? AND status IN ('pending','processing')").bind(key.profile).first();
 if(!job)return json({error:'Could not queue key replacement.'},409);
 return json({job},202);
}
