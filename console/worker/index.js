// Independent hosting: one private owner access key, no third-party login.
// Only the trusted Cloudflare D1 management connector can queue sync snapshots.
import {resolveConsoleActor,canViewTechnical,canChange,requiresStepup,createStepup,consumeStepup,recoverOwnerKey,sameConsoleActor,pruneExpiredSessions,pruneStepup,pruneExpiredRateBuckets,cancelInvalidDelegatedRequests} from './console-roles.js';
import studio,{ingest,deliverPush,applyRoster,driveDashboard,driveRosterFresh,driveRosterBounds,validateSnapshot} from './studio.js';
import {driveKeyApi} from './drive-key.js';
import {driveLifecycleApi} from './drive-lifecycle.js';
import {recordSessionInfo,listSessionInfo,pruneSessionInfo} from './session-info.js';
import {MONITOR_MODES,monitorSession,monitorSnapshotRows,projectCloudflare,projectMonitorStatus,technicalGuard,technicalBindings,technicalAllowed,technicalLabel} from './monitor.js';
import {plannerDraftApi} from './planner-drafts.js';
import {projectRunCreative} from './creative-projection.js';
import {policyReady,issueSetupCode,ownerNoticeConfig,updateNoticeConfig,queueNoticeTest,drainNotice,deleteNoticeData,pruneNoticeData,noticeCooldownActive} from './discord-notifications.js';
export {DiscordSetup} from './discord-setup-entry.js';
import {projectProviderObservations,PROVIDER_OBSERVATIONS_ROW,PROVIDER_OBSERVATIONS_MAX_BYTES} from './provider-observations.js';
import {readDriveStorageObservation} from './drive-storage-observations.js';
import {registrationView,registerCommand} from './discord-command-registration.js';
import {discordPrivacy} from './discord-privacy.js';
import {aiGatewayApi} from './ai-gateway.js';
import {githubReconcile,driveReconcile,cloudflareReconcile,queueNative,nativeStatus,configured,providerCooldown,readJson} from './native-sync.js';
const encoder=new TextEncoder();
const now=()=>Math.floor(Date.now()/1000);
const iso=()=>new Date().toISOString();
const COOKIE='__Host-pidailey_key',DRIVE_COOKIE='__Host-pidailey_drive';
const PAGE_ORIGIN='https://pidailey.github.io';
const SESSION_TTL=30*86400;
const pageRoute=(p,m)=>((m==='GET'&&['/auth/challenge','/api/dashboard','/api/push/config','/api/cloudflare-stats','/api/native-sync','/api/reliability','/api/reliability/checkpoint','/api/drive-key/rotations','/api/planner-drafts'].includes(p))||(m==='POST'&&['/auth/unlock','/auth/drive-challenge','/auth/drive-unlock','/auth/lock','/auth/remember','/api/request','/api/push/subscribe','/api/push/test','/api/push/unsubscribe','/api/native-sync','/api/reliability/retry','/api/security/revoke','/api/security/rotate-owner','/api/drive-key/rotate','/api/planner-drafts'].includes(p)));
function cors(res){const h=new Headers(res.headers);h.set('Access-Control-Allow-Origin',PAGE_ORIGIN);h.set('Vary','Origin');h.delete('set-cookie');return new Response(res.body,{status:res.status,headers:h})}

const token=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
const compare=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0};
const headers={'cache-control':'private, no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'"};
const json=(data,status=200,additional={})=>new Response(JSON.stringify(data),{status,headers:{...headers,'content-type':'application/json;charset=utf-8',...additional}});
const denied=(status=401)=>json({error:'Studio is locked'},status);
const rosterUnavailable=()=>json({error:'Drive connection status is temporarily unverified. Access resumes after a successful sync.',code:'drive_roster_stale'},503);
function sameOrigin(req){return req.headers.get('origin')===new URL(req.url).origin}
const CONSOLE_BROWSER_ORIGIN='https://console.pidailey.workers.dev';
const DIRECT_BROWSER_ROUTES=new Set(['/','/index.html','/unlock','/stats']);
function directBrowserRedirect(req,env,url){
 // The deployment host is private config, not a trust grant for other hosts.
 // Unset disables this optional browser redirect for recovery or rollback.
 const host=env.DIRECT_CONSOLE_BROWSER_HOST;
 if(url.origin===CONSOLE_BROWSER_ORIGIN||typeof host!=='string'||!/^([a-z0-9-]+[.]){2}workers[.]dev$/.test(host)||url.origin!=='https://'+host||!['GET','HEAD'].includes(req.method)||!DIRECT_BROWSER_ROUTES.has(url.pathname))return null;
 const location=new URL('/',CONSOLE_BROWSER_ORIGIN);
 const app=url.searchParams.getAll('app'),view=url.searchParams.getAll('view');
 if(app.length===1&&app[0]==='pidailey')location.searchParams.set('app','pidailey');
 if(url.pathname==='/stats'||(view.length===1&&view[0]==='cloudflare'))location.searchParams.set('view','cloudflare');
 else if(view.length===1&&view[0]==='api')location.searchParams.set('view','api');
 // A Location without a fragment may inherit the old URI fragment. Set
 // an explicitly empty fragment; never forward a setup invite or other data.
 location.hash='';
 return new Response(null,{status:302,headers:{...headers,location:location.href+'#','x-robots-tag':'noindex, nofollow'}});
}

const keyPage='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#000000"><title>Subhajit’s Console</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.png"><link rel="apple-touch-icon" href="/icon.png"><style>html{color-scheme:dark;background:#000;color:#f5f5f7;font:16px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}body{margin:0;min-height:100dvh;box-sizing:border-box;display:grid;place-items:center;padding:28px max(24px,env(safe-area-inset-right)) 28px max(24px,env(safe-area-inset-left));background:#000}main{width:min(100%,340px);text-align:center}.lock-brand{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 auto 35px}.lock-brand img{width:45px;height:45px;border-radius:10px;object-fit:contain}.lock-brand span{font-size:clamp(19px,5vw,23px);font-weight:650;letter-spacing:-.035em;white-space:normal}h1{font-weight:500;font-size:20px;line-height:1.35;letter-spacing:-.025em;margin:0 0 25px;color:#e9e9ed}form{display:grid;gap:12px}label{position:absolute;clip:rect(0,0,0,0);width:1px;height:1px;overflow:hidden;white-space:nowrap}input,button{min-width:0;box-sizing:border-box;font:inherit;width:100%;min-height:52px;border-radius:13px;padding:14px 17px}input{background:#171719;color:#f5f5f7;border:1px solid #333336;outline:none;appearance:none;-webkit-appearance:none}.key-picker{position:relative;min-height:52px;display:flex;align-items:stretch;background:#171719;border:1px solid #333336;border-radius:13px;box-sizing:border-box;overflow:hidden}.key-picker:focus-within{border-color:#d1d1d6;box-shadow:0 0 0 2px #fafafa22}.key-picker:has(input[aria-invalid="true"]){border-color:#f19e9e}.key-picker .key-pick-label{position:relative;clip:auto;width:100%;height:auto;overflow:hidden;white-space:normal;display:flex;align-items:center;gap:12px;box-sizing:border-box;text-align:left;padding:14px 17px;cursor:pointer;color:#f5f5f7;font-size:15px;line-height:1.4}.key-pick-icon{width:24px;height:24px;flex:0 0 24px;color:#fff}.key-pick-name{min-width:0;overflow-wrap:anywhere;word-break:break-word}.key-picker input[type=file]{position:absolute;inset:0;z-index:1;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer;border:0}.key-picker:has(input:disabled){opacity:.65}input::placeholder{color:#909096}input:focus{border-color:#d1d1d6;box-shadow:0 0 0 2px #fafafa22}button{border:0;background:#f5f5f7;color:#111113;font-weight:650;cursor:pointer;appearance:none;-webkit-appearance:none}button:hover{background:#dedee3}button:active{transform:scale(.985)}button:disabled{opacity:.48;cursor:not-allowed}button[aria-busy="true"]{cursor:wait}button.secondary{margin-top:12px;background:#171719;color:#e9e9ed;border:1px solid #333336}button.secondary:hover{background:#242426}[hidden]{display:none!important}p{margin:15px 0 0;color:#a1a1a6;font-size:14px;line-height:1.5}p[data-auth-error="true"]{color:#f19e9e}input[aria-invalid="true"]{border-color:#f19e9e}p:empty{display:none}@media(max-width:350px){.lock-brand span{font-size:21px}.lock-brand img{width:40px;height:45px}h1{font-size:18px}}</style></head><body><main><div class="lock-brand"><img src="/icon.png" alt=""><span>Subhajit’s Console</span></div><h1>Ask Subhajit for an Encryption Key.</h1><form id="gate"><label for="email">Drive account email</label><input id="email" type="email" autocomplete="email" placeholder="Drive account email" maxlength="254" aria-describedby="message" hidden><label for="key">Encryption key</label><input id="key" type="password" required autocomplete="current-password" placeholder="Encryption key" maxlength="512"><div class="key-picker" id="drive-picker" hidden><label class="key-pick-label" for="drive-file"><svg class="key-pick-icon" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="4.9"/><path d="M11.5 11.5 21 21m-3.5-3.5 3-3m-6 0 3-3"/></svg><span class="key-pick-name" id="drive-file-name">Choose private key file</span></label><input id="drive-file" type="file" accept=".subhajitkey" aria-label="Private Drive key file" aria-describedby="drive-file-name message" hidden></div><button id="go" type="submit" aria-describedby="message">Enter</button></form><button type="button" class="secondary" id="drive-mode">Authenticate with Drive</button><p id="message" role="status"></p></main><script src="/key.js"></script></body></html>';
const driveUi=`
const emailInput=document.getElementById('email'),driveButton=document.getElementById('drive-mode'),fileInput=document.getElementById('drive-file'),filePicker=document.getElementById('drive-picker'),fileName=document.getElementById('drive-file-name');
let driveMode=false,driveSalt=null,driveEmail='',driveAttempt=null,authBusy=false,driveContentProblem='';
const newDriveAttempt=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const driveFileHelp='Choose auth.subhajitkey from your private subhajit-workflow folder. Check Auth becomes available after a valid file is selected.';
const wrongDriveFile='Check Auth unavailable: the filename must end in .subhajitkey. On iPhone, open Files, press and hold the genuine downloaded key, tap Rename, enter auth.subhajitkey and confirm the extension change if asked. Select it again.';
function validDriveFileName(name){return typeof name==='string'&&/^[a-zA-Z0-9._() -]+[.]subhajitkey$/i.test(name)}
function basicDriveFileProblem(file){if(!file)return driveFileHelp;if(!validDriveFileName(file.name))return wrongDriveFile;if(!Number.isInteger(file.size)||file.size<43||file.size>512)return 'Check Auth unavailable: this key file has the wrong size (43–512 bytes required). Download the original auth.subhajitkey again and select it.';return ''}
function driveFileProblem(){return basicDriveFileProblem(fileInput.files?.[0])||driveContentProblem}
function syncAuthControls(){const fileStage=driveMode&&!!driveSalt;go.disabled=authBusy||(fileStage&&!!driveFileProblem());go.setAttribute('aria-busy',String(authBusy));driveButton.disabled=authBusy;fileInput.disabled=authBusy&&fileStage;emailInput.disabled=authBusy&&driveMode&&!fileStage}
function showDriveSelection(){const file=fileInput.files?.[0],problem=driveFileProblem();fileName.textContent=file?.name||'Choose private key file';fileInput.setAttribute('aria-invalid',String(!!file&&!!problem));msg.textContent=problem||'File selected. Tap Check Auth. Only a derived proof is sent.';syncAuthControls()}
function clearDriveFile(){fileInput.value='';driveContentProblem='';fileName.textContent='Choose private key file';fileInput.setAttribute('aria-invalid','false')}
function beginAuth(){if(authBusy)return false;if(driveMode&&driveSalt&&driveFileProblem()){showDriveSelection();return false}authBusy=true;emailInput.setAttribute('aria-invalid','false');msg.setAttribute('data-auth-error','false');syncAuthControls();msg.textContent=driveMode&&driveSalt?'Checking authentication…':driveMode?'Checking email…':'Unlocking…';return true}
function endAuth(){authBusy=false;syncAuthControls()}
function switchMode(){if(authBusy)return;driveMode=!driveMode;driveSalt=null;driveEmail='';driveAttempt=null;input.value='';clearDriveFile();filePicker.hidden=true;fileInput.hidden=true;fileInput.required=false;emailInput.value='';emailInput.setAttribute('aria-invalid','false');msg.setAttribute('data-auth-error','false');emailInput.hidden=!driveMode;emailInput.required=driveMode;input.hidden=driveMode;input.required=!driveMode;input.placeholder='Encryption key';go.textContent=driveMode?'Continue':'Enter';driveButton.textContent=driveMode?'Use master key instead':'Authenticate with Drive';msg.textContent=driveMode?'Enter your connected Google Drive email.':'';syncAuthControls();(driveMode?emailInput:input).focus()}
driveButton.addEventListener('click',switchMode);
fileInput.addEventListener('change',()=>{driveContentProblem='';showDriveSelection()});
async function readDriveKey(file){const problem=basicDriveFileProblem(file);if(problem)throw Error(problem);const key=(await file.text()).trim();if(key.length!==43||!/^[A-Za-z0-9_-]+$/.test(key))throw Error('This file does not contain a valid Drive key. Download the original auth.subhajitkey and select it.');return key}
async function driveStage(call){if(!driveSalt){driveEmail=emailInput.value.trim().toLowerCase();let c,d;try{c=await call('/auth/drive-challenge',{email:driveEmail});d=await c.json()}catch{msg.setAttribute('data-auth-error','true');throw Error('Could not verify email. Try again.')}if(!c.ok||d?.eligible!==true||typeof d.salt!=='string'||!(/^[a-f0-9]{64}$/).test(d.salt)){msg.setAttribute('data-auth-error','true');if(c.status===403&&d?.code==='drive_email_not_connected'){emailInput.setAttribute('aria-invalid','true');throw Error('Email not connected with database')}if(c.status===429)throw Error('Too many attempts. Try in 10 minutes.');throw Error('Could not verify email. Try again.')}driveSalt=d.salt;driveAttempt=newDriveAttempt();emailInput.hidden=true;emailInput.required=false;filePicker.hidden=false;fileInput.hidden=false;fileInput.required=true;go.textContent='Check Auth';msg.textContent=driveFileHelp;syncAuthControls();return null}
 const problem=driveFileProblem();if(problem){showDriveSelection();throw Error(problem)}
 let key;try{try{key=await readDriveKey(fileInput.files?.[0])}catch{driveContentProblem='Check Auth unavailable: this file could not be read as a valid Drive key. Re-select the original auth.subhajitkey file.';showDriveSelection();throw Error(driveContentProblem)}const proof=await derive(key,driveSalt);let r,d;try{r=await call('/auth/drive-unlock',{email:driveEmail,proof,attemptId:driveAttempt});d=await r.json()}catch{throw Error('Authentication could not be checked. Your selected file is still local. Tap Check Auth to retry.')}if(!r.ok)throw Error(d.error||'Invalid email or Drive key.');clearDriveFile();syncAuthControls();return d}finally{key=undefined}}
`;
const keyJs=`const form=document.getElementById('gate'), input=document.getElementById('key'), msg=document.getElementById('message'), go=document.getElementById('go');
let invite=location.hash.slice(1); if(invite){history.replaceState(null,'',location.pathname);if(!/^[A-Za-z0-9_-]{43}$/.test(invite))invite='';}
const enc=new TextEncoder();
async function derive(key,salt){const raw=await crypto.subtle.importKey('raw',enc.encode(key),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('Pidailey Studio key v1:'+salt),iterations:600000},raw,256);return btoa(String.fromCharCode(...new Uint8Array(bits))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
${driveUi}
const call=(path,data)=>fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
// A Strict cookie can be withheld on the initial cross-site document
// navigation. Once this first-party lock page loads, verify the existing
// cookie without exposing credentials, touching private data, or issuing one.
async function resumeRememberedCookie(){
 if(location.origin!=='https://console.pidailey.workers.dev'||invite)return;
 const q=new URLSearchParams(location.search),route=new URLSearchParams();
 if(q.getAll('app').length===1&&q.get('app')==='pidailey')route.set('app','pidailey');
 if(location.pathname==='/stats')route.set('view','cloudflare');
 else if(q.getAll('view').length===1&&['cloudflare','api'].includes(q.get('view')))route.set('view',q.get('view'));
 const clean='/'+(route.toString()?'?'+route.toString():'');
 // A one-navigation nonsecret marker prevents retry loops even when browser
 // storage is unavailable. Strip it immediately if the reload was locked.
 if(q.has('_resume')){history.replaceState(null,'',clean);return}
 if(!navigator.onLine)return;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),4000);
 authBusy=true;syncAuthControls();msg.textContent='Checking remembered device…';
 try{
  const response=await fetch('/auth/session',{method:'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal});
  if(response.status===204&&!controller.signal.aborted){route.set('_resume','1');location.replace('/?'+route.toString());return}
 }catch{}finally{clearTimeout(timeout);msg.textContent='';endAuth()}
}
if(invite){go.textContent='Set key';input.autocomplete='new-password';input.placeholder='Choose a strong key';msg.textContent='Choose a unique key of at least 16 characters.';input.minLength=16;driveButton.hidden=true;}
form.addEventListener('submit',async e=>{e.preventDefault();if(!beginAuth())return;try{if(driveMode){const d=await driveStage(call);if(!d){endAuth();fileInput.focus();return}input.value='';location.replace(location.pathname==='/stats'?'/stats':'/'+location.search);return}const challenge=await fetch('/auth/challenge',{cache:'no-store'});if(!challenge.ok)throw Error('Still locked. Ask Subhajit.');const {salt,configured}=await challenge.json();if(!configured&&!invite)throw Error('Key not set yet.');if(invite&&configured)throw Error('This setup link is no longer valid.');const proof=await derive(input.value,salt);const r=await call(invite?'/auth/setup':'/auth/unlock',{proof,...(invite?{invite}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||'Still locked.');input.value='';invite='';location.replace(location.pathname==='/stats'?'/stats':'/'+location.search);}catch(e){msg.textContent=e.message;endAuth();}});
resumeRememberedCookie();
`;

async function session(req,db){const cookies=(req.headers.get('cookie')||'').split(';').map(x=>x.trim());const raw=cookies.find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);if(!valid(raw))return null;const id=await hash(raw);return (await db.prepare('SELECT id FROM owner_sessions WHERE id=? AND expires>?').bind(id,now()).first())?.id||null}
async function bearerSession(req,db){const a=req.headers.get('authorization')||'';if(!a.startsWith('Bearer ')||!valid(a.slice(7)))return null;const id=await hash('pages:'+a.slice(7));return (await db.prepare('SELECT id FROM owner_sessions WHERE id=? AND expires>?').bind(id,now()).first())?.id||null}
async function noteSession(db,req,scope,id,login=false){try{await recordSessionInfo(db,req,scope,id,{login})}catch{/* Optional metadata must not block authentication. */}}
async function sessionInfoView(db,actor){try{return await listSessionInfo(db,actor)}catch{return null}}
async function setSession(db,req,pages,verifier,salt){
 const raw=token(),exp=now()+SESSION_TTL,id=await hash(pages?'pages:'+raw:raw);
 await db.prepare('DELETE FROM owner_sessions WHERE expires<=?').bind(now()).run();
 // A key replacement can occur after proof comparison but before issuance.
 // Bind insertion to the exact still-current key in a single SQL statement.
 const inserted=await db.prepare('INSERT INTO owner_sessions(id,expires) SELECT ?,? WHERE EXISTS(SELECT 1 FROM owner_key WHERE id=1 AND verifier=? AND salt=?)').bind(id,exp,verifier,salt).run();
 if(!inserted.meta?.changes)return json({error:'Key changed. Sign in again.'},401);
 await noteSession(db,req,'owner',id,true);
 if(pages)return json({ok:true,token:raw,expires:exp});
 const prior=await driveSession(req,db,false);if(prior)await db.prepare('DELETE FROM drive_access_sessions WHERE id=?').bind(prior.id).run();
 const response=json({ok:true},200,{'set-cookie':COOKIE+'='+raw+'; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Strict'});response.headers.append('set-cookie',DRIVE_COOKIE+'=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict');return response;
}
const normalizeEmail=v=>typeof v==='string'&&v.trim().length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())?v.trim().toLowerCase():null;
const driveSalt=email=>hash('Pidailey Drive key v1:'+email);
function rawCredential(req,pages){if(pages){const h=req.headers.get('authorization')||'';return h.startsWith('Bearer ')?h.slice(7):null}return (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(DRIVE_COOKIE+'='))?.slice(DRIVE_COOKIE.length+1)}
async function driveSession(req,db,pages){
 const raw=rawCredential(req,pages);if(!valid(raw))return null;
 const id=await hash((pages?'drive:pages:':'drive:cookie:')+raw);
 return await db.prepare('SELECT s.id,s.profile,s.expires FROM drive_access_sessions s JOIN drive_access_keys k ON k.profile=s.profile AND k.email=s.email AND k.created=s.key_created JOIN drive_profiles p ON p.id=s.profile AND lower(p.email)=s.email AND p.active=1 WHERE s.id=? AND s.expires>?').bind(id,now()).first()||null
}
async function setDriveSession(db,req,key,pages,attemptId){
 const raw=token(),exp=now()+SESSION_TTL,id=await hash((pages?'drive:pages:':'drive:cookie:')+raw),at=iso();
 // A random client attempt identifier is unrelated to any issued session or
 // credential. An HTTP retry of the same explicit attempt keeps one notice;
 // older clients receive an independent reference for each explicit unlock.
 const attempt=typeof attemptId==='string'&&/^[a-f0-9]{32}$/.test(attemptId)?attemptId:crypto.randomUUID();
 const reference='pm-'+(await hash(JSON.stringify(['drive-login-v1',key.profile,key.email,key.created,attempt]))).slice(0,24);
 // D1 batches execute in order and transactionally. The notice is inserted
 // only if this exact new session exists. If session issuance or notice
 // persistence fails, neither survives the transaction. No session ID,
 // proof, raw token, IP, or key is stored in the mail journal.
 const results=await db.batch([
  db.prepare('DELETE FROM drive_access_sessions WHERE expires<=?').bind(now()),
  db.prepare("INSERT INTO drive_access_sessions(id,profile,email,key_created,expires) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND lower(p.email)=k.email AND p.active=1 WHERE k.profile=? AND k.email=? AND k.created=? AND k.verifier=?) AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?))").bind(id,key.profile,key.email,key.created,exp,key.profile,key.email,key.created,key.verifier,...driveRosterBounds()),
  db.prepare("INSERT OR IGNORE INTO project_mail_events(event_key,profile,recipient,kind,template_version,status,created,updated) SELECT ?,s.profile,s.email,'drive_login',1,'pending',?,? FROM drive_access_sessions s WHERE s.id=? AND s.profile=? AND s.email=? AND s.key_created=?").bind(reference,at,at,id,key.profile,key.email,key.created)
 ]);
 if(!results?.[1]?.meta?.changes)return await driveRosterFresh(db)?json({error:'Invalid email or Drive key.'},401):rosterUnavailable();
 await noteSession(db,req,'drive',id,true);
 if(pages)return json({ok:true,token:raw,expires:exp,access:'drive'});
 const prior=await session(req,db);if(prior)await db.prepare('DELETE FROM owner_sessions WHERE id=?').bind(prior).run();
 const response=json({ok:true,access:'drive'},200,{'set-cookie':DRIVE_COOKIE+'='+raw+'; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Strict'});response.headers.append('set-cookie',COOKIE+'=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict');return response
}
async function driveAuth(req,db,path,pages){
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>1024)return denied(400);
 const body=await req.text();if(body.length>1024)return denied(400);let data;try{data=JSON.parse(body)}catch{return denied(400)}
 const email=normalizeEmail(data?.email);if(!email)return json({error:'Enter a valid email address.'},400);
 if(path==='/auth/drive-challenge'){
  // Owner explicitly authorized this bounded binary eligibility disclosure.
  // Independent challenge buckets preserve the proof/owner attempt budget.
  if(!await rate(req,db,'drive-challenge'))return json({error:'Too many attempts. Try in 10 minutes.'},429);
  // One read binds registration and exact active identity to the same fresh
  // authoritative private roster. No profile IDs, email echoes or key data.
  const eligibility=await db.prepare("SELECT (SELECT COUNT(*) FROM drive_profiles WHERE active=1 AND lower(email)=?) AS matches,(SELECT COUNT(*) FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND lower(p.email)=k.email AND p.active=1 WHERE k.email=?) AS registered FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?)").bind(email,email,...driveRosterBounds()).first();
  if(!eligibility)return rosterUnavailable();
  if(eligibility.matches!==1||eligibility.registered!==1)return json({error:'Email not connected with database',code:'drive_email_not_connected'},403);
  return json({eligible:true,salt:await driveSalt(email)});
 }
 if(!await rate(req,db))return json({error:'Too many attempts. Try in 10 minutes.'},429);
 if(!await driveRosterFresh(db))return rosterUnavailable();
 if(!valid(data.proof))return json({error:'Invalid email or Drive key.'},401);
 const rows=(await db.prepare('SELECT k.profile,k.email,k.verifier,k.created FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND lower(p.email)=k.email AND p.active=1 WHERE k.email=? LIMIT 2').bind(email).all()).results;
 const key=rows.length===1?rows[0]:null,proof=await hash(data.proof),expected=key?.verifier||await hash('invalid:'+email);
 const ok=compare(proof,expected);if(!key||!ok)return json({error:'Invalid email or Drive key.'},401);
 return await setDriveSession(db,req,key,pages,data.attemptId)
}
async function rate(req,db,scope='proof'){
 const bucket=Math.floor(now()/600),challenge=scope==='drive-challenge',id=await hash((challenge?'rate:drive-challenge:':'rate:')+String(req.headers.get('CF-Connecting-IP')||'unknown'));
 for(const [k,limit] of [[id,8],[challenge?'global:drive-challenge':'global',60]]){
  const r=await db.prepare('INSERT INTO auth_rate(id,bucket,count) VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET count=CASE WHEN bucket=excluded.bucket THEN count+1 ELSE 1 END,bucket=excluded.bucket RETURNING count').bind(k,bucket).first();
  if((r?.count||0)>limit)return false;
 }
 return true;
}
async function auth(req,env,path,pages=false){
 const db=env.DB;
 if(path==='/auth/challenge'&&req.method==='GET'){
  const row=await db.prepare('SELECT salt,verifier IS NOT NULL AS configured FROM owner_key WHERE id=1').first();
  if(!row)return denied(503);
  return json({salt:row.salt,configured:!!row.configured});
 }
 if(req.method!=='POST'||(!pages&&!sameOrigin(req)))return denied(403);
 if(path==='/auth/session'){
  if(pages||new URL(req.url).origin!==CONSOLE_BROWSER_ORIGIN)return denied(403);
  // Existing cookie only; no bearer, renewal, session insertion, or profile data.
  const id=await session(req,db),ds=await driveSession(req,db,false);
  if(id&&ds)return denied(403);
  return id||ds?new Response(null,{status:204,headers}):denied();
 }
 if(path==='/auth/drive-challenge'||path==='/auth/drive-unlock')return driveAuth(req,db,path,pages);
 if(path==='/auth/lock'){
  const id=pages?await bearerSession(req,db):await session(req,db);if(id)await db.prepare('DELETE FROM owner_sessions WHERE id=?').bind(id).run();
  const ds=await driveSession(req,db,pages);if(ds)await db.prepare('DELETE FROM drive_access_sessions WHERE id=?').bind(ds.id).run();
  return lockedResponse();
 }
 if(path==='/auth/remember'){
  if(!pages)return denied(403);
  const id=await bearerSession(req,db);if(!id){
   const ds=await driveSession(req,db,true);if(!ds)return denied();
   if(!await driveRosterFresh(db))return rosterUnavailable();
   const t=now(),exp=t+SESSION_TTL;
   await db.prepare('UPDATE drive_access_sessions SET expires=? WHERE id=? AND expires>? AND expires<?').bind(exp,ds.id,t,exp-86400).run();
   const renewed=await driveSession(req,db,true);if(!renewed)return denied();if(!await driveRosterFresh(db))return rosterUnavailable();await noteSession(db,req,'drive',renewed.id);return json({ok:true,expires:renewed.expires,access:'drive'});
  }
  // Renew authenticated devices at most once per day. Never revive an expired or revoked token.
  const t=now(),exp=t+SESSION_TTL;
  await db.prepare('UPDATE owner_sessions SET expires=? WHERE id=? AND expires>? AND expires<?').bind(exp,id,t,exp-86400).run();
  const row=await db.prepare('SELECT expires FROM owner_sessions WHERE id=? AND expires>?').bind(id,t).first();
  if(!row)return denied();await noteSession(db,req,'owner',id);return json({ok:true,expires:row.expires});
 }
 if(!['/auth/setup','/auth/unlock'].includes(path))return denied(404);
 if(!await rate(req,db))return json({error:'Too many attempts. Try in 10 minutes.'},429);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>2048)return denied(400);
 const text=await req.text();if(text.length>2048)return denied(400);let data;try{data=JSON.parse(text)}catch{return denied(400)}
 if(!valid(data?.proof))return denied(400);
 const key=await db.prepare('SELECT salt,verifier,invite_hash,invite_expires FROM owner_key WHERE id=1').first();if(!key)return denied(503);
 const verifier=await hash(data.proof);
 if(path==='/auth/setup'){
  if(key.verifier||!valid(data.invite)||key.invite_expires<=now()||!compare(await hash(data.invite),key.invite_hash))return denied(403);
  const updated=await db.prepare('UPDATE owner_key SET verifier=?,invite_hash=NULL,invite_expires=NULL WHERE id=1 AND verifier IS NULL AND invite_hash=? AND invite_expires>?').bind(verifier,key.invite_hash,now()).run();
  if(!updated.meta?.changes)return denied(403);
 }else if(!key.verifier||!compare(verifier,key.verifier))return json({error:'Invalid key.'},401);
 return setSession(db,req,pages,verifier,key.salt);
}
const RUN_PATH=/^runs\/([A-Za-z0-9][A-Za-z0-9._-]{0,119})\/(?:state|artifacts)\.json$/;
function githubRuns(event){const names=new Set();for(const c of Array.isArray(event?.commits)?event.commits:[]){for(const file of [...(Array.isArray(c.added)?c.added:[]),...(Array.isArray(c.modified)?c.modified:[]),...(Array.isArray(c.removed)?c.removed:[])]){if(typeof file==='string'){const m=RUN_PATH.exec(file);if(m)names.add(m[1])}}}return [...names].slice(0,50)}
async function receiveGithub(req,env,ctx){
 if(req.method!=='POST'||typeof env.GITHUB_WEBHOOK_SECRET!=='string'||env.GITHUB_WEBHOOK_SECRET.length<32)return denied(403);
 if(Number(req.headers.get('content-length')||0)>500000)return denied(413);
 const raw=await req.text();if(raw.length>500000)return denied(413);
 const sig=req.headers.get('X-Hub-Signature-256')||'';
 if(!/^sha256=[0-9a-f]{64}$/.test(sig))return denied(403);
 const key=await crypto.subtle.importKey('raw',encoder.encode(env.GITHUB_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const expected=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
 if(!compare(sig,'sha256='+expected))return denied(403);
 let event;try{event=JSON.parse(raw)}catch{return denied(400)}// A renamed GitHub handle is not an identity. Bind even signed events to the exact immutable repository and owner IDs.
 if(event.repository?.full_name!=='pidailey/videoworkflow'||event.repository.id!==1510420184||event.repository.owner?.id!==316597086)return denied(403);
 if(req.headers.get('X-GitHub-Event')==='ping')return json({ok:true});
 const delivery=req.headers.get('X-GitHub-Delivery')||'';
 if(req.headers.get('X-GitHub-Event')!=='push'||event.ref!=='refs/heads/main'||!/^([a-f0-9]{40})$/.test(event.after)||!(/^[a-f0-9-]{36}$/i.test(delivery)))return json({ok:true,ignored:true});
 const runs=githubRuns(event);if(!runs.length&&!event.forced&&!(Number.isInteger(event.size)&&event.size>event.commits?.length))return json({ok:true,ignored:true});
 const t=iso(),until=await providerCooldown(env.DB,'github');await env.DB.prepare("INSERT OR IGNORE INTO sync_inbox(id,payload,status,created,updated,next_attempt) VALUES(?,?,'pending',?,?,?)").bind('github:'+delivery,JSON.stringify({github:{sha:event.after,runs}}),t,t,until).run();
 if(ctx?.waitUntil)ctx.waitUntil(processInbox(env));
 return json({ok:true,queued:true},202);
}
async function githubSnapshot(db,event,fetcher=fetch){
 if(!/^[a-f0-9]{40}$/.test(event?.sha||'')||!Array.isArray(event.runs)||event.runs.length>50||!event.runs.every(r=>typeof r==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(r)))throw Error('Invalid GitHub event reference');
 const oldRow=await db.prepare("SELECT payload FROM workspace WHERE id='workflow'").first();
 const old=oldRow?JSON.parse(oldRow.payload):{runs:[],qa:{}},map=new Map((old.runs||[]).map(s=>[s.run,s])),qa={...(old.qa||{})};let changed=false;
 for(const run of event.runs){
  const fetchFile=file=>readJson('https://raw.githubusercontent.com/pidailey/videoworkflow/'+event.sha+'/runs/'+encodeURIComponent(run)+'/'+file,{headers:{'User-Agent':'Pidailey-Studio-Webhook/1.0'}},fetcher,500000);
  const pair=await Promise.allSettled([fetchFile('state.json'),fetchFile('artifacts.json')]);
  const errors=pair.filter(x=>x.status==='rejected').map(x=>x.reason);
  if(errors.length){
   // Both immutable reads were already started. Keep the longest explicit
   // retry horizon from the pair rather than the first response to settle.
   const rateLimited=errors.find(e=>String(e?.message).includes('HTTP 429'));
   if(rateLimited){
    rateLimited.retryAfterMs=Math.max(0,...errors.map(e=>Number.isFinite(e?.retryAfterMs)?e.retryAfterMs:0));
    throw rateLimited;
   }
   const ranked=errors.filter(e=>Number.isFinite(e?.retryAfterMs)&&e.retryAfterMs>0&&/HTTP (408|5[0-9]{2})/.test(String(e?.message))).sort((a,b)=>b.retryAfterMs-a.retryAfterMs);
   throw ranked[0]||errors[0];
  }
  const [state,art]=pair.map(x=>x.value);
  if(state.run!==run||!Number.isSafeInteger(state.revision)||state.revision<1||!state.steps||typeof state.steps!=='object'||Array.isArray(state.steps)||Object.keys(state.steps).length>12||!Array.isArray(art.artifacts)||art.artifacts.length>250)throw Error('Invalid GitHub run state');
  const previous=map.get(run);if(previous&&state.revision<previous.revision)throw Error('GitHub revision regressed');
  const {topic,format,version,minutes,revision,steps,approvals,render_backend,agent_overrides,reference,reference_url,creative}=state;const artifacts=art.artifacts.map(({type,file,location,verified,duration})=>({type,file,location,verified,duration}));
  const next=projectRunCreative({run,topic,format,version,minutes,revision,steps,approvals,render_backend,agent_overrides,reference,reference_url,creative,artifacts});
  if(previous&&JSON.stringify(previous)===JSON.stringify(next))continue;
  if(steps['09-render-qa']?.state!=='done'||previous?.steps?.['09-render-qa']?.state!=='done'||JSON.stringify(previous?.artifacts?.filter(a=>a.type==='final_video'))!==JSON.stringify(artifacts.filter(a=>a.type==='final_video')))delete qa[run];
  map.set(run,next);changed=true;
 }
 return {runs:[...map.values()],qa,syncNote:changed?'GitHub push verified; Drive and analytics are reconciled on scheduled sync.':'GitHub push verified; revision unchanged'};
}
const PROVIDER_SOURCES=['github','drive','cloudflare'];
const parse=(s,fallback=null)=>{try{return JSON.parse(s)}catch{return fallback}};
const isTime=t=>typeof t==='string'&&Number.isFinite(Date.parse(t));
const scopeName=id=>id.startsWith('native:')?id.split(':')[1]:id.startsWith('github:')?'github':'coordinator';
const cleanSource=id=>PROVIDER_SOURCES.includes(scopeName(id))?scopeName(id):'coordinator';
function failure(error){
 const text=String(error?.message||'');
 const status=Number(/HTTP (\d{3})/.exec(text)?.[1]||/GitHub state read (\d{3})/.exec(text)?.[1]);
 if(status===429||status===408||status>=500||['TimeoutError','AbortError','TypeError'].includes(error?.name))return {kind:'transient',error:status?'Provider temporarily unavailable (HTTP '+status+')':'Provider temporarily unavailable'};
 if(status===401||status===403)return {kind:'permission',error:'Provider access denied (HTTP '+status+'); retain last verified snapshot'};
 if(/stale|regressed/i.test(text))return {kind:'stale',error:'Stale or regressed observation rejected'};
 if(/configured|credential|identity|scope/i.test(text))return {kind:'setup',error:'Provider identity or configuration could not be verified'};
 return {kind:'invalid',error:'Invalid, incomplete or unsupported sync observation; retained last verified data'};
}
async function currentWorkflow(db){const r=await db.prepare("SELECT payload,updated FROM workspace WHERE id='workflow'").first();return r?{...parse(r.payload,{}),updated:r.updated}:null}
async function githubObservation(db){const r=await db.prepare("SELECT payload FROM workspace WHERE id='github_observation'").first();return parse(r?.payload)}
function sameIDs(a,b){return a.length===b.length&&new Set(a.map(x=>x.run)).size===a.length&&new Set(b.map(x=>x.run)).size===b.length&&a.every(r=>b.some(x=>x.run===r.run))}
function observation(data,job){
 if(!/^[a-f0-9]{40}$/.test(data.githubHead||'')||!isTime(data.observedAt)||!isTime(job.created)||Date.parse(data.observedAt)>Math.min(Date.now()+5000,Date.parse(job.created)+5000))return null;
 return {sha:data.githubHead,observedAt:data.observedAt};
}
function qaFor(data,canonical){
 return Object.fromEntries(Object.entries(data.qa||{}).filter(([id])=>canonical.some(r=>r.run===id&&data.runs.some(s=>s.run===id&&s.revision===r.revision))));
}
async function saveObservation(db,data,source){
 if(!data.githubHead||!isTime(data.observedAt))return;
 const t=iso(),payload={sha:data.githubHead,observedAt:data.observedAt,source,creativeProjection:1,runs:data.runs.map(r=>({run:r.run,revision:r.revision}))};
 const prev=await githubObservation(db);
 if(prev&&Date.parse(prev.observedAt)>Date.parse(payload.observedAt))return;
 // Only the trusted native/webhook tree reader can create this marker.
 // A stamped coordinator observation of the same exact head may preserve it
 // but cannot inject a new marker or carry it across a changed run/revision.
 const evidence=(source==='native'||source==='webhook')?data.nativeEvidence:
  prev?.sha===payload.sha&&Array.isArray(prev.runs)&&sameIDs(prev.runs,payload.runs)&&payload.runs.every(r=>prev.runs.some(p=>p.run===r.run&&p.revision===r.revision))?prev.nativeEvidence:null;
 if(evidence?.schema===1&&evidence.creativeProjection===1&&typeof evidence.runsTree==='string'&&evidence.runsTree.length===40&&/^[a-f0-9]{40}$/.test(evidence.runsTree)&&typeof evidence.projectionSha256==='string'&&evidence.projectionSha256.length===64&&/^[a-f0-9]{64}$/.test(evidence.projectionSha256))payload.nativeEvidence={schema:1,creativeProjection:1,runsTree:evidence.runsTree,projectionSha256:evidence.projectionSha256};
 await db.prepare("INSERT INTO workspace(id,payload,updated) VALUES('github_observation',?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated").bind(JSON.stringify(payload),t).run();
}
async function saveCheckpoint(db){
 const w=await currentWorkflow(db);if(!w||!Array.isArray(w.runs))return;
 // Content-addressed and bounded: only workflow states and QA reports, never
 // provider inventory, analytics, access credentials or session/verifier data.
 const snapshot={schema:1,runs:w.runs,qa:w.qa||{}},serialized=JSON.stringify(snapshot);
 if(serialized.length>500000)return;
 const id=await hash(serialized);
 await db.prepare("INSERT OR IGNORE INTO run_checkpoints(id,payload,run_count,created) VALUES(?,?,?,?)").bind(id,serialized,w.runs.length,iso()).run();
 await db.prepare("DELETE FROM run_checkpoints WHERE id NOT IN (SELECT id FROM run_checkpoints ORDER BY created DESC,id DESC LIMIT 12)").run();
}
async function discardObsoleteWork(db,runs){
 // Do not contact an agent or deliver obsolete pending events after a run
 // has been authoritatively removed. Preserve historical records.
 const ids=runs.map(r=>r.run),clause=ids.length?' AND run NOT IN ('+ids.map(()=>'?').join(',')+')':'';
 await db.prepare("UPDATE requests SET status='cancelled',result='Run no longer active',updated=? WHERE status='pending' AND run!=''"+clause).bind(iso(),...ids).run();
 const pushWhere=ids.length?' WHERE run NOT IN ('+ids.map(()=>'?').join(',')+')':'';
 await db.prepare("UPDATE push_deliveries SET status='failed',result='Run no longer active',updated=? WHERE status IN ('pending','sending') AND event_id IN (SELECT id FROM handoffs"+pushWhere+")").bind(iso(),...ids).run();
}
async function eventGenerations(db,old,runs){
 const previous=new Set((old?.runs||[]).map(r=>r.run)),next=new Set(runs.map(r=>r.run)),ids=[...new Set([...previous,...next])];
 const existing=(await db.prepare('SELECT run,generation,active FROM run_lifecycle WHERE active=1'+(ids.length?' OR run IN ('+ids.map(()=>'?').join(',')+')':'')).bind(...ids).all()).results;
 const byRun=new Map(existing.map(r=>[r.run,r]));
 const epochs={},changes=[];
 for(const run of next){
  const prior=byRun.get(run),persisted=old?.eventEpochs?.[run];
  let generation=prior?.generation||1;
  if(previous.has(run))generation=Math.max(generation+(prior?.active===0?1:0),Number.isInteger(persisted)?persisted:1);
  else if(prior)generation=prior.generation+1;
  else if(await db.prepare('SELECT id FROM handoffs WHERE run=? LIMIT 1').bind(run).first())generation=2;
  epochs[run]=generation;
  if(!prior||prior.active!==1||prior.generation!==generation)changes.push({run,generation,active:1});
 }
 for(const row of existing)if(row.active===1&&!next.has(row.run))changes.push({run:row.run,generation:row.generation,active:0});
 for(const run of previous)if(!next.has(run)&&!byRun.has(run))changes.push({run,generation:old?.eventEpochs?.[run]||1,active:0});
 return {epochs,changes};
}
async function persistGenerations(db,changes){
 if(!changes.length)return;
 const t=iso();
 await db.batch(changes.map(x=>db.prepare('INSERT INTO run_lifecycle(run,generation,active,updated) VALUES(?,?,?,?) ON CONFLICT(run) DO UPDATE SET generation=excluded.generation,active=excluded.active,updated=excluded.updated').bind(x.run,x.generation,x.active,t)));
}
async function workflowIngest(db,data,env,source){
 validateSnapshot(data);data={...data,runs:data.runs.map(projectRunCreative)};
 if(new Set(data.runs.map(r=>r.run)).size!==data.runs.length)throw Error('Duplicate runs');
 const old=await currentWorkflow(db);
 if(data.runs.some(r=>(old?.runs||[]).some(o=>o.run===r.run&&o.revision>r.revision)))throw Error('Stale revision');
 const generations=await eventGenerations(db,old,data.runs);
 await saveCheckpoint(db); // keep last verified state if a replacement is interrupted
 // Ingest atomically commits the new workflow and handoffs. Defer push
 // deliveries until obsolete pending deliveries have been cancelled.
 const result=await ingest(db,{...data,eventEpochs:generations.epochs},{...env,VAPID_PRIVATE_JWK:undefined});
 await persistGenerations(db,generations.changes);
 await discardObsoleteWork(db,data.runs);
 await saveObservation(db,data,source);
 await saveCheckpoint(db);
 result.push=await deliverPush(db,env);
 return result;
}
async function mergeCoordinator(env,queued,job,fetcher){
 const db=env.DB;
 validateSnapshot(queued);queued={...queued,runs:queued.runs.map(projectRunCreative)};
 if(new Set(queued.runs.map(r=>r.run)).size!==queued.runs.length)throw Error('Duplicate runs');
 const old=await currentWorkflow(db),verified=await githubObservation(db),stamp=observation(queued,job);
 if((queued.githubHead!==undefined||queued.observedAt!==undefined)&&!stamp)throw Error('Invalid coordinator GitHub observation');
 // Drop delayed snapshots rather than permitting stale roster revocations,
 // stale QA, or historical runs to replace a newer verified state.
 if(old&&isTime(job.created)&&Date.parse(job.created)<Date.parse(old.updated))throw Error('Stale queued snapshot');
 if(verified&&stamp&&Date.parse(stamp.observedAt)<Date.parse(verified.observedAt))throw Error('Stale GitHub observation');
 if(verified&&stamp&&stamp.sha===verified.sha&&(!sameIDs(queued.runs,verified.runs||[])||queued.runs.some(r=>r.revision!==(verified.runs||[]).find(x=>x.run===r.run)?.revision)))throw Error('Stale or inconsistent immutable observation');
 if(stamp){
  // Same immutable HEAD/revision cannot describe different workflow data.
  // Coordinator may supply independently verified QA, roster and analytics.
  if(verified?.sha===stamp.sha&&old&&verified.creativeProjection===1)return {...queued,runs:old.runs.map(projectRunCreative),qa:{...(old.qa||{}),...qaFor(queued,old.runs)},githubHead:stamp.sha,observedAt:stamp.observedAt};
  return {...queued,githubHead:stamp.sha,observedAt:stamp.observedAt};
 }
 // Migration compatibility: a first coordinator snapshot is permitted.
 if(!old)return queued;
 // Legacy snapshots without exact GitHub HEAD metadata may enrich current
 // state, but a run-set change requires a fresh verified GitHub observation.
 if(!sameIDs(old.runs||[],queued.runs)||queued.runs.some(s=>(old.runs||[]).find(r=>r.run===s.run)?.revision!==s.revision)){
  try{
   if(await providerCooldown(db,'github'))throw Error('Provider retry deferred');
   const current=await githubReconcile(db,githubSnapshot,fetcher);
   const merged={...queued,...current,qa:{...current.qa,...qaFor(queued,current.runs)}};
   return merged;
  }catch{
   // Preserve the verified run set, still accept a separately successful and
   // newer coordinator roster/analytics; never infer deletion from failure.
   const kept={...queued,runs:old.runs,qa:{...(old.qa||{}),...qaFor(queued,old.runs)},syncNote:'GitHub verification unavailable; previous run state retained.'};
   delete kept.githubHead;delete kept.observedAt;return kept;
  }
 }
 // Same revision with differing artifacts/state is not accepted from an
 // unstamped legacy snapshot. QA can be updated against the exact revision.
 const kept={...queued,runs:old.runs,qa:{...(old.qa||{}),...qaFor(queued,old.runs)}};
 delete kept.githubHead;delete kept.observedAt;return kept;
}
async function processInbox(env){
 const db=env.DB,holder=token(),exp=now()+120,started=Date.now();
 await db.prepare("INSERT OR IGNORE INTO sync_lock(id,holder,expires) VALUES(1,'',0)").run();
 const lock=await db.prepare('UPDATE sync_lock SET holder=?,expires=? WHERE id=1 AND expires<=?').bind(holder,exp,now()).run();
 if(!lock.meta?.changes)return;
 try{await processOne(env);if(discordNotificationsReady(env)&&Date.now()-started<105000&&(await registrationView(env)).ready){try{await drainNotice(db,env.DISCORD_IDENTITY,true,Date.now(),Date.now,async()=>Date.now()-started<105000&&!['near_limit','exhausted'].includes((await quotaStatus(db)).status))}catch{}}}finally{await db.prepare('UPDATE sync_lock SET holder=?,expires=0 WHERE id=1 AND holder=?').bind('',holder).run()}
}
async function processOne(env){
 const db=env.DB,t=iso(),stale=new Date(Date.now()-10*60000).toISOString();
 let job;
 // A queued source may predate a failure on another job. Move all of its
 // eligible jobs behind the same horizon without consuming attempts or
 // blocking an unrelated source or an authoritative coordinator snapshot.
 for(let i=0;i<4;i++){
  job=await db.prepare("SELECT id,payload,created,attempts FROM sync_inbox WHERE (status='pending' AND (next_attempt IS NULL OR next_attempt<=?)) OR (status='processing' AND updated<?) ORDER BY created,id LIMIT 1").bind(t,stale).first();
  if(!job)break;
  const source=cleanSource(job.id),until=PROVIDER_SOURCES.includes(source)?await providerCooldown(db,source):null;
  if(!until)break;
  await db.prepare("UPDATE sync_inbox SET status='pending',next_attempt=? WHERE (id LIKE ? OR id LIKE ?) AND ((status='pending' AND (next_attempt IS NULL OR next_attempt<?)) OR (status='processing' AND updated<?))").bind(until,'native:'+source+':%',source==='github'?'github:%':'',until,stale).run();
  job=null;
 }
 if(!job){await deliverPush(db,env);return}
 const locked=await db.prepare("UPDATE sync_inbox SET status='processing',updated=?,attempts=attempts+1 WHERE id=? AND ((status='pending' AND (next_attempt IS NULL OR next_attempt<=?)) OR (status='processing' AND updated<?))").bind(t,job.id,t,stale).run();
 if(!locked.meta?.changes)return;
 let source=cleanSource(job.id),retryable=false;
 try{
  if(job.payload.length>500000)throw Error('Snapshot too large');
  const queued=JSON.parse(job.payload);
  let record;
  const deadline=Date.now()+75000;let providerReads=0;
  // Free-tier budget: reserve room for delivery requests; every provider
  // invocation has a hard request/time bound and cannot fall through to paid services.
  const fetcher=(url,options={})=>{
   if(++providerReads>35)throw Error('Provider read budget exceeded');
   return fetch(url,{...options,signal:AbortSignal.timeout(Math.min(25000,Math.max(1,deadline-Date.now())))});
  };
  if(queued.native||queued.github){
   // Every signed GitHub delivery reconciles current main, not its possibly
   // delayed historical after-SHA. The exact current immutable commit is read.
   if(queued.native==='github'||queued.github){
    source='github';retryable=true;
    const data=await githubReconcile(db,githubSnapshot,fetcher);
    const result=await workflowIngest(db,data,env,queued.github?'webhook':'native');
    record={ok:true,source,revision:result.revision,updated:result.updated,push:result.push,message:'GitHub main reconciled.'};
   }else if(queued.native==='drive'){
    source='drive';retryable=true;
    const row=await db.prepare("SELECT payload FROM workspace WHERE id='workflow'").first();
    if(!row)throw Error('No verified workflow yet; Drive roster retained');
    const data=await driveReconcile(env,JSON.parse(row.payload).runs||[],fetcher);
    await applyRoster(db,data);
    record={ok:true,source,partial:!!data.failed,message:data.failed?'Drive roster checked; some account inventories retained.':'Drive roster and inventories refreshed.'};
   }else if(queued.native==='cloudflare'){
    source='cloudflare';retryable=true;
    const stats=await cloudflareReconcile(env,fetcher);
    await db.prepare("INSERT INTO workspace(id,payload,updated) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated=excluded.updated WHERE excluded.updated>=workspace.updated").bind('cloudflare_stats',JSON.stringify(stats),stats.checkedAt).run();
    record={ok:true,source,message:'Cloudflare provider metrics refreshed.'};
   }else throw Error('Invalid native sync source');
  }else{
   const data=await mergeCoordinator(env,queued,job,fetcher);
   const result=await workflowIngest(db,data,env,'coordinator');
   record={ok:true,source:'coordinator',revision:result.revision,updated:result.updated,push:result.push,message:data.syncNote};
  }
  await db.prepare("UPDATE sync_inbox SET status='done',payload='{}',result=?,updated=?,next_attempt=NULL,failure_kind=NULL WHERE id=? AND status='processing'").bind(JSON.stringify(record),iso(),job.id).run();
 }catch(error){
  const fail=failure(error),attempts=(job.attempts||0)+1;
  const retry=retryable&&fail.kind==='transient'&&attempts<3;
  const providerDelay=Number(error?.retryAfterMs)||0,nowAt=Date.now();
  const requested=providerDelay>0&&Number.isFinite(providerDelay)&&Number.isFinite(new Date(nowAt+providerDelay).getTime())?providerDelay:0;
  const delay=Math.max((retry?Math.min(20,2**attempts):30)*60000,requested);
  // A terminal transient job is dead-lettered but retains the provider's
  // retry horizon. A fresh scheduled/manual/webhook job cannot evade it.
  const next=retryable&&fail.kind==='transient'?new Date(nowAt+delay).toISOString():null;
  // Only a validated native or signed webhook retry retains its small reference
  // payload. Terminal failures and coordinator jobs never retain private snapshots.
  await db.prepare("UPDATE sync_inbox SET status=?,payload=?,result=?,updated=?,next_attempt=?,failure_kind=? WHERE id=? AND status='processing'").bind(retry?'pending':'failed',retry?job.payload:'{}',JSON.stringify({ok:false,source,error:fail.error,retry}),iso(),next,fail.kind,job.id).run();
 }
}
function lockedResponse(data={ok:true}){
 const h=new Headers(headers);h.set('content-type','application/json;charset=utf-8');
 for(const name of [COOKIE,DRIVE_COOKIE])h.append('Set-Cookie',name+'=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict');
 return new Response(JSON.stringify(data),{headers:h});
}
// Optional owner-observed Composio usage is not native Cloudflare telemetry.
// Keep it in an independent trusted D1 row; never poll/charge a provider,
// trust a client write, infer remaining quota, or expose raw account metadata.
const COMPOSIO_PERIODS=new Set(['dashboard_total_period_unspecified','current_billing_period','lifetime','last_30_days','last_7_days']);
const COMPOSIO_OBSERVATION_MAX_AGE=24*3600000;
const usageNumber=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e12?v:null;
function observationTime(v){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)||!isTime(v))return null;
 const canonical=new Date(v).toISOString();return canonical===(v.includes('.')?v:v.slice(0,-1)+'.000Z')?canonical:null;
}
function observedBreakdown(value,kind='provider'){
 if(!Array.isArray(value)||!value.length||value.length>20)return null;
 const out=[],seen=new Set();for(const x of value){
  const provider=x?.provider,tool=x?.tool,connectionAlias=x?.connectionAlias,calls=usageNumber(x?.toolCalls),period=COMPOSIO_PERIODS.has(x?.period)?x.period:null;
  if(typeof provider!=='string'||!Object.hasOwn(REGISTRY_TOOLKITS,provider)||calls===null)return null;
  if(kind==='tool'&&(typeof tool!=='string'||tool.length>80||!(/^[A-Z][A-Z0-9_]*$/).test(tool)||!tool.startsWith(provider.toUpperCase()+'_')||tool===provider.toUpperCase()+'_'))return null;
  if(kind==='connection'&&(typeof connectionAlias!=='string'||!(/^connection-(?:[1-9]|1[0-9]|20)$/).test(connectionAlias)))return null;
  const key=kind==='tool'?provider+'|'+tool:kind==='connection'?provider+'|'+connectionAlias:provider;if(seen.has(key))return null;seen.add(key);
  const row={provider,toolCalls:calls,period};
  if(kind==='tool')row.tool=tool;if(kind==='connection')row.connectionAlias=connectionAlias;out.push(row);
 }
 return out;
}
function observedAccount(a){
 if(!a||typeof a.id!=='string'||!(/^account-(?:[1-9]|1[0-9]|20)$/).test(a.id))return null;
 const observedAt=observationTime(a.observedAt);if(!observedAt||Date.parse(observedAt)>Date.now()+5000)return null;
 const toolCallsTotal=usageNumber(a.toolCallsTotal),result={
  id:a.id,observedAt,stale:Date.now()-Date.parse(observedAt)>COMPOSIO_OBSERVATION_MAX_AGE,
  toolCallsTotal,toolCallsPeriod:toolCallsTotal!==null&&COMPOSIO_PERIODS.has(a.toolCallsPeriod)?a.toolCallsPeriod:null,
  walletBalanceUsdCents:usageNumber(a.walletBalanceUsdCents),chargedLast30DaysUsdCents:usageNumber(a.chargedLast30DaysUsdCents),
  quotaRemaining:null,providerBreakdown:observedBreakdown(a.providerBreakdown),toolBreakdown:observedBreakdown(a.toolBreakdown,'tool'),connectionBreakdown:observedBreakdown(a.connectionBreakdown,'connection')
 };
 if(a.platform?.plan==='Hobby')result.platform={plan:'Hobby',monthlyToolCallLimit:usageNumber(a.platform.monthlyToolCallLimit),last7DaysToolCalls:usageNumber(a.platform.last7DaysToolCalls)};
 return result;
}
function projectComposioUsage(row){
 try{
  const s=typeof row?.payload==='string'&&row.payload.length<=16384?parse(row.payload,null):null;
  const observedAt=observationTime(s?.observedAt),storedAt=observationTime(row?.updated);
  if(s?.schema!==2||s.source!=='dashboard_observation'||!observedAt||storedAt!==observedAt||!Array.isArray(s.accounts)||!s.accounts.length||s.accounts.length>20)return null;
  const accounts=s.accounts.map(observedAccount);
  if(accounts.some(a=>!a)||new Set(accounts.map(a=>a.id)).size!==accounts.length||accounts.map(a=>a.observedAt).sort().at(-1)!==observedAt)return null;
  // Account observations are independent; never infer a global total or
  // combine separate For You and Platform scopes into a fabricated quota.
  return {source:'dashboard_observation',observedAt,stale:accounts.some(a=>a.stale),accounts};
 }catch{return null} // Optional observation failure must not hide Cloudflare data.
}
// Owner-confirmed display identities are independent of usage observations.
// Return only a bounded alias/email pair for accounts actually in the verified usage projection.
function projectComposioIdentities(row,usage){
 try{
  const s=typeof row?.payload==='string'&&row.payload.length<=8192?parse(row.payload,null):null;
  const at=observationTime(row?.updated);
  if(!usage||s?.schema!==1||s.source!=='owner_verified'||Object.keys(s).sort().join(',')!=='accounts,schema,source'||!at||Date.parse(at)>Date.now()+5000||!Array.isArray(s.accounts)||!s.accounts.length||s.accounts.length>20)return null;
  const seen=new Set(),out=[];
  for(const x of s.accounts){
   if(!x||Object.keys(x).sort().join(',')!=='email,id'||typeof x.id!=='string'||!/^account-(?:[1-9]|1[0-9]|20)$/.test(x.id)||seen.has(x.id)||typeof x.email!=='string'||x.email.length>254||x.email!==x.email.trim())return null;
   const parts=x.email.split('@');if(parts.length!==2)return null;const [local,domain]=parts;
   if(local.length>64||!(/^[A-Za-z0-9_%+-]+(?:[.][A-Za-z0-9_%+-]+)*$/).test(local)||!(/^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?[.])+[A-Za-z]{2,63}$/).test(domain))return null;
   seen.add(x.id);if(usage.accounts.some(a=>a.id===x.id))out.push({id:x.id,email:x.email});
  }
  return out.length?out:null;
 }catch{return null}
}
function infrastructureResponse(cf,cu,identity,providerObservations=null,driveProviderObservations=null){const composioUsage=projectComposioUsage(cu),composioAccountIdentities=projectComposioIdentities(identity,composioUsage);return json({...projectCloudflare(cf),composioUsage,...(composioAccountIdentities?{composioAccountIdentities}:{}),...(providerObservations?{providerObservations}:{}),...(driveProviderObservations?{driveProviderObservations}:{})})}
async function ownerInfrastructure(db,canonicalOwnerId=null){
 const cf=await db.prepare("SELECT payload,updated FROM workspace WHERE id='cloudflare_stats'").first();
 let cu=null,identity=null;try{cu=await db.prepare("SELECT payload,updated FROM workspace WHERE id='composio_usage' AND length(payload)<=16384").first()}catch{}
 try{identity=await db.prepare("SELECT payload,updated FROM workspace WHERE id='composio_account_identities' AND length(payload)<=8192").first()}catch{}
 // Additional provider-account observations are actual-owner, canonical-cookie
 // only; do not read them in legacy bearer or any shared Drive monitor path.
 let providerObservations=null,driveProviderObservations=null;
 if(canonicalOwnerId){
  try{const row=await db.prepare("SELECT payload,updated FROM workspace WHERE id=? AND length(payload)<=? AND EXISTS(SELECT 1 FROM owner_sessions WHERE id=? AND expires>?)").bind(PROVIDER_OBSERVATIONS_ROW,PROVIDER_OBSERVATIONS_MAX_BYTES,canonicalOwnerId,now()).first();providerObservations=projectProviderObservations(row)}catch{}
  driveProviderObservations=await readDriveStorageObservation(db,{scope:'owner',id:canonicalOwnerId});
  if(!await db.prepare("SELECT id FROM owner_sessions WHERE id=? AND expires>?").bind(canonicalOwnerId,now()).first())return denied();
 }
 return infrastructureResponse(cf,cu,identity,providerObservations,driveProviderObservations)
}
async function driveMonitorDenied(db){return await driveRosterFresh(db)?denied():rosterUnavailable()}
async function driveMonitorRead(db,id){
 const row=await monitorSnapshotRows(db,id,driveRosterBounds());if(!row)return driveMonitorDenied(db);
 if(!['full','read_only'].includes(row.mode))return denied(403);
 const actor=await resolveConsoleActor(db,'drive',id);if(!actor||actor.role!==row.mode)return denied(403);
 let providerObservations=null,driveProviderObservations=null;
 try{const p=await db.prepare("SELECT payload,updated FROM workspace WHERE id=? AND length(payload)<=? AND "+technicalGuard(actor,actor.role==='full')).bind(PROVIDER_OBSERVATIONS_ROW,PROVIDER_OBSERVATIONS_MAX_BYTES,...technicalBindings(actor,driveRosterBounds())).first();providerObservations=projectProviderObservations(p)}catch{}
 driveProviderObservations=await readDriveStorageObservation(db,actor);
 if(!await sameConsoleActor(db,actor))return denied(403);
 return infrastructureResponse({payload:row.cfPayload,updated:row.cfUpdated},{payload:row.cuPayload,updated:row.cuUpdated},actor.role==='full'?{payload:row.ciPayload,updated:row.ciUpdated}:null,providerObservations,driveProviderObservations)
}
const monitorRevision=async p=>hash(JSON.stringify([p.profile,p.email,p.created,p.verifier,p.mode,p.updated??null]));
const monitorRegistrationSql="SELECT p.id AS profile,p.label,k.email,k.created,k.verifier,COALESCE(m.mode,'none') AS mode,m.updated FROM drive_profiles p JOIN drive_access_keys k ON k.profile=p.id AND k.email=lower(p.email) LEFT JOIN monitor_permissions m ON m.profile=p.id AND m.email=k.email WHERE p.active=1 AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1";
async function monitorPermissionsApi(req,db,actor){
 if(!await technicalAllowed(db,actor,driveRosterBounds(),req.method!=='GET'))return denied(403);
 if(req.method==='GET'){
  const rows=(await db.prepare("WITH roster AS (SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?)) SELECT a.* FROM roster LEFT JOIN ("+monitorRegistrationSql+") a ON 1=1 ORDER BY a.profile LIMIT 51").bind(...driveRosterBounds()).all()).results;
  if(!rows.length)return rosterUnavailable();
  if(rows.length>50)return json({error:'Monitor account list unavailable'},503);
  const permissions=await Promise.all(rows.filter(p=>p.profile).map(async p=>({profile:p.profile,label:technicalLabel(p.label),mode:MONITOR_MODES.has(p.mode)?p.mode:'none',revision:await monitorRevision(p),updated:p.updated||null})));
  if(!await technicalAllowed(db,actor,driveRosterBounds()))return denied(403);
  return json({permissions})
 }
 if(req.method!=='POST'||!sameOrigin(req))return denied(403);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>1024)return denied(400);
 const text=await req.text();if(text.length>1024)return denied(400);let b;try{b=JSON.parse(text)}catch{return denied(400)}
 if(!b||Object.keys(b).length!==4||b.confirmed!==true||typeof b.profile!=='string'||!(/^googledrive_[A-Za-z0-9_-]{1,128}$/).test(b.profile)||!MONITOR_MODES.has(b.mode)||typeof b.revision!=='string'||!(/^[a-f0-9]{64}$/).test(b.revision))return denied(400);
 if(!await driveRosterFresh(db))return rosterUnavailable();
 const p=await db.prepare(monitorRegistrationSql+' AND p.id=?').bind(b.profile).first();
 if(!p||!compare(await monitorRevision(p),b.revision))return json({error:'Registration changed. Reload monitor permissions.'},409);
 const result=await db.prepare("INSERT INTO monitor_permissions(profile,email,mode,updated) SELECT p.id,k.email,?,? FROM drive_profiles p JOIN drive_access_keys k ON k.profile=p.id AND k.email=lower(p.email) WHERE p.active=1 AND p.id=? AND k.email=? AND k.created=? AND k.verifier=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1 AND "+technicalGuard(actor,true)+" AND EXISTS(SELECT 1 FROM workspace WHERE id='drive_roster' AND julianday(updated) BETWEEN julianday(?) AND julianday(?)) AND ((? IS NULL AND NOT EXISTS(SELECT 1 FROM monitor_permissions WHERE profile=p.id)) OR EXISTS(SELECT 1 FROM monitor_permissions WHERE profile=p.id AND email=k.email AND mode=? AND updated=?)) ON CONFLICT(profile) DO UPDATE SET email=excluded.email,mode=excluded.mode,updated=excluded.updated").bind(b.mode,iso(),p.profile,p.email,p.created,p.verifier,...technicalBindings(actor,driveRosterBounds()),...driveRosterBounds(),p.updated??null,p.mode,p.updated??null).run();
 if(!result.meta?.changes){if(!await technicalAllowed(db,actor,driveRosterBounds(),true))return denied(actor.scope==='owner'?401:403);return await driveRosterFresh(db)?json({error:'Registration or permission changed. Reload monitor permissions.'},409):rosterUnavailable()}
 return json({ok:true,profile:p.profile,mode:b.mode})
}
function nonneg(v){return Number.isFinite(v)&&v>=0?v:null}
function usage(used,limit){used=nonneg(used);limit=nonneg(limit);return {used,limit,percent:used!==null&&limit>0?Math.round(10000*used/limit)/100:null}}
async function quotaStatus(db){
 const row=await db.prepare("SELECT payload FROM workspace WHERE id='cloudflare_stats'").first(),m=parse(row?.payload,{});
 const today=iso().slice(0,10),fresh=isTime(m.checkedAt)&&Date.now()-Date.parse(m.checkedAt)<70*60000&&m.window?.todayUTC===today;
 const days=Array.isArray(m.d1?.days)?m.d1.days.filter(x=>x.date===today):[];
 const sum=k=>days.length&&days.every(x=>nonneg(x[k])!==null)?days.reduce((n,x)=>n+x[k],0):null;
 const workersRequests=usage(m.workers?.today?.requests,m.limits?.requestsDaily),d1RowsRead=usage(sum('rowsRead'),m.limits?.d1ReadsDaily),d1RowsWritten=usage(sum('rowsWritten'),m.limits?.d1WritesDaily);
 const rates=[workersRequests,d1RowsRead,d1RowsWritten].map(x=>x.percent).filter(x=>x!==null),max=Math.max(-1,...rates),sameDay=m.window?.todayUTC===today,status=sameDay&&max>=100?'exhausted':sameDay&&max>=80?'near_limit':!fresh||max<0?'unknown':'ok';
 return {basis:'Published free-tier reference only; actual billing plan not verified.',checkedAt:m.checkedAt||null,status,stale:!fresh,workersRequests,d1RowsRead,d1RowsWritten,buildLimitReached:typeof m.build?.has_reached_build_minutes_limit==='boolean'?m.build.has_reached_build_minutes_limit:null};
}
// Only bounded connected-account metadata, never account IDs, labels, emails
// or credential material. A connector connection does not prove API health.
const REGISTRY_TOOLKITS={github:'GitHub',googledrive:'Google Drive',cloudflare:'Cloudflare',youtube:'YouTube',gmail:'Gmail',googlesheets:'Google Sheets',googlecalendar:'Google Calendar',googledocs:'Google Docs',discordbot:'Discord Bot',vidiq_mcp:'vidIQ MCP',uptimerobot:'UptimeRobot'};
async function providerConnectionRegistry(db){
 const row=await db.prepare("SELECT payload FROM workspace WHERE id='provider_registry'").first(),snap=parse(row?.payload,{});
 const valid=snap?.schema===1&&isTime(snap.observedAt)&&Date.parse(snap.observedAt)<=Date.now()+5000&&Array.isArray(snap.items);
 const observedAt=valid?snap.observedAt:null,stale=!valid||Date.now()-Date.parse(observedAt)>26*3600000;
 const items=Object.entries(REGISTRY_TOOLKITS).map(([toolkit,label])=>{
  const matches=valid?snap.items.filter(x=>x?.toolkit===toolkit):[],x=matches.length===1?matches[0]:null;
  const count=Number.isInteger(x?.privateAccounts)&&x.privateAccounts>=0&&x.privateAccounts<=100?x.privateAccounts:null;
  const status=x?.status==='connected'&&count>0?'connected':x?.status==='not_connected'&&count===0?'not_connected':'unknown';
  return {toolkit,label,status,privateAccounts:status==='unknown'?null:count};
 });
 return {observedAt,stale,source:'Composio connected-account metadata (not a provider health or billing check)',items};
}
// Owner-only aggregate journal view; never select recipient, profile, message
// ID, event reference, body or provider response. A failed migration must not
// masquerade as zero activity. A send marked sent means Gmail accepted it.
async function mailDeliveryStatus(db){
 const totals={pending:0,sending:0,sent:0,uncertain:0,cancelled:0},kinds={welcome:0,key_replaced:0,drive_login:0,run_update:0,owner_review:0,digest:0};
 const since=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
 try{
  const rows=(await db.prepare("SELECT kind,status,COUNT(*) n,MAX(updated) last FROM project_mail_events WHERE status IN ('pending','sending','sent','uncertain','cancelled') AND updated>=? GROUP BY kind,status").bind(since).all()).results;
  let lastAccepted=null,lastLoginAccepted=null;
  for(const r of rows){
   if(!Object.hasOwn(kinds,r.kind)||!Object.hasOwn(totals,r.status)||!Number.isSafeInteger(r.n)||r.n<0)continue;
   totals[r.status]+=r.n;
   if(r.status==='sent'){
    kinds[r.kind]+=r.n;
    if(isTime(r.last)&&(!lastAccepted||Date.parse(r.last)>Date.parse(lastAccepted)))lastAccepted=r.last;
    if(r.kind==='drive_login'&&isTime(r.last)&&(!lastLoginAccepted||Date.parse(r.last)>Date.parse(lastLoginAccepted)))lastLoginAccepted=r.last;
   }
  }
  // The existing all-age aggregate now groups by kind as well as status.
  // This keeps the same two journal reads, with no event or recipient rows.
  const unresolved=(await db.prepare("SELECT kind,status,COUNT(*) n FROM project_mail_events WHERE status IN ('pending','sending','uncertain') GROUP BY kind,status").all()).results;
  const open={pending:0,sending:0,uncertain:0},loginOpen={pending:0,sending:0,uncertain:0};
  for(const r of unresolved)if(Object.hasOwn(open,r.status)&&Number.isSafeInteger(r.n)&&r.n>=0){
   open[r.status]+=r.n;
   if(r.kind==='drive_login')loginOpen[r.status]+=r.n;
  }
  return {available:true,since,totals,acceptedByKind:kinds,lastAccepted,unresolved:open,loginSecurity:{accepted:kinds.drive_login,lastAccepted:lastLoginAccepted,unresolved:loginOpen}};
 }catch{return {available:false}}
}
async function reliabilityStatus(env,actor){
 const db=env.DB,counts={pending:0,processing:0,done:0,failed:0};
 for(const x of (await db.prepare("SELECT status,COUNT(*) n FROM sync_inbox GROUP BY status").all()).results)if(Object.hasOwn(counts,x.status))counts[x.status]=x.n;
 const recent=(await db.prepare("SELECT id,status,attempts,updated,next_attempt,result,failure_kind FROM sync_inbox ORDER BY updated DESC LIMIT 40").all()).results;
 const projection=x=>({id:x.id.startsWith('native:')||x.id.startsWith('github:')?x.id.slice(0,120):'coordinator',source:cleanSource(x.id),status:x.status,attempts:x.attempts,updated:x.updated,nextAttempt:x.next_attempt,failureKind:x.failure_kind,error:x.failure_kind?failureMessage(x.failure_kind):null});
 const owner=await db.prepare('SELECT COUNT(*) n FROM owner_sessions WHERE expires>?').bind(now()).first();
 const ds=(await db.prepare('SELECT s.profile,COUNT(*) n FROM drive_access_sessions s JOIN drive_access_keys k ON k.profile=s.profile AND k.email=s.email AND k.created=s.key_created JOIN drive_profiles p ON p.id=s.profile AND p.active=1 AND lower(p.email)=s.email WHERE s.expires>? GROUP BY s.profile').bind(now()).all()).results;
 const checkpoints=(await db.prepare('SELECT id,created,run_count AS runCount FROM run_checkpoints ORDER BY created DESC LIMIT 12').all()).results;
 const native=await nativeStatus(env);
 const observation=await githubObservation(db);
 return {queue:{...counts,recent:recent.map(projection),deadLetter:recent.filter(x=>x.status==='failed').map(projection)},sources:native.sources,providerRegistry:await providerConnectionRegistry(db),mailDelivery:await mailDeliveryStatus(db),githubObservation:observation?{head:observation.sha.slice(0,8),observedAt:observation.observedAt,source:observation.source,runCount:observation.runs.length}:null,quota:await quotaStatus(db),checkpoints,security:{ownerSessions:owner?.n||0,driveSessions:ds.map(x=>({profile:x.profile,count:x.n}))},sessionInfo:await sessionInfoView(db,actor)};
}
const failureMessage=kind=>({transient:'Provider temporarily unavailable; retry within limits',permission:'Provider access denied; verify authorization',stale:'Stale observation rejected',setup:'Provider identity/configuration not verified',invalid:'Incomplete or invalid observation retained last verified state'})[kind]||'Sync failed; previous verified data retained';
async function boundedText(req,max=2048){
 if(Number(req.headers.get('content-length')||0)>max||!req.body)return null;
 const reader=req.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let bytes=0,out='';
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max){void reader.cancel().catch(()=>{});return null}out+=decoder.decode(value,{stream:true})}return out+decoder.decode()}catch{void reader.cancel().catch(()=>{});return null}finally{reader.releaseLock()}
}
async function smallBody(req,max=2048){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return null;
 const text=await boundedText(req,max);return text===null?null:parse(text);
}
async function technicalReliability(env,actor){
 const db=env.DB;
 if(!await technicalAllowed(db,actor,driveRosterBounds()))return denied(403);
 const counts={pending:0,processing:0,done:0,failed:0};
 for(const x of (await db.prepare("SELECT status,COUNT(*) n FROM sync_inbox WHERE id LIKE 'native:%' GROUP BY status").all()).results)if(Object.hasOwn(counts,x.status))counts[x.status]=x.n;
 const owner=await db.prepare('SELECT COUNT(*) n FROM owner_sessions WHERE expires>?').bind(now()).first();
 const ds=(await db.prepare('SELECT s.profile,COUNT(*) n FROM drive_access_sessions s JOIN drive_access_keys k ON k.profile=s.profile AND k.email=s.email AND k.created=s.key_created JOIN drive_profiles p ON p.id=s.profile AND p.active=1 AND lower(p.email)=s.email WHERE s.expires>? GROUP BY s.profile').bind(now()).all()).results;
 const sources=projectMonitorStatus(await nativeStatus(env)).sources;
 const info=await sessionInfoView(db,actor);
 const result={queue:{...counts,recent:[],deadLetter:[]},sources,mailDelivery:await mailDeliveryStatus(db),quota:await quotaStatus(db),security:{ownerSessions:owner?.n||0,driveSessions:ds.map(x=>({profile:x.profile,count:x.n}))},checkpoints:[],sessionInfo:info?{...info,sessions:info.sessions.filter(x=>x.current)}:null};
 if(!await technicalAllowed(db,actor,driveRosterBounds()))return denied(403);
 return json(result)
}
async function reliabilityApi(req,env,path,ctx,actor){
 const delegated=actor?.scope==='drive';
 if(delegated&&!await technicalAllowed(env.DB,actor,driveRosterBounds(),req.method!=='GET'))return denied(403);
 const db=env.DB;
 if(path==='/api/reliability'&&req.method==='GET'){if(delegated&&actor.role!=='full')return technicalReliability(env,actor);const result=await reliabilityStatus(env,actor);return !delegated||await technicalAllowed(db,actor,driveRosterBounds(),true)?json(result):denied(403)}
 if(path==='/api/reliability/checkpoint'&&req.method==='GET'){
  if(delegated&&actor.role!=='full')return denied(403);
  const id=new URL(req.url).searchParams.get('id');if(!/^[a-f0-9]{64}$/.test(id||''))return denied(400);
  const row=await db.prepare('SELECT id,payload,created,run_count AS runCount FROM run_checkpoints WHERE id=?').bind(id).first();
  if(!row)return denied(404);const snapshot=parse(row.payload);
  if(!snapshot||await hash(JSON.stringify(snapshot))!==row.id)return json({error:'Checkpoint integrity check failed'},409);
  if(delegated&&!await technicalAllowed(db,actor,driveRosterBounds(),true))return denied(403);
  return json({id:row.id,created:row.created,runCount:row.runCount,snapshot,restorePolicy:'GitHub remains authoritative. Review checkpoint before an explicit owner-approved recovery; export never restores or publishes.'});
 }
 if(path==='/api/reliability/retry'){
  const d=await smallBody(req,256);if(!d||d.confirmed!==true||Object.keys(d).length!==2||!PROVIDER_SOURCES.includes(d.source))return denied(400);
  if(delegated&&actor.role!=='full')return denied(403);
  if(!configured(env,d.source))return json({error:'Provider not configured'},409);
  const last=await db.prepare("SELECT id,status FROM sync_inbox WHERE id LIKE ? ORDER BY created DESC LIMIT 1").bind('native:'+d.source+':%').first();
  if(last?.status!=='failed')return json({error:'Only a failed native source is eligible for retry'},409);
  if(['near_limit','exhausted'].includes((await quotaStatus(db)).status))return json({error:'Quota guard deferred optional retry; review current free-tier usage'},429);
  const jobs=await queueNative(env,[d.source],'retry-'+(await hash(last.id)).slice(0,16),delegated?{id:actor.id,bounds:driveRosterBounds,actor}:null);
  if(delegated&&!await technicalAllowed(db,actor,driveRosterBounds(),true))return denied(403);
  if(jobs.some(x=>x.status==='deferred_backoff'))return json({error:'Provider cooldown is active; last verified data retained',nextAttempt:jobs[0].nextAttempt},429);
  if(jobs.some(x=>x.status==='queued')&&ctx?.waitUntil)ctx.waitUntil(processInbox(env));
  return json({ok:true,jobs},202);
 }
 if(path==='/api/security/revoke'){
  const d=await smallBody(req,512);if(!d||d.confirmed!==true||!['owner','drive'].includes(d.scope)||Object.keys(d).some(k=>!['scope','confirmed','profile'].includes(k)))return denied(400);
  if(d.scope==='owner'){
   if(d.profile!==undefined)return denied(400);
   if(delegated){const r=await db.prepare('DELETE FROM owner_sessions WHERE '+technicalGuard(actor,true)).bind(...technicalBindings(actor,driveRosterBounds())).run();if(!await technicalAllowed(db,actor,driveRosterBounds(),true))return denied(403);return json({ok:true,message:'All master-key sessions revoked.'})}
   await db.prepare('DELETE FROM owner_sessions').run();return lockedResponse({ok:true,message:'All owner sessions revoked. Sign in again.'});
  }
  const profile=d.profile;
  if(delegated){
   if(profile===undefined){
    const result=await db.prepare("WITH authorized AS MATERIALIZED (SELECT 1 WHERE "+technicalGuard(actor,true)+") DELETE FROM drive_access_sessions WHERE EXISTS(SELECT 1 FROM authorized)").bind(...technicalBindings(actor,driveRosterBounds())).run();
    return result.meta?.changes?lockedResponse({ok:true,message:'All Drive sessions revoked. Sign in again.'}):denied(403);
   }
   if(typeof profile!=='string'||!/^googledrive_[A-Za-z0-9_-]{1,128}$/.test(profile))return denied(403);
   const target=await db.prepare("SELECT k.profile,k.email,k.created FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1").bind(profile).first();
   if(!target)return denied(409);
   const removed=await db.prepare("DELETE FROM drive_access_sessions WHERE profile=? AND email=? AND key_created=? AND EXISTS(SELECT 1 FROM drive_access_keys k JOIN drive_profiles p ON p.id=k.profile AND p.active=1 AND lower(p.email)=k.email WHERE k.profile=? AND k.email=? AND k.created=? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=k.email)=1) AND "+technicalGuard(actor,true)).bind(profile,target.email,target.created,profile,target.email,target.created,...technicalBindings(actor,driveRosterBounds())).run();
   if(!removed.meta?.changes&&!await technicalAllowed(db,actor,driveRosterBounds(),true))return denied(403);
   return json({ok:true,message:'Selected Drive sessions revoked. Existing private Drive keys unchanged.'})
  }
  if(profile!==undefined&&(!/^googledrive_[A-Za-z0-9_-]{1,128}$/.test(profile)||!await db.prepare('SELECT profile FROM drive_access_keys WHERE profile=?').bind(profile).first()))return denied(400);
  await db.prepare('DELETE FROM drive_access_sessions'+(profile?' WHERE profile=?':'')).bind(...(profile?[profile]:[])).run();
  return json({ok:true,message:'Selected Drive sessions revoked. Existing private Drive keys unchanged.'});
 }
 if(path==='/api/security/rotate-owner'){
  if(delegated)return denied(403);
  const d=await smallBody(req);if(!d||d.confirmed!==true||Object.keys(d).length!==4||!valid(d.currentProof)||!valid(d.newProof)||d.currentProof===d.newProof||!/^([a-f0-9]{64})$/.test(d.newSalt||''))return denied(400);
  if(!await rate(req,db))return json({error:'Too many attempts. Try in 10 minutes.'},429);
  const old=await db.prepare('SELECT salt,verifier FROM owner_key WHERE id=1').first(),prior=await hash(d.currentProof),next=await hash(d.newProof);
  if(!old||!compare(prior,old.verifier)||d.newSalt===old.salt)return json({error:'Current key could not be verified'},403);
  // No plaintext key, no Drive key changes. Proof-gated owner rotation,
  // compare-and-swap and session revocation in one transaction.
  await db.batch([db.prepare('UPDATE owner_key SET salt=?,verifier=?,invite_hash=NULL,invite_expires=NULL WHERE id=1 AND salt=? AND verifier=?').bind(d.newSalt,next,old.salt,prior),db.prepare('DELETE FROM owner_sessions WHERE EXISTS(SELECT 1 FROM owner_key WHERE id=1 AND salt=? AND verifier=?)').bind(d.newSalt,next)]);
  const changed=await db.prepare('SELECT salt,verifier FROM owner_key WHERE id=1').first();
  if(changed?.salt!==d.newSalt||!compare(changed.verifier,next))return json({error:'Key changed concurrently. Refresh and sign in again.'},409);
  return lockedResponse({ok:true,message:'Master key changed; all previous master sessions revoked.'});
 }
 return denied(405);
}
const driveKeyRoute=path=>['/api/drive-key/rotations','/api/drive-key/rotate'].includes(path);
async function technicalKeyRoute(req,env,path,actor,canonical){
 if(req.method==='POST'&&!sameOrigin(req)&&canonical)return denied(403);
 if(path==='/api/drive-key/lifecycle')return canonical?driveLifecycleApi(req,env,actor):denied(403);
 const r=await driveKeyApi(req,env,path,actor);
 if(canonical&&path==='/api/drive-key/rotations'&&req.method==='GET'&&r.ok){
  const lifecycle=await driveLifecycleApi(req,env,actor);
  if(!await technicalAllowed(env.DB,actor,driveRosterBounds()))return denied(403);
  return json({...await r.json(),accounts:lifecycle.ok?(await lifecycle.json()).accounts:null})
 }
 return r
}

// Notification channel management is not a delegated technical role.
const discordNotificationsReady=env=>policyReady(env)&&!!env.DISCORD_IDENTITY&&typeof env.DISCORD_IDENTITY.notify==='function';
const discordNotificationRoutes=new Set(['/api/discord/notifications','/api/discord/notifications/register','/api/discord/notifications/code','/api/discord/notifications/config','/api/discord/notifications/test','/api/discord/notifications/delete']);
async function discordNotificationApi(req,env,path,ownerId){
 const u=new URL(req.url),db=env.DB;
 if(u.origin!==CONSOLE_BROWSER_ORIGIN||u.search)return denied(403);
 const state=await registrationView(env),ready=state.ready;
 if(path==='/api/discord/notifications'&&req.method==='GET'){
  const config=await ownerNoticeConfig(db,ownerId);return config?json({...state,config}):denied();
 }
 if(req.method!=='POST'||!sameOrigin(req)||path==='/api/discord/notifications')return denied(403);
 if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return denied(400);
 const body=await smallBody(req,512);if(!body||typeof body!=='object'||Array.isArray(body)||body.confirmed!==true)return denied(400);
 if(path.endsWith('/register')){
  if(Object.keys(body).length!==1)return denied(400);
  if(!state.registrationReady)return json({error:'Discord command registration is not configured'},503);
  if(['near_limit','exhausted'].includes((await quotaStatus(db)).status))return json({error:'Deferred to protect the Cloudflare quota'},503);
  const result=await registerCommand(env,ownerId);
  if(result.status===403)return denied(403);
  if(result.status===429)return json({error:'Discord provider cooldown is active'},429);
  const next=await registrationView(env),config=await ownerNoticeConfig(db,ownerId);
  return config?json({...next,config},result.status):denied();
 }
 if(path.endsWith('/code')){
  if(Object.keys(body).length!==1)return denied(400);
  if(!ready)return json({error:'Discord setup is not enabled'},503);
  const code=await issueSetupCode(db,ownerId,ready);return code?json(code):denied();
 }
 if(path.endsWith('/test')){
  if(!ready)return json({error:'Discord notifications are not enabled'},503);
  if(['near_limit','exhausted'].includes((await quotaStatus(db)).status))return json({error:'Deferred to protect the Cloudflare quota'},503);
  const queued=await queueNoticeTest(db,ownerId,body,ready);
  return queued?json({ok:true,status:'queued'},202):json({error:'Test unavailable, too soon, or setup changed. Check status.'},409);
 }
 const ok=path.endsWith('/delete')?await deleteNoticeData(db,ownerId,body):await updateNoticeConfig(db,ownerId,body,ready);
 if(!ok)return json({error:'Setup changed, authorization unavailable, or a delivery is in flight. Check status.'},409);
 const config=await ownerNoticeConfig(db,ownerId);return config?json({...await registrationView(env),config}):denied();
}
// The Discord credential remains exclusively in the private named Worker.
// A single exact owner-confirmed attempt consumes a durable rolling cooldown;
// only its timestamp is retained. Never cache an identity or provider response.
async function discordIdentityApi(req,env,actor){
 if(!canChange(actor)||new URL(req.url).origin!==CONSOLE_BROWSER_ORIGIN||!sameOrigin(req))return denied(403);
 if(!await technicalAllowed(env.DB,actor,driveRosterBounds(),true))return denied(actor.scope==='owner'?401:403);
 if(req.method!=='POST')return denied(405);
 if(new URL(req.url).search||req.headers.get('content-type')?.split(';')[0].trim()!=='application/json'||Number(req.headers.get('content-length')||0)>64)return denied(400);
 const raw=await req.text();if(raw.length>64)return denied(400);let body;
 try{body=JSON.parse(raw)}catch{return denied(400)}
 if(!body||Object.keys(body).length!==1||body.confirmed!==true)return denied(400);
 if(!env.DISCORD_IDENTITY||typeof env.DISCORD_IDENTITY.verify!=='function')return json({ok:false,health:'not_configured'},503);
 if(['near_limit','exhausted'].includes((await quotaStatus(env.DB)).status))return json({ok:false,health:'deferred_quota'},503);
 if(policyReady(env)&&await noticeCooldownActive(env.DB))return json({ok:false,health:'rate_limited'},429);
 const t=Date.now(),stamp=new Date(t).toISOString(),cutoff=new Date(t-60000).toISOString();
 const claim=await env.DB.prepare("INSERT INTO workspace(id,payload,updated) SELECT 'discord_identity_cooldown','{}',? WHERE "+technicalGuard(actor,true)+" ON CONFLICT(id) DO UPDATE SET updated=excluded.updated WHERE julianday(workspace.updated)<=julianday(?)").bind(stamp,...technicalBindings(actor,driveRosterBounds(t)),cutoff).run();
 if(!claim?.meta?.changes){
  if(!await technicalAllowed(env.DB,actor,driveRosterBounds(),true))return denied();
  return json({ok:false,health:'cooldown'},429,{'retry-after':'60'});
 }
 // Read-only RPC, no user-supplied arguments, no retry. Exact caller is
 // revalidated after the network wait before any identity leaves the server.
 let result;try{result=await env.DISCORD_IDENTITY.verify()}catch{}
 if(!await technicalAllowed(env.DB,actor,driveRosterBounds(),true))return denied();
 if(result?.ok===true&&result.health==='verified'&&result.bot===true&&typeof result.id==='string'&&/^[1-9]\d{16,19}$/.test(result.id)&&BigInt(result.id)<=18446744073709551615n&&typeof result.username==='string'&&result.username.length>=1&&result.username.length<=32&&result.username.trim()===result.username&&!/[\p{Cc}\p{Cf}]/u.test(result.username))
  return json({ok:true,health:'verified',bot:true,id:result.id,username:result.username});
 const health=result?.ok===false&&['not_configured','authorization_failed','rate_limited','invalid_identity_response','unavailable'].includes(result.health)?result.health:'unavailable';
 return json({ok:false,health},health==='not_configured'||health==='unavailable'?503:200);
}
const ownerReliabilityRoute=path=>['/api/reliability','/api/reliability/checkpoint','/api/reliability/retry','/api/security/revoke','/api/security/rotate-owner'].includes(path);
async function activeDashboard(req,response){
 if(new URL(req.url).pathname!=='/api/dashboard'||req.method!=='GET'||!response.ok)return response;
 const d=await response.json();const runs=new Set((d.workspace?.runs||[]).map(r=>r.run));
 const ev=Array.isArray(d.events)?d.events:[];
 const active=e=>{
  if(!runs.has(e.run))return false;
  const generation=d.workspace?.eventEpochs?.[e.run]||1;
  return generation>1?e.id.startsWith(e.run+':g'+generation+':'):!/^g[0-9]+:/.test(e.id.slice(e.run.length+1));
 };
 return json({...d,events:ev.filter(active),historicalEvents:ev.filter(e=>!active(e))},response.status);
}
async function nativeApi(req,env,ctx,monitorSessionId=null){
 const isMonitor=monitorSessionId!==null;
 if(isMonitor){const grant=await monitorSession(env.DB,monitorSessionId,driveRosterBounds());if(!grant)return driveMonitorDenied(env.DB);if(!['full','read_only'].includes(grant.mode)||req.method!=='GET'&&grant.mode!=='full')return json({error:'Technical access required'},403)}
 if(req.method==='GET'){
  if(!isMonitor)return json(await nativeStatus(env));
  const result=await nativeStatus(env);
  const grant=await monitorSession(env.DB,monitorSessionId,driveRosterBounds());if(!grant)return driveMonitorDenied(env.DB);if(!['full','read_only'].includes(grant.mode))return denied(403);
  // Status only, no free-form failure messages or other source metadata.
  return json(projectMonitorStatus(result))
 }
 if(req.method!=='POST')return denied(405);
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length')||0)>256)return denied(400);
 const raw=await req.text();if(raw.length>256)return denied(400);let body;
 try{body=JSON.parse(raw)}catch{return denied(400)}
 if(!body||!['all','github','drive','cloudflare'].includes(body.source)||Object.keys(body).length!==1)return denied(400);

 const requested=body.source==='all'?['github','drive','cloudflare']:[body.source];
 const guarded=['near_limit','exhausted'].includes((await quotaStatus(env.DB)).status);
 const allowed=guarded?requested.filter(x=>x==='github'):requested;
 const jobs=await queueNative(env,allowed,undefined,isMonitor?{id:monitorSessionId,bounds:driveRosterBounds,actor:await resolveConsoleActor(env.DB,'drive',monitorSessionId)}:null);
 if(isMonitor){const grant=await monitorSession(env.DB,monitorSessionId,driveRosterBounds());if(!grant)return driveMonitorDenied(env.DB);if(grant.mode!=='full')return json({error:'Full monitor access required'},403)}
 if(guarded)for(const source of requested)if(source!=='github')jobs.push({source,status:'deferred_quota'});
 if(jobs.some(x=>x.status==='queued'||x.status==='pending')&&ctx?.waitUntil)ctx.waitUntil(processInbox(env));
 return json({ok:true,jobs,intervalMinutes:30},202);
}
export default {
 async fetch(req,env,ctx){
  try{
   const url=new URL(req.url),path=url.pathname;
   if(path==='/discord-privacy.html')return discordPrivacy(req);
   if(path==='/hooks/github')return await receiveGithub(req,env,ctx);
   const origin=req.headers.get('origin'),pages=origin===PAGE_ORIGIN;
   if(pages){
    // The canonical Console is cookie-authenticated, not a cross-origin
    // static frontend. The renamed GitHub root needs only one bounded
    // legacy bearer retirement call; no cross-origin login or data reads.
    if(url.origin===CONSOLE_BROWSER_ORIGIN&&!(path==='/auth/lock'&&(req.method==='POST'||(req.method==='OPTIONS'&&req.headers.get('Access-Control-Request-Method')==='POST'))))return denied(403);
    if(req.method==='OPTIONS'){
     const method=req.headers.get('Access-Control-Request-Method')||'';
     const asked=(req.headers.get('Access-Control-Request-Headers')||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
     if(!pageRoute(path,method)||asked.some(x=>!['authorization','content-type'].includes(x)))return denied(403);
     return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':PAGE_ORIGIN,'Access-Control-Allow-Methods':method,'Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Max-Age':'600','Vary':'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'}});
    }
    if(!pageRoute(path,req.method))return denied(403);
    if(path.startsWith('/auth/'))return cors(await auth(req,env,path,true));
    const ownerId=await bearerSession(req,env.DB);
    if(!ownerId){
     const ds=await driveSession(req,env.DB,true);if(!ds)return cors(denied());
     if(req.method==='GET'&&path==='/api/dashboard'){const view=await driveDashboard(env.DB,ds.id);if(view)await noteSession(env.DB,req,'drive',ds.id);return cors(view?json(view):await driveRosterFresh(env.DB)?denied():rosterUnavailable())}
     return cors(json({error:'Full access required'},403));
    }
    if(path==='/api/cloudflare-stats'&&req.method==='GET')return cors(await ownerInfrastructure(env.DB));
    if(path==='/api/native-sync')return cors(await nativeApi(req,env,ctx));
    if(ownerReliabilityRoute(path))return cors(await reliabilityApi(req,env,path,ctx,{scope:'owner',id:ownerId}));
    if(path==='/api/planner-drafts')return cors(await plannerDraftApi(req,env,path));
    if(driveKeyRoute(path))return cors(await driveKeyApi(req,env,path,{scope:'owner',id:ownerId}));
    const h=new Headers(req.headers);
    for(const x of ['oai-authenticated-user-id','OAI-Sites-Authorization','Authorization','CF-Access-Jwt-Assertion','cookie'])h.delete(x);
    h.set('origin',new URL(req.url).origin);
    h.set('oai-authenticated-user-id','cloudflare-owner');
    const response=await activeDashboard(req,await studio.fetch(new Request(req,{headers:h}),env));if(path==='/api/dashboard'&&req.method==='GET'&&response.ok)await noteSession(env.DB,req,'owner',ownerId);return cors(response);
   }
   if(origin&&origin!==url.origin)return denied(req.method==='GET'?401:403);
   const browserRedirect=directBrowserRedirect(req,env,url);if(browserRedirect)return browserRedirect;
   if(path.startsWith('/auth/'))return await auth(req,env,path);
   if(path==='/key.js'&&req.method==='GET')return new Response(keyJs,{headers:{...headers,'content-type':'application/javascript;charset=utf-8'}});
   if(path.startsWith('/api/service/')||['/api/sync','/api/roster'].includes(path))return denied(403);
   const h=new Headers(req.headers);for(const x of ['oai-authenticated-user-id','OAI-Sites-Authorization','Authorization','CF-Access-Jwt-Assertion','cookie'])h.delete(x);
   // Public, generic PWA assets never include workspace data.
   if(req.method==='GET'&&['/icon.svg','/icon.png','/icon-512.png','/logo.png','/manifest.webmanifest','/sw.js'].includes(path))return studio.fetch(new Request(req,{headers:h}),env);
   const id=await session(req,env.DB);
   const ds=await driveSession(req,env.DB,false);
   if(id&&ds)return req.method==='GET'&&['/','/unlock','/stats'].includes(path)?new Response(keyPage,{headers:{...headers,'content-type':'text/html;charset=utf-8'}}):denied(403);
   if(ds){
    const actor=await resolveConsoleActor(env.DB,'drive',ds.id);
    if(!actor)return await driveRosterFresh(env.DB)?denied():rosterUnavailable();
    const canonical=url.origin===CONSOLE_BROWSER_ORIGIN,write=req.method!=='GET';
    if(write&&(!sameOrigin(req)||!canChange(actor)))return denied(403);
    if(canonical&&path==='/api/security/step-up/challenge'&&req.method==='POST'){
     if(url.search)return denied(400);
     const result=await createStepup(env.DB,actor,await smallBody(req,512));const {status,...payload}=result;return status===200?json(payload):denied(status);
    }
    let scoped=actor,authorization=null;
    if(canonical&&requiresStepup(actor,path,req.method)){
     if(url.search||!req.headers.get('content-type')?.startsWith('application/json'))return denied(400);
     const raw=await boundedText(req.clone(),2048);if(raw===null)return denied(413);
     authorization=await consumeStepup(env.DB,actor,path,raw,req.headers.get('X-Console-Step-Up'),req.headers.get('X-Console-Step-Up-Proof'));
     if(!authorization)return json({error:'Fresh key confirmation required',code:'step_up_required'},403);
     scoped=authorization.actor;
    }
    h.delete('X-Console-Step-Up');h.delete('X-Console-Step-Up-Proof');
    if(canonical&&path==='/api/security/recover-owner'&&req.method==='POST'){
     const ok=await recoverOwnerKey(env.DB,authorization,await smallBody(req,512));return ok?json({ok:true,message:'Master key replaced; previous master sessions revoked.'}):denied(409);
    }
    if(canonical&&canViewTechnical(actor)){
     if(path==='/api/ai-gateway')return aiGatewayApi(req,env.DB,scoped,write?await smallBody(req,512):undefined);
     if(path==='/api/monitor-permissions')return monitorPermissionsApi(req,env.DB,scoped);
     if(path==='/api/drive-key/lifecycle'||driveKeyRoute(path))return technicalKeyRoute(req,env,path,scoped,true);
     if(ownerReliabilityRoute(path))return reliabilityApi(req,env,path,ctx,scoped);
     if(req.method==='GET'&&path==='/api/cloudflare-stats')return driveMonitorRead(env.DB,ds.id);
     if(path==='/api/native-sync')return nativeApi(req,env,ctx,ds.id);
     if(discordNotificationRoutes.has(path))return discordNotificationApi(req,env,path,scoped);
     if(path==='/api/discord/verify'&&canChange(actor))return discordIdentityApi(req,env,scoped);
     if(path==='/api/planner-drafts'&&(canChange(actor)||req.method==='GET'))return plannerDraftApi(req,env,path,scoped);
    }
    if(req.method==='GET'&&path==='/api/dashboard'){
     if(!canonical||!canChange(actor)){const view=await driveDashboard(env.DB,ds.id);if(view)await noteSession(env.DB,req,'drive',ds.id);if(!view||!await sameConsoleActor(env.DB,actor))return await driveRosterFresh(env.DB)?denied():rosterUnavailable();return json(view)}
     h.set('oai-authenticated-user-id','cloudflare-drive:'+actor.profile);const response=await activeDashboard(req,await studio.fetch(new Request(req,{headers:h}),env,actor));
     if(!response.ok)return response;
     const view=await response.json();await noteSession(env.DB,req,'drive',ds.id);if(!await sameConsoleActor(env.DB,actor))return denied(403);return json({...view,access:'drive',role:'full',monitorAccess:'full',actorProfile:actor.profile});
    }
    if(req.method==='GET'&&(path==='/'||path==='/stats'||path==='/app.js')){h.set('oai-authenticated-user-id','cloudflare-drive:'+actor.profile);const response=await studio.fetch(new Request(req,{headers:h}),env);if(path!=='/app.js'&&response.ok)await noteSession(env.DB,req,'drive',ds.id);return response}
    if(canonical&&canChange(actor)&&['/api/request','/api/push/config','/api/push/subscribe','/api/push/unsubscribe','/api/push/test'].includes(path)){
     h.set('oai-authenticated-user-id','cloudflare-drive:'+actor.profile);return studio.fetch(new Request(req,{headers:h}),env,scoped);
    }
    return denied(403);
   }
   if(!id){
    if(req.method==='GET'&&(path==='/'||path==='/unlock'||path==='/stats'))return new Response(keyPage,{headers:{...headers,'content-type':'text/html;charset=utf-8'}});
    return denied();
   }
   const ownerActor={scope:'owner',id,role:'full',profile:null};
   if(path==='/api/ai-gateway')return aiGatewayApi(req,env.DB,ownerActor,req.method==='POST'&&url.origin===CONSOLE_BROWSER_ORIGIN&&sameOrigin(req)?await smallBody(req,512):undefined);
   if(path==='/api/discord/verify')return discordIdentityApi(req,env,ownerActor);
   if(discordNotificationRoutes.has(path))return discordNotificationApi(req,env,path,ownerActor);
   if(url.origin===CONSOLE_BROWSER_ORIGIN&&path==='/api/monitor-permissions')return monitorPermissionsApi(req,env.DB,ownerActor);
   if(path==='/api/cloudflare-stats'&&req.method==='GET')return ownerInfrastructure(env.DB,url.origin===CONSOLE_BROWSER_ORIGIN?id:null);
   if(path==='/api/native-sync'){if(req.method==='POST'&&!sameOrigin(req))return denied(403);return nativeApi(req,env,ctx)}
   if(path==='/api/planner-drafts'){if(req.method==='POST'&&!sameOrigin(req))return denied(403);return plannerDraftApi(req,env,path,ownerActor)}
   if(path==='/api/drive-key/lifecycle'||driveKeyRoute(path)){if(req.method==='POST'&&!sameOrigin(req))return denied(403);return technicalKeyRoute(req,env,path,ownerActor,url.origin===CONSOLE_BROWSER_ORIGIN)}
   if(ownerReliabilityRoute(path)){if(req.method==='POST'&&!sameOrigin(req))return denied(403);return reliabilityApi(req,env,path,ctx,ownerActor)}
   if(path==='/unlock'&&req.method==='GET')return new Response(null,{status:302,headers:{location:'/',...headers}});
   h.set('oai-authenticated-user-id','cloudflare-owner');
   const response=await activeDashboard(req,await studio.fetch(new Request(req,{headers:h}),env,ownerActor));if(req.method==='GET'&&['/','/stats','/api/dashboard'].includes(path)&&response.ok)await noteSession(env.DB,req,'owner',id);if(req.method==='GET'&&path==='/api/dashboard'&&response.ok){const view=await response.json();if(!await sameConsoleActor(env.DB,ownerActor))return denied();return json({...view,role:'full',monitorAccess:'full',actorProfile:null})}return response;
  }catch{return json({error:'Studio temporarily unavailable'},503)}
 },
 async scheduled(controller,env,ctx){ctx.waitUntil((async()=>{const t=new Date(controller.scheduledTime||Date.now());if(t.getUTCHours()===0&&t.getUTCMinutes()===0){try{await pruneExpiredSessions(env.DB)}catch{}try{await pruneSessionInfo(env.DB)}catch{}try{await pruneStepup(env.DB);await pruneExpiredRateBuckets(env.DB,t.getTime())}catch{}try{await pruneNoticeData(env.DB)}catch{}}if(t.getUTCMinutes()%30===0){const quota=await quotaStatus(env.DB);await queueNative(env,['near_limit','exhausted'].includes(quota.status)?['github']:['github','drive','cloudflare'],Math.floor(t.getTime()/120000));}try{await cancelInvalidDelegatedRequests(env.DB)}catch{}await processInbox(env)})())}
};
export {processInbox,githubRuns,githubSnapshot,driveUi};
