// Disabled optional FCC gateway. The Console stores preferences, never URLs,
// credentials, inference input/output, or asserted provider usage from a browser.
import {technicalGuard,technicalBindings,technicalAllowed,driveRosterBounds} from './monitor.js';
import {canChange,canViewTechnical,sameConsoleActor} from './console-roles.js';
export const AI_GATEWAY_CONFIG_ROW='ai_gateway_config';
export const AI_GATEWAY_OBSERVATION_ROW='ai_gateway_observation';
const ORIGIN='https://console.pidailey.workers.dev';
const OPTIONS=Object.freeze([
 Object.freeze({provider:'nvidia_nim',label:'NVIDIA NIM (benchmark only)',models:Object.freeze([])}),
 Object.freeze({provider:'openrouter_free',label:'OpenRouter free',models:Object.freeze([])})
]);
const providers=new Set(OPTIONS.map(x=>x.provider));
const exact=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys;
const integer=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e15;
const iso=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const metric=v=>integer(v)?v:null;
const emptyUsage=()=>({calls:null,inputTokens:null,outputTokens:null,costUsdMicros:null,period:null});
const defaultConfig=()=>({schema:1,revision:0,enabled:false,provider:null,model:null});
const validProvider=v=>v===null||providers.has(v);
const validConfig=v=>exact(v,'enabled,model,provider,revision,schema')&&v.schema===1&&integer(v.revision)&&v.revision>0&&v.enabled===false&&validProvider(v.provider)&&v.model===null;
const validPreference=v=>exact(v,'confirmed,enabled,expectedRevision,model,provider')&&v.confirmed===true&&typeof v.enabled==='boolean'&&integer(v.expectedRevision)&&validProvider(v.provider)&&v.model===null;
const validModel=(provider,model)=>typeof model==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}\/[A-Za-z0-9][A-Za-z0-9._-]{0,63}(?::free)?$/.test(model)&&(provider!=='openrouter_free'||model.endsWith(':free'));
function parsePayload(text,max=2048){if(typeof text!=='string'||text.length>max)return null;try{return JSON.parse(text)}catch{return null}}
// Pure future observation contract. Only a separately authenticated, explicitly
// verified private runner catalog may be passed by trusted server code. No such
// binding/catalog is configured in this release; no D1 observation is accepted.
export function projectGatewayObservation(row,verifiedCatalog=null,time=Date.now()){
 if(!exact(verifiedCatalog,'model,provider,purpose,verified')||verifiedCatalog.verified!==true||verifiedCatalog.purpose!=='public_synthetic_benchmark'||!providers.has(verifiedCatalog.provider)||!validModel(verifiedCatalog.provider,verifiedCatalog.model))return null;
 const v=parsePayload(row?.payload);
 if(!exact(v,'availability,model,observedAt,provider,schema,source,usage')||v.schema!==1||v.source!=='private_runner_verified'||v.provider!==verifiedCatalog.provider||v.model!==verifiedCatalog.model||!iso(v.observedAt)||row.updated!==v.observedAt||Date.parse(v.observedAt)>time+5000||!['available','unavailable'].includes(v.availability))return null;
 const u=v.usage;if(!exact(u,'calls,costUsdMicros,inputTokens,outputTokens,period')||![null,'benchmark_session','last_24_hours'].includes(u.period))return null;
 const stale=time-Date.parse(v.observedAt)>24*3600000;
 const usage=u.period===null?emptyUsage():{calls:metric(u.calls),inputTokens:metric(u.inputTokens),outputTokens:metric(u.outputTokens),costUsdMicros:metric(u.costUsdMicros),period:u.period};
 return {availability:stale?'stale':v.availability==='available'?'verified':'unavailable',observedAt:v.observedAt,usage};
}
function view(config){
 // Explicit null trust boundary: preferences cannot activate execution or
 // convert a self-asserted observation into verified provider availability.
 const observation=projectGatewayObservation(null,null);
 return {engine:'fcc',capability:'text_assistance',config,availability:observation?.availability??(config.provider?'unverified':'not_configured'),observedAt:observation?.observedAt??null,usage:observation?.usage??emptyUsage(),executionReady:false,options:OPTIONS};
}
const headers={'content-type':'application/json;charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const denied=status=>json({error:'Studio is locked'},status);
const unavailable=()=>json({error:'Gateway preferences temporarily unavailable'},503);
const conflict=()=>json({error:'Gateway preferences changed. Check saved gateway again.'},409);
async function readConfig(db,actor,write=false){
 const r=await db.prepare("SELECT c.id AS configId,CASE WHEN length(c.payload)<=512 THEN c.payload END AS payload,c.updated FROM (SELECT 1) anchor LEFT JOIN workspace c ON c.id=? WHERE "+technicalGuard(actor,write)).bind(AI_GATEWAY_CONFIG_ROW,...technicalBindings(actor,driveRosterBounds())).first();
 if(!r)return {denied:true};
 if(r.configId===null)return {config:defaultConfig(),row:null};
 const config=parsePayload(r.payload,512);
 return validConfig(config)&&iso(r.updated)?{config,row:{payload:r.payload,updated:r.updated}}:{invalid:true};
}
export async function aiGatewayApi(req,db,actor,body){
 const url=new URL(req.url),write=req.method==='POST';
 if(url.origin!==ORIGIN||url.pathname!=='/api/ai-gateway'||url.search||!['GET','POST'].includes(req.method)||!canViewTechnical(actor)||write&&(!canChange(actor)||req.headers.get('origin')!==ORIGIN))return denied(403);
 if(write&&(!validPreference(body)||req.headers.get('content-type')?.split(';')[0].trim()!=='application/json'))return denied(400);
 if(write&&body.enabled)return json({error:'Gateway execution is not configured'},409);
 try{
  const current=await readConfig(db,actor,write);
  if(current.denied)return denied(403);
  if(current.invalid)return unavailable();
  if(!write){if(!await sameConsoleActor(db,actor))return denied(403);return json(view(current.config))}
  if(body.expectedRevision!==current.config.revision)return conflict();
  if(current.config.revision>=1e15)return unavailable();
  const config={schema:1,revision:current.config.revision+1,enabled:false,provider:body.provider,model:null},payload=JSON.stringify(config),stamp=new Date().toISOString(),guard=technicalGuard(actor,true),args=technicalBindings(actor,driveRosterBounds());
  const result=current.row?await db.prepare('UPDATE workspace SET payload=?,updated=? WHERE id=? AND payload=? AND updated=? AND '+guard).bind(payload,stamp,AI_GATEWAY_CONFIG_ROW,current.row.payload,current.row.updated,...args).run():await db.prepare('INSERT OR IGNORE INTO workspace(id,payload,updated) SELECT ?,?,? WHERE '+guard).bind(AI_GATEWAY_CONFIG_ROW,payload,stamp,...args).run();
  if(!await technicalAllowed(db,actor,driveRosterBounds(),true)||!await sameConsoleActor(db,actor))return denied(403);
  if(!result.meta?.changes)return conflict();
  return json(view(config));
 }catch{return unavailable()}
}
