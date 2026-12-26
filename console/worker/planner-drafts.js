import {technicalGuard,technicalBindings,technicalAllowed,driveRosterBounds} from './monitor.js';
// Owner-only routes. index.js must authenticate session and check POST origin.
const MAX=100_000;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{
 'content-type':'application/json;charset=utf-8','cache-control':'private, no-store',
 'x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
const profileOK=p=>p==='workspace'||typeof p==='string'&&/^googledrive_[A-Za-z0-9_-]{1,128}$/.test(p);
const keys=new Set(['blueprint','templates','ideas','calendar','assets','script','storyboard','packaging','provider','notes','library','reviewFields','fields']);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
function validate(v,depth=0){
 if(depth>7)return false;
 if(v===null||typeof v==='boolean')return true;
 if(typeof v==='number')return Number.isFinite(v);
 if(typeof v==='string')return v.length<=8000&&!/-----BEGIN [A-Z ]*PRIVATE KEY-----|\bBearer\s+[A-Za-z0-9_.~-]{25,}/i.test(v)&&!v.startsWith('blob:');
 if(Array.isArray(v))return v.length<=250&&v.every(x=>validate(x,depth+1));
 return plain(v)&&Object.keys(v).length<=250&&Object.entries(v).every(([k,x])=>k.length<=160&&!['__proto__','constructor','prototype'].includes(k)&&validate(x,depth+1));
}
const exactKeys=(v,names)=>plain(v)&&Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
function validDrafts(v){
 if(!plain(v)||!Object.keys(v).every(k=>keys.has(k))||!validate(v))return false;
 for(const key of ['fields','reviewFields'])if(v[key]!==undefined&&(!plain(v[key])||Object.keys(v[key]).length))return false;
 if(v.library!==undefined){
   const lib=v.library;
   if(!exactKeys(lib,['favorite','versions'])||typeof lib.favorite!=='string'||!Array.isArray(lib.versions)||lib.versions.length>60)return false;
   const ids=new Set();
   for(const item of lib.versions){
     const c=item?.controls;
     if(!exactKeys(item,['id','family','name','version','controls','archived'])||typeof item.name!=='string'||!item.name.trim()||item.name.length>70||
        typeof item.id!=='string'||!item.id||ids.has(item.id)||typeof item.family!=='string'||!item.family||typeof item.archived!=='boolean'||
        !Number.isSafeInteger(item.version)||item.version<1||!exactKeys(c,['presets','captionPreset','palette'])||!exactKeys(c.presets,['style','motion'])||
        typeof c.presets.style!=='string'||typeof c.presets.motion!=='string'||typeof c.captionPreset!=='string'||
        !/^style-[a-f0-9]{16}$/.test(c.presets.style)||!/^motion-[a-f0-9]{16}$/.test(c.presets.motion)||
        !/^(brand|style-[a-f0-9]{16})$/.test(c.captionPreset)||!Array.isArray(c.palette)||c.palette.length<2||
        c.palette.length>6||!c.palette.every(x=>typeof x==='string'&&/^#[0-9A-F]{6}$/.test(x)))return false;
     ids.add(item.id);
   }
   if(lib.favorite&&!lib.versions.some(v=>v.id===lib.favorite&&!v.archived))return false;
 }
 return true;
}
async function active(db,p){
 return p==='workspace'||!!(await db.prepare('SELECT id FROM drive_profiles WHERE id=? AND active=1').bind(p).first());
}
async function read(db,profile){
 const row=await db.prepare('SELECT revision,payload,updated FROM studio_planner_drafts WHERE profile=?').bind(profile).first();
 if(!row)return {profile,revision:0,drafts:null,updated:null};
 return {profile,revision:row.revision,drafts:JSON.parse(row.payload),updated:row.updated};
}
export async function plannerDraftApi(req,env,path,actor=null){
 if(path!=='/api/planner-drafts')return json({error:'Not found'},404);
 const db=env.DB,delegated=actor?.scope==='drive',write=req.method!=='GET',full=actor?.role==='full',guard=delegated?technicalGuard(actor,write||full):'1=1';
 const args=()=>delegated?technicalBindings(actor,driveRosterBounds()):[];
 if(delegated&&!await technicalAllowed(db,actor,driveRosterBounds(),write||full))return json({error:'Full access required'},403);
 if(req.method==='GET'){
  const u=new URL(req.url),p=u.searchParams.get('profile')||(delegated&&!full?actor.profile:'workspace');
  if(delegated&&!full&&p!==actor.profile)return json({error:'Own account only'},403);
  if([...u.searchParams.keys()].some(k=>k!=='profile')||u.searchParams.getAll('profile').length>1||!profileOK(p)||!await active(db,p))return json({error:'Profile not active'},409);
  const result=await read(db,p);return !delegated||await technicalAllowed(db,actor,driveRosterBounds(),full)?json(result):json({error:'Authorization changed'},403);
 }
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>MAX)return json({error:'Invalid or oversized draft'},400);
 let body;try{const raw=await req.text();if(new TextEncoder().encode(raw).length>MAX)return json({error:'Draft exceeds size limit'},413);body=JSON.parse(raw)}catch{return json({error:'Invalid draft'},400)}
 if(!plain(body)||Object.keys(body).sort().join(',')!=='confirmed,drafts,expectedRevision,profile'||body.confirmed!==true||!profileOK(body.profile)||!Number.isSafeInteger(body.expectedRevision)||body.expectedRevision<0||!validDrafts(body.drafts))return json({error:'Invalid draft or missing confirmation'},400);
 if(!await active(db,body.profile))return json({error:'Profile not active'},409);
 const {profile,expectedRevision,drafts}=body,payload=JSON.stringify(drafts),at=new Date().toISOString();
 const target=delegated&&profile!=='workspace'?await db.prepare("SELECT k.email,k.created FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1").bind(profile).first():null;
 if(delegated&&profile!=='workspace'&&!target)return json({error:'Target account changed'},409);
 const targetGuard=delegated&&profile!=='workspace'?" AND EXISTS(SELECT 1 FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND k.email=? AND k.created=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1)":"";
 const targetArgs=target?[profile,target.email,target.created]:[];
 const current=await read(db,profile);
 if(current.revision!==expectedRevision)return json({error:'Draft changed in another session; load or export local edits before saving.',currentRevision:current.revision},409);
 if(expectedRevision===0)await db.prepare('INSERT OR IGNORE INTO studio_planner_drafts(profile,revision,payload,updated) SELECT ?,1,?,? WHERE '+guard+targetGuard).bind(profile,payload,at,...args(),...targetArgs).run();
 else await db.prepare('UPDATE studio_planner_drafts SET revision=revision+1,payload=?,updated=? WHERE profile=? AND revision=? AND '+guard+targetGuard).bind(payload,at,profile,expectedRevision,...args(),...targetArgs).run();
 if(delegated&&!await technicalAllowed(db,actor,driveRosterBounds(),write||full))return json({error:'Full access required'},403);
 const saved=await read(db,profile);
 if(saved.revision!==expectedRevision+1||JSON.stringify(saved.drafts)!==payload||saved.updated!==at)return json({error:'Concurrent draft change; preserve your local copy.',currentRevision:saved.revision},409);
 return json(saved);
}
