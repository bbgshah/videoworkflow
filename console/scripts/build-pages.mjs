import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import studio from '../worker/studio.js';
import gate,{driveUi} from '../worker/index.js';
const out=new URL('../pages/',import.meta.url);mkdirSync(out,{recursive:true});
const rawOrigin=process.env.PIDAILEY_BACKEND_ORIGIN||'https://studio.example.invalid';
const backend=new URL(rawOrigin);
if(backend.protocol!=='https:'||backend.username||backend.password||backend.pathname!=='/'||backend.search||backend.hash)throw Error('PIDAILEY_BACKEND_ORIGIN must be an HTTPS origin without credentials or path');
const origin=backend.origin;
const get=async (p,handler=studio)=>handler.fetch(new Request(origin+p,{headers:{'oai-authenticated-user-id':'build-only'}}),{});
const page=await(await get('/')).text(), locked=await(await get('/',gate)).text();
const css=page.match(/<style>([\s\S]*?)<\/style>/)[1];
let markup=page.match(/<body>([\s\S]*?)<script src="\/app.js\?v=[A-Za-z0-9._-]+"><\/script><\/body>/)[1];
// Owner explicitly chose the direct public project link despite shared Pages
// browser-origin storage. No credentials, referrer or opener are transferred.
const publicAnchor=markup.match(/<a[^>]*id="open-gng-house"[^>]*>/)?.[0];
if(!publicAnchor?.includes('href="https://bbgshah.github.io/birthday/"')||!publicAnchor.includes('rel="noopener noreferrer"')||!publicAnchor.includes('referrerpolicy="no-referrer"'))throw Error('Direct public module link missing or unsafe');
const app=(await(await get('/app.js')).text()).replace(/\bfetch\(/g,'window.studioFetch(');
const assetVersion=createHash('sha256').update(app).update(css).update(markup).update(locked).update(driveUi).update(origin).update(readFileSync(new URL(import.meta.url))).digest('hex').slice(0,16);
// Start the static entry point in a quiet loading state *before* deferred JS
// runs. The Worker-hosted lock remains server-authenticated and unchanged.
const restoreStyle=' .legacy-gng-link{display:block;padding:13px 16px;border:1px solid #56565a;border-radius:11px;color:#f5f5f7;font-weight:650;text-decoration:none} .legacy-gng-link:focus-visible{outline:2px solid #d1d1d6;outline-offset:3px}.restore-panel{display:grid;gap:12px;text-align:center}.restore-panel h1{margin:0;font-size:20px}.restore-panel p{margin:0;color:#b2b2b7}.restore-panel button{min-height:48px}.restore-panel .secondary{margin:0}.restore-mark{width:34px;height:4px;border-radius:4px;background:#a5a5aa;display:block;margin:0 auto 2px}.restore-panel [hidden]{display:none!important}';
const restoreMarkup='<section id="restore-panel" class="restore-panel" aria-labelledby="restore-heading"><span class="restore-mark" aria-hidden="true"></span><h1 id="restore-heading">Opening Console…</h1><p id="restore-message" role="status" aria-live="polite">Checking this device for a saved sign-in.</p><button id="restore-retry" type="button" hidden>Retry sign-in</button><button id="restore-manual" type="button" class="secondary" hidden>Sign in instead</button><a id="legacy-gng-link" class="legacy-gng-link" href="https://bbgshah.github.io/birthday/" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" hidden>Open the gng house</a><noscript><p>JavaScript is required to open Console.</p></noscript></section>';
const staticLock=locked.replace('<h1>Ask Subhajit for an Encryption Key.</h1>','<h1 id="lock-title" hidden>Ask Subhajit for an Encryption Key.</h1>').replace('<form id="gate">','<form id="gate" hidden>').replace('id="drive-mode">','id="drive-mode" hidden>').replace('<p id="message" role="status"></p>',restoreMarkup+'<p id="message" role="status"></p>').replace('</style>',restoreStyle+'</style>');
const html=staticLock.replace('<style>','<style id="key-style">').replace('<head>','<head><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; media-src blob:; connect-src '+origin+'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">').replace('<script src="/key.js"></script>', '<template id="studio-template">'+markup+'</template><script src="/key.js?v='+assetVersion+'" defer></script>');
const keyCode=`'use strict';
const BACKEND=${JSON.stringify(origin)}, STORAGE='pidailey-pages-session-v1';
const form=document.getElementById('gate'),input=document.getElementById('key'),msg=document.getElementById('message'),go=document.getElementById('go'),lockTitle=document.getElementById('lock-title'),restorePanel=document.getElementById('restore-panel'),restoreHeading=document.getElementById('restore-heading'),restoreMessage=document.getElementById('restore-message'),restoreRetry=document.getElementById('restore-retry'),restoreManual=document.getElementById('restore-manual');
function revealLockForm(){lockTitle.hidden=false;form.hidden=false;driveButton.hidden=false;restorePanel.hidden=true}
function showRestorePanel(heading,detail,retry=false){lockTitle.hidden=true;form.hidden=true;driveButton.hidden=true;restorePanel.hidden=false;restoreHeading.textContent=heading;restoreMessage.textContent=detail;restoreRetry.hidden=!retry;restoreRetry.disabled=!retry;restoreManual.hidden=false}

const valid=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
const stored=()=>{for(const storage of ['localStorage','sessionStorage'])try{const value=window[storage].getItem(STORAGE);if(valid(value))return value}catch{}return null};
const publicBridgeMode=new URLSearchParams(location.search).get('module')==='gng-house';
let session=publicBridgeMode?null:stored(),ready=false;
function remember(value){session=value;try{localStorage.setItem(STORAGE,value);sessionStorage.removeItem(STORAGE)}catch{try{sessionStorage.setItem(STORAGE,value)}catch{}}}
function clear(){const old=session;session=null;for(const storage of ['localStorage','sessionStorage'])try{const s=window[storage];if(s.getItem(STORAGE)===old)s.removeItem(STORAGE)}catch{}}
function lock(){clear();location.replace(location.pathname+location.search)}
window.addEventListener('storage',e=>{if(!publicBridgeMode&&e.key===STORAGE&&e.newValue!==session){session=null;location.replace(location.pathname+location.search)}});
const allowed=/^\\/(?:auth\\/(?:challenge|unlock|drive-challenge|drive-unlock|lock|remember)|api\\/(?:cloudflare-stats|native-sync|reliability(?:\\/retry|\\/checkpoint(?:\\?[^#]*)?)?|security\\/revoke|drive-key\\/(?:rotate|rotations)|planner-drafts(?:\\?[^#]*)?|dashboard(?:\\?[^#]*)?|request|push\\/(?:config|subscribe|test|unsubscribe)))$/;
async function call(path,options={},auth=true){if(!allowed.test(path))throw Error('Invalid API endpoint');const h=new Headers(options.headers||{});const credential=auth&&valid(session)?session:null;if(credential)h.set('Authorization','Bearer '+credential);const r=await fetch(BACKEND+path,{...options,headers:h,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});if(auth&&r.status===401&&session===credential)lock();return r}
window.studioFetch=async(path,options)=>{if(path==='/auth/lock'){try{return await call(path,options,true)}finally{clear();location.replace('/')}}return await call(path,options,true)};
const enc=new TextEncoder();
async function derive(key,salt){const raw=await crypto.subtle.importKey('raw',enc.encode(key),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('Pidailey Studio key v1:'+salt),iterations:600000},raw,256);return btoa(String.fromCharCode(...new Uint8Array(bits))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'')}
${driveUi}
async function showStudio(){if(ready)return;ready=true;const template=document.getElementById('studio-template'),content=template.content.cloneNode(true);document.getElementById('key-style')?.remove();const css=document.createElement('link');css.rel='stylesheet';css.href='/studio.css?v=${assetVersion}';document.head.append(css);document.body.replaceChildren(content);const script=document.createElement('script');script.src='/app.js?v=${assetVersion}';document.body.append(script)}
if(window.top!==window.self){revealLockForm();form.remove();driveButton.hidden=true;msg.textContent='Open Studio directly in your browser.';}else if(publicBridgeMode){
 showRestorePanel('Open the gng house','This public site shares the Pages browser origin. Opening it does not sign you out.');
 restoreManual.hidden=true;document.getElementById('legacy-gng-link').hidden=false;

}else{
form.addEventListener('submit',async e=>{e.preventDefault();cancelRestore();if(!beginAuth())return;try{if(driveMode){const d=await driveStage((path,data)=>call(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)},false));if(!d){endAuth();fileInput.focus();return}if(!valid(d.token))throw Error('Invalid Drive session');remember(d.token);input.value='';await showStudio();return}const c=await call('/auth/challenge',{},false);if(!c.ok)throw Error('Studio temporarily unavailable');const challenge=await c.json();if(!challenge.configured)throw Error('Key not set yet');const proof=await derive(input.value,challenge.salt);const r=await call('/auth/unlock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({proof})},false);const d=await r.json();if(!r.ok||!valid(d.token))throw Error(d.error||'Invalid key');remember(d.token);input.value='';await showStudio()}catch(e){msg.textContent=e.message;endAuth()}});
const RESTORE_BACKOFF=120000,RESTORE_TIMEOUT=15000,RESTORE_MAX_ATTEMPTS=3;
let restoreEnabled=valid(session),restorePending=false,restoreTimer=null,restoreDue=0,restoreAttempts=0,restoreController=null;
const restoreVisible=()=>document.visibilityState!=='hidden'&&navigator.onLine!==false;
function clearRestoreTimer(){if(restoreTimer!==null){clearTimeout(restoreTimer);restoreTimer=null}}
function cancelRestore(){if(!restoreEnabled)return;restoreEnabled=false;clearRestoreTimer();restoreController?.abort();go.disabled=false}
function chooseManualSignIn(){cancelRestore();revealLockForm();msg.textContent='';input.focus()}
function scheduleRestore(){clearRestoreTimer();if(!restoreEnabled||ready||restorePending||restoreAttempts>=RESTORE_MAX_ATTEMPTS||!valid(session)||!restoreVisible())return;restoreTimer=setTimeout(()=>{restoreTimer=null;restoreSaved()},Math.max(0,restoreDue-Date.now()))}
async function restoreSaved(){
 if(!restoreEnabled||ready||restorePending||!valid(session))return;
 if(!restoreVisible()){showRestorePanel('Saved sign-in retained','Waiting for a visible, connected page. You can sign in instead.');return}
 if(restoreAttempts>=RESTORE_MAX_ATTEMPTS){showRestorePanel('Saved sign-in retained','Could not confirm access yet. Retry when connected or sign in instead.',true);return}
 if(Date.now()<restoreDue){showRestorePanel('Saved sign-in retained','The next automatic check is pending. Retry now or sign in instead.',true);scheduleRestore();return}
 const credential=session;restorePending=true;restoreAttempts++;clearRestoreTimer();
 showRestorePanel('Opening Console…','Checking your saved sign-in. No key entry needed if access is still valid.');
 let timeout=null;restoreController=typeof AbortController==='function'?new AbortController():null;
 try{
  // A bounded, token-specific probe. Never use the global 401 handler:
  // ignore late results after explicit sign-in, a storage change or timeout.
  const {r,code}=await Promise.race([
   (async()=>{const r=await call('/auth/remember',{method:'POST',headers:{Authorization:'Bearer '+credential},...(restoreController?{signal:restoreController.signal}:{})},false);let code=null;if(r.status===503)try{code=(await r.json())?.code}catch{}return {r,code}})(),
   new Promise((_,reject)=>{timeout=setTimeout(()=>{restoreController?.abort();reject(Error('Saved sign-in check timed out.'))},RESTORE_TIMEOUT)})
  ]);
  if(!restoreEnabled||ready||session!==credential)return;
  if(r.status===401){cancelRestore();lock();return}
  if(!r.ok)throw Error(code==='drive_roster_stale'?'Drive access is temporarily paused. Saved sign-in kept; retry after the next connection check.':'Could not confirm saved access. Your sign-in is kept on this device.');
  cancelRestore();remember(credential);await showStudio();
 }catch(e){if(restoreEnabled&&!ready&&session===credential){restoreDue=Date.now()+RESTORE_BACKOFF;const detail=e.message?.startsWith('Drive access is temporarily paused')?e.message:'Could not confirm saved access. Your sign-in is kept on this device.';showRestorePanel('Saved sign-in retained',detail+(restoreAttempts<RESTORE_MAX_ATTEMPTS?' We will retry when connected.':' Automatic attempts paused.'),true)}}
 finally{if(timeout!==null)clearTimeout(timeout);restoreController=null;restorePending=false;scheduleRestore()}
}
function resumeRestore(){if(!restoreVisible()){clearRestoreTimer();if(restoreEnabled&&!ready&&!restorePending)showRestorePanel('Saved sign-in retained','Waiting for a visible, connected page. You can sign in instead.');return}if(restoreEnabled&&!ready&&valid(session))restoreSaved()}
form.addEventListener('input',cancelRestore,true);
driveButton.addEventListener('click',cancelRestore,true);
restoreManual.addEventListener('click',chooseManualSignIn);
restoreRetry.addEventListener('click',()=>{if(!restoreEnabled||ready||restorePending||!restoreVisible())return;clearRestoreTimer();restoreAttempts=0;restoreDue=0;restoreSaved()});
window.addEventListener('online',resumeRestore);
window.addEventListener('offline',resumeRestore);
document.addEventListener('visibilitychange',resumeRestore);
if(restoreEnabled)restoreSaved();else revealLockForm();
}
`;

for(const [name,data] of [['index.html',html],['key.js',keyCode],['studio.css',css],['app.js',app],['.nojekyll','']])writeFileSync(new URL(name,out),data);
for(const [name,path] of [['manifest.webmanifest','/manifest.webmanifest'],['sw.js','/sw.js']])writeFileSync(new URL(name,out),await(await get(path)).text());
for(const name of ['icon.png','icon-512.png','logo.png'])writeFileSync(new URL(name,out),Buffer.from(await(await get('/'+name)).arrayBuffer()));
new Function(keyCode);new Function(app);
console.log('Generated static assets, no database data or secrets.');
