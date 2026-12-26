import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const app=readFileSync(new URL('../pages/app.js',import.meta.url),'utf8'), html=readFileSync(new URL('../pages/index.html',import.meta.url),'utf8'), css=readFileSync(new URL('../pages/studio.css',import.meta.url),'utf8');
assert(html.includes('Ask Subhajit for an Encryption Key.'));
assert(html.includes('src="/logo.png"'));assert(html.includes('background:#000'));
assert(html.includes('data-tab="assignments"'));assert(html.includes('data-tab="live"'));
assert(html.includes('data-tab="dashboard" class="active" aria-current="page"'));
assert(css.includes('.assignment-review'));assert(app.includes('POLL_MS=60000,LIVE_POLL_MS=30000'));
const partial=app.slice(app.indexOf('function ongoingRuns()'),app.indexOf('function recovery()'));
let context=vm.createContext({data:{workspace:{runs:[
  {run:'done',topic:'Completed',revision:1,view:{done:12,total:12,steps:[]}},
  {run:'a',topic:'Sharks',revision:44,view:{done:9,total:12,steps:[{id:'06-art',label:'Art',state:'done',agent:'Muse'},{id:'10-package',label:'Packaging',state:'pending',agent:'ChatGPT'},{id:'12-upload',label:'Upload',state:'pending',agent:'ChatGPT'}]}},
  {run:'b',topic:'Future',revision:5,view:{done:2,total:12,steps:[{id:'06-art',label:'Art',state:'pending',agent:'Claude'},{id:'08-motion',label:'Motion',state:'claimed',agent:'Muse/Subhajit'}]}}
]}},assignmentRunId:'',assignmentStepId:'',assignmentAgent:'',activeRun(){return this?.data?.workspace?.runs?.[1]},esc:x=>String(x),card:(title,body)=>body,requests:()=>''});
vm.runInContext(partial,context);
let m=vm.runInContext('assignmentModel()',context);
assert.equal(m.runs.length,2);assert.equal(m.run.run,'a');assert.equal(m.steps.length,1);assert.equal(m.step.id,'12-upload');assert.deepEqual(Array.from(m.agents),['Claude']);
const form=vm.runInContext('assignments()',context);
for(const id of ['assignRun','assignTask','assignAgent','reassignButton'])assert(form.includes('id="'+id+'"'));
context.assignmentRunId='b';context.assignmentStepId='';context.assignmentAgent='';
m=vm.runInContext('assignmentModel()',context);assert.equal(m.run.run,'b');assert.equal(m.step.id,'06-art');assert.deepEqual(Array.from(m.agents),['Muse']);assert(!m.steps.some(x=>x.state==='claimed'));
console.log('PASS: actual-logo gate, OLED lock design, live controls, multiple ongoing runs, eligible task and replacement agent filters.');

const statsCode=app.slice(app.indexOf('let infra=null'),app.indexOf('function users(){'));
const statsContext=vm.createContext({accessMode:'owner',canPoll:()=>true,NATIVE_POLL_MS:60000,INFRA_POLL_MS:300000,esc:x=>String(x),fmt:x=>x,card:(name,body)=>'<h2>'+name+'</h2>'+body,stat:(v,t)=>String(v)+' '+t,pill:(x,t)=>t,fetch(){throw Error('Unexpected test request')}});
vm.runInContext(statsCode,statsContext);
const fixture={status:'ok',checkedAt:new Date().toISOString(),window:{todayUTC:'2026-12-25'},workers:{count:1,today:{requests:42},last24h:{requests:42,errors:0,subrequests:2,cpuP50Ms:2.4,cpuP99Ms:8.9},hourly:[{time:'2026-12-25T21:00Z',requests:42}],outcomes:[{status:'success',requests:42,errors:0}],items:[{name:'synthetic-worker',publicEndpoint:true}]},d1:{count:1,storageBytes:131072,days:[{date:'2026-12-25',database:'example',rowsRead:88,rowsWritten:11}],items:[]},limits:{requestsDaily:100000,d1ReadsDaily:5000000,d1WritesDaily:100000,d1StorageBytes:5000000000},deployments:[],cron:[],build:{has_reached_build_minutes_limit:false}};
statsContext.fixture=fixture;vm.runInContext('infra=fixture',statsContext);
const statsHtml=vm.runInContext('cloudflare()',statsContext);
for(const part of ['Workers · last 24 hours','42 Requests','Request activity','Free-tier quota reference','D1 query activity','0.04%','Cloudflare dashboard'])assert(statsHtml.includes(part),part);
assert(html.includes('data-tab="cloudflare"'));assert(app.includes("location.pathname==='/stats'"));
console.log('PASS: actual-metric view, hourly chart, free tier references and authenticated stats route.');

// Exercise the generated entry script across fresh tab lifecycles; no real key or browser data.
const keyCode=readFileSync(new URL('../pages/key.js',import.meta.url),'utf8');
const STORAGE='pidailey-pages-session-v1',token='x'.repeat(43);
const memory=(initial={})=>{const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
function launch(local,tabStorage,response=200){
 let shown=false,requests=[],reloads=[],events={};const el={addEventListener(){},setAttribute(){},focus(){},remove(){},content:{cloneNode(){return {}}}};
 const window={localStorage:local,sessionStorage:tabStorage,addEventListener:(n,fn)=>events[n]=fn};window.self=window;window.top=window;
 const ctx=vm.createContext({window,localStorage:local,sessionStorage:tabStorage,Headers,TextEncoder,URLSearchParams,location:{pathname:'/',search:'?view=cloudflare',replace:x=>reloads.push(x)},navigator:{onLine:true},setTimeout:()=>1,clearTimeout(){},document:{visibilityState:'visible',addEventListener(){},getElementById:()=>({...el}),createElement:()=>({}),head:{append(){}},body:{replaceChildren(){shown=true},append(){}}},fetch:async(url,opt)=>{requests.push([url,opt.headers.get('Authorization')]);if(response==='offline')throw Error('offline');return {ok:response===200,status:response}},console});
 vm.runInContext(keyCode,ctx);return {window,requests,reloads,events,shown:()=>shown};
}
const wait=()=>new Promise(r=>setTimeout(r,0));
const saved=memory(),oldTab=memory({[STORAGE]:token});
const first=launch(saved,oldTab);await wait();assert(first.shown());assert.equal(saved.getItem(STORAGE),token);assert.equal(oldTab.getItem(STORAGE),null);
const reopened=launch(saved,memory());await wait();assert(reopened.shown());assert.equal(reopened.requests[0][0].split('/').at(-1),'remember');
assert.equal(reopened.requests[0][1],'Bearer '+token);
const offline=launch(saved,memory(),'offline');await wait();assert(!offline.shown());assert.equal(saved.getItem(STORAGE),token);
await reopened.window.studioFetch('/auth/lock',{method:'POST'});assert.equal(saved.getItem(STORAGE),null);assert(reopened.reloads.length);
const fresh=launch(saved,memory());await wait();assert(!fresh.shown());assert.equal(fresh.requests.length,0);
const revoked=launch(memory({[STORAGE]:token}),memory(),401);await wait();assert(!revoked.shown());assert.equal(revoked.window.localStorage.getItem(STORAGE),null);assert(revoked.reloads.length);
console.log('PASS: browser reopen remembers token, legacy tab migration, offline preservation, lock clears and expired session rejected.');
const messages=[],renders=[];statsContext.toast=x=>messages.push(x);statsContext.tab='cloudflare';statsContext.render=()=>renders.push(vm.runInContext('cloudflare()',statsContext));statsContext.window={studioFetch:async()=>({ok:true,json:async()=>fixture})};
await vm.runInContext('refreshInfra(true)',statsContext);
assert(renders[0].includes('Checking…'));assert(messages[0].includes('no newer provider snapshot'),JSON.stringify(messages));assert(renders.at(-1).includes('Latest saved metrics loaded'));
statsContext.window.studioFetch=async()=>({ok:true,json:async()=>({...fixture,checkedAt:new Date(Date.now()+60000).toISOString()})});
await vm.runInContext('refreshInfra(true)',statsContext);assert(messages.at(-1).includes('New provider snapshot loaded'));
console.log('PASS: refresh shows loading, unchanged snapshot and newer snapshot feedback.');

// Polling gates: no API reads while hidden/offline; live view uses faster polling.
const timingCode=app.slice(app.indexOf('const POLL_MS='),app.indexOf('let data=null'));
const timing=vm.createContext({navigator:{onLine:true},document:{visibilityState:'visible'},tab:'dashboard',data:{requests:[]},pollError:false});
vm.runInContext(timingCode,timing);
assert.equal(vm.runInContext('pollDelay()',timing),60000);
timing.tab='live';assert.equal(vm.runInContext('pollDelay()',timing),30000);
timing.tab='dashboard';timing.data={requests:[{status:'pending'}]};assert.equal(vm.runInContext('pollDelay()',timing),30000);
timing.pollError=true;assert.equal(vm.runInContext('pollDelay()',timing),120000);
timing.document.visibilityState='hidden';assert.equal(vm.runInContext('canPoll()',timing),false);
timing.document.visibilityState='visible';timing.navigator.onLine=false;assert.equal(vm.runInContext('canPoll()',timing),false);
timing.navigator.onLine=true;vm.runInContext('studioLocked=true',timing);assert.equal(vm.runInContext('canPoll()',timing),false);
let reads=0;statsContext.canPoll=()=>false;statsContext.window.studioFetch=async()=>{reads++;return {ok:true,json:async()=>fixture}};
await vm.runInContext('readNative(true)',statsContext);await vm.runInContext('refreshInfra(true,true)',statsContext);assert.equal(reads,0);
statsContext.canPoll=()=>true;await vm.runInContext('readNative(true)',statsContext);assert.equal(reads,1);
await vm.runInContext('readNative()',statsContext);assert.equal(reads,1);
assert(app.includes("window.addEventListener('online',resumeVisible)"));assert(app.includes("if(!canPoll())return;if(!loading"));
console.log('PASS: adaptive visible polling, error backoff, offline/hidden gating, status read throttle and immediate resume.');
let releaseNative;
statsContext.window.studioFetch=()=>new Promise(resolve=>releaseNative=resolve);
const lateNative=vm.runInContext('readNative(true)',statsContext);
statsContext.accessMode='drive';vm.runInContext('clearProviderTelemetry()',statsContext);
releaseNative({ok:true,json:async()=>({sources:[{source:'private-owner-only'}]})});
await lateNative;assert.equal(vm.runInContext('nativeSources',statsContext),null);
await vm.runInContext('readNative(true)',statsContext);statsContext.accessMode='owner';


// Release 41: parallel optional branch, true terminal skip state, and fixed owner gates.
const {statusFor}=await import('../worker/studio.js');
const ids=['01-research','02-hooks','03-script','04-critic','05-reference','06-art','07-voice','08-motion','09-render-qa','10-package','11-quality-check','12-upload'];
const modern={run:'example',version:4,revision:3,format:'short',approvals:{topic:'approved',storyline:'pending',render:'pending',final:'pending'},steps:Object.fromEntries(ids.map(id=>[id,{state:'pending'}]))};
modern.steps['01-research'].state='done';modern.steps['05-reference'].state='skipped';
let view=statusFor(modern);
assert.equal(view.completed,1);assert.equal(view.skipped,1);assert.equal(view.done,2);
assert.equal(view.steps.find(s=>s.id==='05-reference').state,'skipped');
assert.deepEqual(view.steps.find(s=>s.id==='06-art').deps,['04-critic','05-reference']);
assert.equal(view.next.id,'02-hooks');assert(view.next.ready);
modern.steps['02-hooks'].state='done';modern.steps['05-reference'].state='pending';
view=statusFor(modern);
assert(view.steps.find(s=>s.id==='03-script').ready);assert(view.steps.find(s=>s.id==='05-reference').ready);
assert(!view.steps.find(s=>s.id==='06-art').ready);
for(const id of ['03-script','04-critic','05-reference'])modern.steps[id].state='done';
assert.equal(statusFor(modern).waiting,'Storyline approval required');
for(const id of ids)modern.steps[id].state=id==='05-reference'?'skipped':'done';
assert.equal(statusFor(modern).percent,100);assert.equal(statusFor(modern).next,undefined);
const legacy={...modern,version:3,steps:{...modern.steps,'05-reference':{state:'pending'}}};
assert.deepEqual(statusFor(legacy).steps.find(s=>s.id==='05-reference').deps,['04-critic']);
assert.equal(statusFor(legacy).steps.find(s=>s.id==='05-reference').gate,'storyline');
console.log('PASS: v4 optional parallel branch, real dependency readiness, skipped terminal states and legacy v3 gate discipline.');

const toolsCode=app.slice(app.indexOf('const OWNER_TABS='),app.indexOf('function render(){'));
const dctx=vm.createContext({URL,data:{profiles:[{id:'profile-a',label:'Primary'}],workspace:{runs:[{...modern,view:statusFor(modern)}]}},profile:'profile-a',accessMode:'owner',activeRun:()=>null,esc:x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),card:(t,v)=>'<h2>'+t+'</h2>'+v,stat:(v,t)=>String(v)+' '+t,pill:(v,t)=>t||v,fmt:x=>x||'Not synced',link:()=>'',usageCard:(x,u,l)=>x+' '+u+'/'+l,statusLabel:x=>x.state,canPoll:()=>true,toast(){},render(){},clearProviderTelemetry(){},console,window:{studioFetch(){throw Error('Unexpected write from local drafts')}},Date});
vm.runInContext(toolsCode,dctx);
assert(vm.runInContext('validGraph(graphDependencies(null))',dctx));
assert(!vm.runInContext('validGraph({"01-research":["02-hooks"],"02-hooks":["01-research"]})',dctx));
assert(!vm.runInContext('validGraph({"01-research":["unknown"]})',dctx));
assert.equal(vm.runInContext('graphDependencies(null)["05-reference"][0]',dctx),'01-research');
assert.equal(vm.runInContext('normalizeDraft("templates",{name:"A",format:"short",brief:"B",reference:"https://youtu.be/abcdefghijk"}).reference',dctx),'https://youtu.be/abcdefghijk');
assert.equal(vm.runInContext('normalizeDraft("templates",{name:"A",format:"clip",brief:"B",reference:"https://youtu.be/abcdefghijk"})',dctx),null);
assert.equal(vm.runInContext('normalizeDraft("templates",{name:"A",format:"short",brief:"B",reference:"https://youtube.com/"})',dctx),null);
assert.equal(vm.runInContext('normalizeDraft("assets",{name:"A",kind:"Footage",rights:"Owner authorized",source:"javascript:alert(1)"})',dctx),null);
assert.equal(vm.runInContext('normalizeDraft("ideas",{title:"A",why:"B",hook:4,fit:3,confidence:2}).score',dctx),9);
assert.equal(vm.runInContext('normalizeDraft("ideas",{title:"A",why:"B",hook:6,fit:3,confidence:2})',dctx),null);
assert(vm.runInContext('planner().includes("Owner gates")',dctx));
vm.runInContext('desk().ideas.push({title:"<script>private</script>",why:"original",hook:4,fit:3,confidence:2,score:9});deskSection="ideas"',dctx);
assert(!vm.runInContext('planner()',dctx).includes('<script>private</script>'));
assert(vm.runInContext('planner()',dctx).includes('&lt;script&gt;'));
dctx.profile='profile-b';assert.equal(vm.runInContext('desk().ideas.length',dctx),0);
dctx.profile='profile-a';assert.equal(vm.runInContext('desk().ideas.length',dctx),1);
dctx.accessMode='drive';assert.equal(vm.runInContext('desk()',dctx),null);
assert(!vm.runInContext('planner()',dctx).includes('private</script>'));
assert(vm.runInContext('review()',dctx).includes('Owner key required'));
assert(vm.runInContext('reliability()',dctx).includes('Owner key required'));
let blockedReads=0;dctx.window.studioFetch=()=>{blockedReads++};await vm.runInContext('readReliability(true)',dctx);assert.equal(blockedReads,0);
dctx.accessMode='owner';assert(vm.runInContext('agents()',dctx).includes('Verified assignments'));
assert(vm.runInContext('review()',dctx).includes('local video'));
assert(vm.runInContext('reliability()',dctx).includes('Unknown usage or cost is not zero'));
assert(vm.runInContext('reliability()',dctx).includes('Verified Composio connections'));
assert(vm.runInContext('reliability()',dctx).includes('No verified connector metadata yet'));
assert(vm.runInContext('reliability()',dctx).includes('Email delivery journal not yet verified'));
vm.runInContext('relay={mailDelivery:{available:true,since:"2026-12-01",totals:{sent:2,cancelled:0},acceptedByKind:{welcome:2,drive_login:1},unresolved:{pending:0,sending:0,uncertain:1}}}',dctx);
const emailView=vm.runInContext('reliability()',dctx);
assert(emailView.includes('Project email delivery'));assert(emailView.includes('Acceptance is not a delivery/read receipt'));
assert(emailView.includes('never automatically resent'));
assert(emailView.includes('Login-specific journal details are not yet available'));
assert(emailView.includes('— Login pending'));assert(emailView.includes('Last login accepted by Gmail: Unknown'));
// Actual generated Reliability view consumes only aggregate login fields.
vm.runInContext('relay={mailDelivery:{available:true,since:"2026-12-01",totals:{sent:5,cancelled:0},acceptedByKind:{welcome:3,drive_login:2},unresolved:{pending:4,sending:5,uncertain:7},loginSecurity:{accepted:2,lastAccepted:"2026-12-26T10:43:09Z",unresolved:{pending:3,sending:4,uncertain:5},recipient:"not-rendered@example.test"}}}',dctx);
const loginView=vm.runInContext('reliability()',dctx);
assert(loginView.includes('3 Login pending'));assert(loginView.includes('4 Login in flight'));assert(loginView.includes('5 Login uncertain'));assert(loginView.includes('2 Login accepted in period'));
assert(loginView.includes('Last login accepted by Gmail: 2026-12-26T10:43:09Z'));
assert(loginView.includes('Pending means not yet accepted by Gmail'));
assert(loginView.includes('Acceptance is not inbox delivery or a read receipt'));
assert(!loginView.includes('not-rendered@example.test'));assert(!loginView.includes('Login-specific journal details are not yet available'));
vm.runInContext('relay={mailDelivery:{available:true,since:"2026-12-01",loginSecurity:{accepted:0,lastAccepted:null,unresolved:{pending:0,sending:0,uncertain:0}}}}',dctx);
const emptyLoginView=vm.runInContext('reliability()',dctx);
assert(emptyLoginView.includes('0 Login pending'));assert(emptyLoginView.includes('0 Login accepted in period'));assert(emptyLoginView.includes('Last login accepted by Gmail: None in this period'));
vm.runInContext('relay={mailDelivery:{available:true,since:"2026-12-01",loginSecurity:{accepted:1,lastAccepted:"invalid",unresolved:{pending:0,sending:0,uncertain:0}}}}',dctx);
assert(vm.runInContext('reliability()',dctx).includes('Last login accepted by Gmail: Unknown'));
console.log('PASS: login-specific aggregate status, old-backend unknown state, no inbox claim or recipient rendering.');
vm.runInContext('relay={sources:[{source:"github",status:"failed",stale:true,cooldownUntil:"2099-01-01T00:00:00.000Z"}],githubObservation:{source:"coordinator",observedAt:"2026-12-26T03:33:00Z",head:"abcd1234"},queue:{deadLetter:[{source:"github",status:"failed",nextAttempt:"2099-01-01T00:00:00Z"}]}}',dctx);
const cooldownUI=vm.runInContext('reliability()',dctx);
assert(cooldownUI.includes('Cooling down'));assert(cooldownUI.includes('Verified connector fallback'));assert(cooldownUI.includes('abcd1234'));assert(!cooldownUI.includes('data-relay-retry="github"'));

dctx.accessMode='drive';assert(!vm.runInContext('reliability()',dctx).includes('Project email delivery'));dctx.accessMode='owner';

for(const id of ['agents','planner','review','reliability'])assert(html.includes('data-tab="'+id+'" hidden'));
assert(html.includes('media-src blob:'));const assetVersion=html.match(/key\.js\?v=([a-f0-9]{16})/)[1];assert(keyCode.includes('app.js?v='+assetVersion));assert(keyCode.includes('studio.css?v='+assetVersion));
assert(keyCode.includes('drive-key'));assert(keyCode.includes('security'));assert(keyCode.includes('reliability'));
console.log('PASS: validated local proposals, safe URL and judgment scoring, cycle rejection, escaped content, account isolation, owner-only provider reads, draft review and release navigation.');

// Reliability view: automatic reads only when visible and due; retain last
// actual verified timestamps on failure and block stale rotation controls.
const rctx=vm.createContext({URL,data:{profiles:[{id:'profile-a',label:'Primary'}],workspace:{runs:[]}},profile:'profile-a',accessMode:'owner',activeRun:()=>null,esc:dctx.esc,card:dctx.card,stat:dctx.stat,pill:dctx.pill,fmt:dctx.fmt,link:dctx.link,usageCard:dctx.usageCard,statusLabel:dctx.statusLabel,canPoll:()=>true,toast(){},render(){},clearProviderTelemetry(){},console,window:{studioFetch(){throw Error('unexpected request')}},Date});
vm.runInContext(toolsCode,rctx);
let clock=Date.now(),relayReads=[],relayVisible=true,relayFailure=false,rotationFailure=false;
class RelayDate extends Date{static now(){return clock}}
rctx.Date=RelayDate;rctx.tab='reliability';rctx.canPoll=()=>relayVisible;rctx.render=()=>{};
const relayFixture={queue:{pending:1,processing:0},sources:[{source:'github',status:'pending',cooldownUntil:'2099-01-01T00:00:00Z'}]};
rctx.window.studioFetch=async(url,opts)=>{relayReads.push(url);assert.equal(opts.cache,'no-store');if(url.includes('rotations'))return {ok:!rotationFailure,status:503,json:async()=>({jobs:[]})};return {ok:!relayFailure,status:503,json:async()=>relayFixture}};
await vm.runInContext('relevantReliability()',rctx);
assert.deepEqual(relayReads,['/api/reliability','/api/drive-key/rotations']);
assert.equal(vm.runInContext('relayAt',rctx),clock);assert.equal(vm.runInContext('rotationAt',rctx),clock);
assert.equal(vm.runInContext('reliabilityDelay()',rctx),300000); // pending backoff is not busy
vm.runInContext('relay.queue.recent=[{status:"pending",source:"coordinator"}]',rctx);assert.equal(vm.runInContext('reliabilityDelay()',rctx),120000);vm.runInContext('relay.queue.recent=[]',rctx);
assert(vm.runInContext('rotationCurrent()',rctx));
clock+=299999;await vm.runInContext('relevantReliability()',rctx);assert.equal(relayReads.length,2);
clock++;await vm.runInContext('relevantReliability()',rctx);assert.equal(relayReads.length,4);
const confirmedAt=vm.runInContext('relayAt',rctx);
relayFailure=true;clock+=300000;await vm.runInContext('relevantReliability()',rctx);
assert.equal(relayReads.length,5);assert.equal(vm.runInContext('relayAt',rctx),confirmedAt);
assert.equal(vm.runInContext('relayAttemptAt',rctx),clock);assert.equal(vm.runInContext('reliabilityDelay()',rctx),120000);
assert(!vm.runInContext('rotationCurrent()',rctx));assert(vm.runInContext('reliability()',rctx).includes('Last confirmed snapshot shown'));
relayFailure=false;rotationFailure=true;clock+=120000;await vm.runInContext('relevantReliability()',rctx);
assert.equal(relayReads.length,7);assert.equal(vm.runInContext('relayAt',rctx),clock);
assert.equal(vm.runInContext('rotationAt',rctx),confirmedAt);
assert(vm.runInContext('reliability()',rctx).includes('Key replacement controls disabled until verified'));
assert(!vm.runInContext('rotationCurrent()',rctx));
rotationFailure=false;clock+=120000;await vm.runInContext('relevantReliability()',rctx);
assert.equal(relayReads.length,9);assert(vm.runInContext('rotationCurrent()',rctx));
rctx.tab='dashboard';clock+=600000;await vm.runInContext('readReliability(true)',rctx);assert.equal(relayReads.length,9);
rctx.tab='reliability';relayVisible=false;await vm.runInContext('readReliability(true)',rctx);assert.equal(relayReads.length,9);
assert(vm.runInContext('reliability()',rctx).includes('Refresh paused'));
relayVisible=true;
let releaseRelay;
rctx.window.studioFetch=()=>new Promise(resolve=>releaseRelay=resolve);
const lateRelay=vm.runInContext('readReliability(true)',rctx);
rctx.accessMode='drive';vm.runInContext('clearPrivateDesk()',rctx);
releaseRelay({ok:true,json:async()=>relayFixture});await lateRelay;
assert.equal(vm.runInContext('relay',rctx),null);assert.equal(vm.runInContext('rotationStatus',rctx),null);
assert.equal(vm.runInContext('relayAt',rctx),0);assert.equal(vm.runInContext('rotationAt',rctx),0);
rctx.accessMode='owner';rctx.Date=Date;
console.log('PASS: visible-only reliability polling, truthful freshness, independent rotation status, owner-epoch late response rejection.');


// Explicit owner-only persistence: no autosave, safe revision compare, local changes retained.
const writes=[],notices=[];Object.assign(dctx,{tab:'planner',TextEncoder,confirm:()=>true,toast:x=>notices.push(x)});
dctx.window.studioFetch=async(url,options)=>{writes.push([url,options?.method||'GET',options?.body?JSON.parse(options.body):null]);if(url.includes('?profile='))return {ok:true,json:async()=>({profile:dctx.profile,revision:0,drafts:null})};return {ok:true,json:async()=>({profile:dctx.profile,revision:1})}};
await vm.runInContext('savedDesk("save")',dctx);
assert.equal(writes.length,2);assert(writes[0][0].endsWith('profile=profile-a'));assert.equal(writes[1][2].expectedRevision,0);assert.equal(writes[1][2].profile,'profile-a');assert.equal(writes[1][2].confirmed,true);
assert.equal(vm.runInContext('draftRevisions.get(profile)',dctx),1);assert(writes[1][2].drafts.fields&&Object.keys(writes[1][2].drafts.fields).length===0);assert.equal(writes[1][2].drafts.ideas.length,1);
dctx.window.studioFetch=async(url,options)=>({ok:false,status:409});
await vm.runInContext('savedDesk("save")',dctx);assert(notices.at(-1).includes('local draft is unchanged'));assert.equal(vm.runInContext('desk().ideas.length',dctx),1);
dctx.accessMode='drive';let denied=0;dctx.window.studioFetch=async()=>{denied++};await vm.runInContext('savedDesk("save")',dctx);assert.equal(denied,0);
dctx.accessMode='owner';dctx.window.studioFetch=async()=>({ok:true,json:async()=>({profile:'profile-a',revision:2,drafts:{ideas:[{title:'Restored',why:'Evidence',hook:2,fit:3,confidence:4}]}})});
await vm.runInContext('savedDesk("load")',dctx);assert.equal(vm.runInContext('desk().ideas[0].title',dctx),'Restored');assert.equal(vm.runInContext('desk().ideas[0].score',dctx),9);assert.equal(vm.runInContext('draftRevisions.get(profile)',dctx),2);
assert(keyCode.includes('planner-drafts'));assert(vm.runInContext('planner()',dctx).includes('no autosave'));
console.log('PASS: owner-only explicit profile-isolated save/load, verified CAS revision, unvalidated fields excluded, stale save conflict preserves local work and invalid access performs no write.');

// An authoritative stale-roster pause or real revocation clears already
// rendered private dashboard data, but a temporary pause keeps session
// and allows automatic visible polling to resume on next valid snapshot.
const accessCode=app.slice(app.indexOf('function discardDashboard('),app.indexOf('function switchProfile('));
const els={},navigations=[],alerts=[];
const el=k=>els[k]??=( {textContent:'private label',innerHTML:'private content',classList:{add(){},toggle(){}},disabled:false} );
let accessResponse={ok:false,status:503,json:async()=>({code:'drive_roster_stale'})},clearCount=0,renderCount=0;
const ac=vm.createContext({data:{account:'profile-fixture',workspace:{runs:[{run:'old-private'}]},events:[]},profile:'profile-fixture',runIndex:0,selectedNode:'old-node',lastPoll:42,accessMode:'drive',tab:'users',studioLocked:false,appOpen:true,consoleRouteEpoch:0,pollError:false,loading:false,nextPoll:0,Date,window:{studioFetch:async()=>accessResponse},location:{pathname:'/',search:'',replace:x=>navigations.push(x)},document:{querySelectorAll:()=>[]},localStorage:{setItem(){}},$:el,esc:String,clearPrivateDesk:()=>clearCount++,updatePulse(){},canPoll:()=>true,pollDelay:()=>120000,activeRun(){return null},toast:m=>alerts.push(m),ensurePushConfig(){},draftUserEditing:()=>false,render:()=>renderCount++});
vm.runInContext(accessCode,ac);await vm.runInContext('refresh()',ac);
assert.equal(ac.data,null);assert.equal(ac.accessMode,'drive');assert.equal(ac.studioLocked,false);assert.equal(clearCount,1);assert.equal(navigations.length,0);
assert(els['#body'].innerHTML.includes('Access resumes automatically'));assert(!els['#body'].innerHTML.includes('private content'));assert.equal(els['#profiles'].textContent,'');
accessResponse={ok:true,json:async()=>({account:'profile-fixture',access:'drive',workspace:{runs:[]},events:[]})};await vm.runInContext('refresh()',ac);assert.equal(ac.data.access,'drive');assert.equal(renderCount,1);
accessResponse={ok:false,status:401};await vm.runInContext('refresh()',ac);assert.equal(ac.studioLocked,true);assert.equal(ac.data,null);assert.equal(navigations.length,1);
const pausedStore=memory({[STORAGE]:token}),pausedLaunch=launch(pausedStore,memory(),503);await wait();assert(!pausedLaunch.shown());assert.equal(pausedStore.getItem(STORAGE),token);assert.equal(pausedLaunch.reloads.length,0);
console.log('PASS: stale roster temporarily clears displayed private data; fresh sync resumes without re-login; revocation clears and returns to lock.');

// Drive key file is handled locally; both the worker-hosted and generated
// Pages login share the exact same implementation. Use synthetic files only.
const {driveUi}=await import('../worker/index.js');
const blank=()=>({hidden:false,required:false,value:'',files:[],attributes:{},setAttribute(k,v){this.attributes[k]=v},addEventListener(n,fn){this[n]=fn},focus(){}});
const gateElements=Object.fromEntries(['email','drive-mode','drive-file','drive-picker','drive-file-name'].map(id=>[id,blank()]));
const rawFixture='x'.repeat(43),proofFixture='p'.repeat(43);
let gateRequests=[],derivations=[];
const gateContext=vm.createContext({crypto,document:{getElementById:id=>gateElements[id]},input:blank(),go:blank(),msg:blank(),derive:async(raw,salt)=>{derivations.push([raw,salt]);return proofFixture}});
vm.runInContext(driveUi,gateContext);
gateContext.call=async(path,body)=>{gateRequests.push([path,JSON.parse(JSON.stringify(body))]);return {ok:true,json:async()=>path.endsWith('challenge')?{eligible:true,salt:'a'.repeat(64)}:{token:'t'.repeat(43)}}};
gateElements['drive-mode'].click();assert.equal(gateContext.input.hidden,true);assert.equal(gateElements['drive-file'].hidden,true);
gateElements.email.value='Fake@Example.Test';await vm.runInContext('driveStage(call)',gateContext);
assert.equal(gateElements['drive-file'].hidden,false);assert.equal(gateElements['drive-picker'].hidden,false);assert.equal(gateContext.go.textContent,'Check Auth');assert.equal(gateContext.input.hidden,true);assert.equal(gateContext.input.required,false);assert.equal(gateContext.go.disabled,true);assert.equal(gateElements['drive-mode'].disabled,false);
assert.deepEqual(gateRequests,[['/auth/drive-challenge',{email:'fake@example.test'}]]);
const file=(name,body,size=body.length)=>({name,size,text:async()=>body});
for(const bad of [file('auth.subhajitkey','wrong'),file('auth.subhajitkey','!'.repeat(43)),file('key.pdf',rawFixture),file('auth.subhajitkey',rawFixture,513),file('key.txt',rawFixture)]){
 gateElements['drive-file'].value='selected';gateElements['drive-file'].files=[bad];gateElements['drive-file'].change();assert.equal(gateElements['drive-file-name'].textContent,bad.name);
 if(bad.name==='key.txt'){assert.equal(gateElements['drive-file'].attributes['aria-invalid'],'true');assert(gateContext.msg.textContent.includes('tap Rename, enter auth.subhajitkey'));assert(gateContext.msg.textContent.includes('confirm the extension change'))}
 await assert.rejects(vm.runInContext('driveStage(call)',gateContext));assert.equal(gateRequests.length,1);assert.equal(gateElements['drive-file'].value,'selected');assert.equal(gateElements['drive-file-name'].textContent,bad.name);assert.equal(gateContext.go.disabled,true);assert.equal(gateElements['drive-mode'].disabled,false);
}
for(const name of ['auth.subhajitkey','auth (1).subhajitkey','key.subhajitkey','key (1).subhajitkey']){
 gateElements['drive-file'].files=[file(name,rawFixture+'\n')];gateElements['drive-file'].value='selected';gateElements['drive-file'].change();assert.equal(gateElements['drive-file-name'].textContent,name);assert.equal(gateElements['drive-file'].attributes['aria-invalid'],'false');assert.equal(gateContext.go.disabled,false);
 await vm.runInContext('driveStage(call)',gateContext);
 assert.equal(gateElements['drive-file'].value,'');
 assert.deepEqual(gateRequests.at(-1),['/auth/drive-unlock',{email:'fake@example.test',proof:proofFixture,attemptId:gateRequests[1][1].attemptId}]);
 assert.match(gateRequests[1][1].attemptId,/^[a-f0-9]{32}$/);
}
assert(!JSON.stringify(gateRequests).includes(rawFixture));
assert.equal(derivations.length,4);
gateElements['drive-mode'].click();assert.equal(gateContext.input.hidden,false);assert.equal(gateContext.input.required,true);assert.equal(gateElements['drive-file'].hidden,true);assert.equal(gateElements['drive-picker'].hidden,true);
assert(html.includes('id="drive-file" type="file" accept=".subhajitkey"'));
assert(keyCode.includes('readDriveKey(file)'));assert(keyCode.includes("go.textContent='Check Auth'"));assert(!keyCode.includes('Unlock Drive'));assert(html.includes('class="key-pick-icon"'));assert(html.includes('stroke="#fff"'));assert(html.includes('for="drive-file"'));assert(html.includes('id="drive-file-name"'));assert(html.includes('.key-picker:focus-within'));
console.log('PASS: Drive file upload, reject legacy file, invalid-file rejection, no raw key transmission, retain invalid selection, clear on success, owner password unchanged.');

// Remembered session restoration must recover without reopening, only when
// visible and online, and must never override a user's explicit login intent.
function restoreHarness(responses,{hidden=false,online=true,remembered=token}={}){
 const local=memory(remembered?{[STORAGE]:remembered}:{}),tab=memory(),requests=[],reloads=[],events={},docEvents={},timer=new Map(),elements={};let now=1000,seq=0,shown=false;
 class Clock extends Date{static now(){return now}}
 const element=id=>elements[id]??=( {value:'',hidden:false,disabled:false,events:{},setAttribute(){},addEventListener(n,fn,opt){(this.events[n]??=[]).push({fn,capture:opt===true||opt?.capture===true})},focus(){},remove(){},content:{cloneNode(){return {}}}} );
 const window={localStorage:local,sessionStorage:tab,addEventListener(n,fn){events[n]=fn}};window.top=window;window.self=window;
 const document={visibilityState:hidden?'hidden':'visible',addEventListener(n,fn){docEvents[n]=fn},getElementById:element,createElement:()=>({}),head:{append(){}},body:{replaceChildren(){shown=true},append(){}}};
 const nav={onLine:online};
 const ctx=vm.createContext({window,document,navigator:nav,localStorage:local,sessionStorage:tab,Headers,TextEncoder,URLSearchParams,Date:Clock,setTimeout:(fn,delay)=>{const id=++seq;timer.set(id,{fn,due:now+delay});return id},clearTimeout:id=>timer.delete(id),location:{pathname:'/',search:'',replace:x=>reloads.push(x)},fetch:async(url,options)=>{requests.push([url,options.headers.get('Authorization')]);const response=responses.shift();if(response instanceof Error)throw response;if(typeof response==='function')return response();return {ok:response===200,status:response,json:async()=>({code:response===503?'drive_roster_stale':undefined})}},console});
 vm.runInContext(keyCode,ctx);
 return {local,tab,requests,reloads,elements,events,docEvents,document,nav,ctx,shown:()=>shown,advance:async(ms)=>{now+=ms;for(const [id,t] of [...timer])if(t.due<=now){timer.delete(id);t.fn()}await wait()},fire:(id,event)=>{for(const x of [...(element(id).events[event]||[])].sort((a,b)=>Number(b.capture)-Number(a.capture)))x.fn({preventDefault(){}})}};
}
const recover=restoreHarness([503,200]);await wait();assert.equal(recover.requests.length,1);assert(!recover.shown());assert.equal(recover.local.getItem(STORAGE),token);
await recover.advance(120000);assert(recover.shown(),'remembered session should automatically resume after fresh roster');assert.equal(recover.requests.length,2);
console.log('PASS: remembered Drive session resumes after transient roster pause without a reload.');
const hiddenRestore=restoreHarness([200],{hidden:true});await wait();assert.equal(hiddenRestore.requests.length,0);
await hiddenRestore.advance(120000);assert.equal(hiddenRestore.requests.length,0);
hiddenRestore.document.visibilityState='visible';hiddenRestore.docEvents.visibilitychange();await wait();assert(hiddenRestore.shown());assert.equal(hiddenRestore.requests.length,1);
const disconnectedRestore=restoreHarness([200],{online:false});await wait();assert.equal(disconnectedRestore.requests.length,0);
disconnectedRestore.nav.onLine=true;disconnectedRestore.events.online();await wait();assert(disconnectedRestore.shown());
const pauseHidden=restoreHarness([503,200]);await wait();pauseHidden.document.visibilityState='hidden';pauseHidden.docEvents.visibilitychange();
await pauseHidden.advance(240000);assert.equal(pauseHidden.requests.length,1);assert(!pauseHidden.shown());
pauseHidden.document.visibilityState='visible';pauseHidden.docEvents.visibilitychange();await wait();assert(pauseHidden.shown());assert.equal(pauseHidden.requests.length,2);
const offlineBackoff=restoreHarness([Error('network outage'),200]);await wait();await offlineBackoff.advance(119999);assert.equal(offlineBackoff.requests.length,1);await offlineBackoff.advance(1);assert(offlineBackoff.shown());
const noRemember=restoreHarness([],{remembered:null});await wait();noRemember.events.online();await noRemember.advance(500000);assert.equal(noRemember.requests.length,0);
const pausedThenRevoked=restoreHarness([503,401]);await wait();await pausedThenRevoked.advance(120000);assert(!pausedThenRevoked.shown());assert.equal(pausedThenRevoked.local.getItem(STORAGE),null);assert.equal(pausedThenRevoked.reloads.length,1);
let resolveOld;
const manual=restoreHarness([503,()=>new Promise(r=>resolveOld=r)]);await wait();await manual.advance(120000);assert.equal(manual.requests.length,2);
manual.fire('gate','input');assert.equal(manual.elements.go.disabled,false);
resolveOld({ok:false,status:401});await wait();assert.equal(manual.local.getItem(STORAGE),token);assert.equal(manual.reloads.length,0);assert(!manual.shown());
await manual.advance(240000);assert.equal(manual.requests.length,2);
let resolveSuccess;
const crossTab=restoreHarness([()=>new Promise(r=>resolveSuccess=r)]);await wait();const newToken='y'.repeat(43);
crossTab.local.setItem(STORAGE,newToken);crossTab.events.storage({key:STORAGE,newValue:newToken});resolveSuccess({ok:true,status:200});await wait();assert(!crossTab.shown());assert.equal(crossTab.local.getItem(STORAGE),newToken);assert.equal(crossTab.reloads.length,1);
const driveChoice=restoreHarness([503,200]);await wait();driveChoice.fire('drive-mode','click');await driveChoice.advance(240000);assert.equal(driveChoice.requests.length,1);assert.equal(driveChoice.elements.email.hidden,false);
console.log('PASS: no hidden/offline reads, bounded retry, permanent revoke, manual entry cancellation, cross-tab stale completion rejection, no anonymous probes.');
// Before deferred key.js runs, Pages must not flash the actual unlock form.
assert(html.includes('id="gate" hidden'));assert(html.includes('id="lock-title" hidden'));assert(html.includes('id="drive-mode" hidden'));assert(html.includes('id="restore-panel"'));assert(html.includes('id="restore-retry" type="button" hidden'));
let releaseQuiet;
const quiet=restoreHarness([()=>new Promise(r=>releaseQuiet=r)]);await wait();
assert.equal(quiet.elements['restore-panel'].hidden,false);assert.equal(quiet.elements.gate.hidden,true);assert.equal(quiet.elements['lock-title'].hidden,true);assert.equal(quiet.elements['restore-heading'].textContent,'Opening Console…');assert.equal(quiet.elements['restore-manual'].hidden,false);assert.equal(quiet.elements['restore-retry'].hidden,true);
releaseQuiet({ok:true,status:200});await wait();assert(quiet.shown());
const offlineUI=restoreHarness([200],{online:false});await wait();assert.equal(offlineUI.requests.length,0);assert.equal(offlineUI.elements.gate.hidden,true);assert.equal(offlineUI.elements['restore-heading'].textContent,'Saved sign-in retained');assert.equal(offlineUI.elements['restore-manual'].hidden,false);
offlineUI.fire('restore-manual','click');assert.equal(offlineUI.elements.gate.hidden,false);assert.equal(offlineUI.elements['restore-panel'].hidden,true);assert.equal(offlineUI.local.getItem(STORAGE),token);
offlineUI.nav.onLine=true;offlineUI.events.online();await wait();assert.equal(offlineUI.requests.length,0);
const freshUI=restoreHarness([],{remembered:null});await wait();assert.equal(freshUI.elements.gate.hidden,false);assert.equal(freshUI.elements['restore-panel'].hidden,true);assert.equal(freshUI.requests.length,0);
const capped=restoreHarness([503,503,503,200]);await wait();await capped.advance(120000);await capped.advance(120000);await capped.advance(240000);assert.equal(capped.requests.length,3);assert(!capped.shown());assert.equal(capped.elements['restore-retry'].hidden,false);assert(capped.elements['restore-message'].textContent.includes('Automatic attempts paused'));
capped.fire('restore-retry','click');await wait();assert(capped.shown());assert.equal(capped.requests.length,4);
let lateTimeout;
const timed=restoreHarness([()=>new Promise(r=>lateTimeout=r),200]);await wait();await timed.advance(15000);assert.equal(timed.requests.length,1);assert.equal(timed.elements['restore-heading'].textContent,'Saved sign-in retained');assert.equal(timed.elements['restore-retry'].hidden,false);
lateTimeout({ok:false,status:401});await wait();assert.equal(timed.reloads.length,0);assert.equal(timed.local.getItem(STORAGE),token);
timed.fire('restore-retry','click');await wait();assert(timed.shown());assert.equal(timed.requests.length,2);
let manualLate;
const manualUI=restoreHarness([()=>new Promise(r=>manualLate=r)]);await wait();manualUI.fire('restore-manual','click');assert.equal(manualUI.elements.gate.hidden,false);manualLate({ok:true,status:200});await wait();assert(!manualUI.shown());assert.equal(manualUI.local.getItem(STORAGE),token);
console.log('PASS: static first paint shows discreet loading, offline/stale retains credential, 3 automatic attempts and 15-second deadline, explicit retry/sign-in, late timeout and cancellation ignored; no anonymous probes.');


// The Users view requests the coordinator, not a native read that cannot
// verify the authoritative For You roster. Drive users can only read snapshots.
const usersCode=app.slice(app.indexOf('let accountSyncBusy=false'),app.indexOf('// Owner-only planning desk'));
const accountRequests=[],accountToasts=[];let accountReads=0;
const uctx=vm.createContext({data:{roster:{accessState:'fresh',syncedAt:'2026-12-26T10:00:00Z'},profiles:[{id:'googledrive_a',label:'Primary',email:'a@example.test',accessKeyRegistered:true},{id:'googledrive_b',label:'Secondary',accessKeyRegistered:false}],requests:[],drive:{files:[]}},profile:'googledrive_a',tab:'users',accessMode:'owner',telemetryEpoch:0,canPoll:()=>true,render(){},toast:x=>accountToasts.push(x),refresh:async()=>{accountReads++},esc:dctx.esc,card:dctx.card,pill:dctx.pill,fmt:dctx.fmt,link:()=>'',window:{studioFetch:async(path,opts)=>{accountRequests.push([path,JSON.parse(opts.body)]);return {ok:true,json:async()=>({ok:true,id:'account-fixture',message:'Account sync queued'})}}}});
vm.runInContext(usersCode,uctx);
let userView=vm.runInContext('users()',uctx);assert(userView.includes('Request account sync'));assert(userView.includes('Roster verified'));assert(userView.includes('Key registered'));assert(userView.includes('Registration pending'));
await vm.runInContext('requestAccountSync()',uctx);
assert.equal(accountRequests.length,1);assert.equal(accountRequests[0][0],'/api/request');assert.deepEqual(accountRequests[0][1],{kind:'refresh',value:'accounts',profile:'workspace',confirmed:true});
vm.runInContext("data.requests=[{kind:'refresh',value:'accounts',status:'pending',created:'2026-12-26T10:02:00Z'}];data.roster.accessState='paused'",uctx);
assert(vm.runInContext('users()',uctx).includes('Drive access paused'));assert(vm.runInContext('users()',uctx).includes('Account sync queued'));
await vm.runInContext('requestAccountSync()',uctx);assert.equal(accountRequests.length,1);
uctx.accessMode='drive';userView=vm.runInContext('users()',uctx);assert(userView.includes('Refresh saved view'));assert(!userView.includes('Registration pending'));assert(!userView.includes('Request account sync'));
await vm.runInContext('requestAccountSync()',uctx);assert.equal(accountRequests.length,1);assert.equal(accountReads,2);
console.log('PASS: account sync queues authoritative owner request; displays truthful registration and stale status; Drive view read-only.');

// Console home is a Modules workspace behind the same login;
// opening/leaving the private workflow pauses refresh and removes private DOM.
assert(html.includes('<title>Subhajit’s Console</title>'));
assert(html.includes('id="console-home"'));assert(html.includes('id="workflow-shell" hidden'));
assert.equal([...html.matchAll(/data-app="([^"]+)"/g)].map(x=>x[1]).join(','),'pidailey');
assert.equal([...html.matchAll(/data-module="([^"]+)"/g)].map(x=>x[1]).join(','),'pidailey,gng-house');
const {default:studioModuleWorker}=await import('../worker/studio.js');
const fixtureOrigin='https://studio.example.invalid';
const hostedModulesResponse=await studioModuleWorker.fetch(new Request(fixtureOrigin+'/',{headers:{'oai-authenticated-user-id':'synthetic-owner'}}),{});
assert.equal(hostedModulesResponse.status,200);
const hostedModules=await hostedModulesResponse.text();
const anonymousModules=await studioModuleWorker.fetch(new Request(fixtureOrigin+'/'),{});
assert.equal(anonymousModules.status,302);assert(!(await anonymousModules.text()).includes('the gng house'));
const staticModuleTemplate=html.match(/<template id="studio-template">([\s\S]*?)<\/template>/)?.[1];
assert(staticModuleTemplate);assert(!html.split('<template id="studio-template">')[0].includes('open-gng-house'));
for(const markup of [staticModuleTemplate,hostedModules]){
 const launcher=markup.match(/<section id="console-home"[\s\S]*?<\/section>/)?.[0];assert(launcher);
 assert.equal([...launcher.matchAll(/data-module="([^"]+)"/g)].map(x=>x[1]).join(','),'pidailey,gng-house');
 assert(launcher.includes('<h1>Modules</h1>'));assert(launcher.includes('2 modules'));assert(!launcher.includes('Your apps'));assert(!launcher.includes('Applications'));
 assert(launcher.includes('<strong>Pidailey Workflow</strong>'));assert(launcher.includes('<strong>the gng house</strong>'));
 assert(launcher.includes('<button type="button" class="console-module-card" id="open-pidailey"'));
 const publicTag=launcher.match(/<(?:a|button)\b[^>]*\bid="open-gng-house"[^>]*>/)?.[0];assert(publicTag);
 if(markup===staticModuleTemplate){
  assert(publicTag.startsWith('<button type="button"'));assert(!publicTag.includes('href='));assert(launcher.includes('Locks Console before opening. Close the public site before signing back in.'));assert(launcher.includes('Lock &amp; open'));
 }else{
  assert(publicTag.startsWith('<a '));assert(publicTag.includes('href="https://bbgshah.github.io/?module=gng-house"'));assert(publicTag.includes('target="_blank"'));assert(publicTag.includes('rel="noopener noreferrer"'));assert(publicTag.includes('referrerpolicy="no-referrer"'));
 }
 const bow=launcher.match(/class="gng-bow" src="data:image\/png;base64,([A-Za-z0-9+/=]+)"/)?.[1];assert(bow);assert.equal(createHash('sha256').update(Buffer.from(bow,'base64')).digest('hex'),'7ddef0ebcaa4cc37fae83bdbfee087d29d5c0ecbf3c71cc0c9b8ae5b6df43733');
 assert(!launcher.includes('https://bbgshah.github.io/birthday/'));assert(!launcher.includes('<iframe'));assert(!launcher.includes('prefetch'));assert(!launcher.includes('token='));
 assert(markup.includes('aria-label="Back to Console modules"'));
}
assert(app.includes("typeof window.studioOpenGngHouse!=='function'"));assert(!app.includes('bbgshah.github.io/birthday/'));
assert(keyCode.includes("location.replace('https://bbgshah.github.io/birthday/')"));assert(!keyCode.includes('window.open('));assert(html.includes('<meta name="referrer" content="no-referrer">'));
const hostedCSS=hostedModules.match(/<style>([\s\S]*?)<\/style>/)?.[1];assert.equal(hostedCSS,css);
for(const detail of ['.console-module-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))','.console-module-grid{grid-template-columns:1fr','.console-module-card:focus-visible','.console-module-card{display:flex;min-width:0','background-image:radial-gradient(circle,#393939 1px,transparent 1px)','@media(max-width:340px)','min-height:44px'])assert(css.includes(detail),detail);
assert(html.includes('Pidailey Workflow'));assert(html.includes('id="lock-console"'));assert(html.includes('id="back-console"'));
const manifest54=JSON.parse(readFileSync(new URL('../pages/manifest.webmanifest',import.meta.url),'utf8'));
assert.equal(manifest54.name,'Subhajit’s Console');assert.equal(manifest54.start_url,'/');
const routeCode=app.slice(app.indexOf('function consoleWantsApp(){'),app.indexOf("$('#open-pidailey')?.addEventListener"));
const routeEls={};let resumes=0,clears=0,routeHistory=[],focusedRoute=null;
const routeEl=k=>k==='#reviewPlayer'?null:routeEls[k]??=( {hidden:k==='#workflow-shell',textContent:'private',innerHTML:'private',classList:{add(){}},focus(){focusedRoute=k}} );
const routeContext=vm.createContext({URLSearchParams,location:{pathname:'/',search:''},history:{pushState(a,b,url){routeHistory.push(url);routeContext.location.pathname='/';routeContext.location.search=url.includes('?')?'?'+url.split('?')[1]:''}},document:{title:''},$:routeEl,appOpen:true,consoleRouteEpoch:0,studioLocked:false,data:{private:'old'},lastPoll:42,nextPoll:50,pollError:false,relayEpoch:0,relay:{},relayLoading:false,relayAt:1,relayAttemptAt:1,relayError:'',rotationStatus:{},rotationAt:1,rotationError:'',clearProviderTelemetry:()=>clears++,resumeVisible:()=>resumes++,tab:'dashboard',drafts:new Map([['fixture',{title:'unsaved local draft'}]])});
vm.runInContext(routeCode,routeContext);assert.equal(vm.runInContext('consoleWantsApp()',routeContext),false);
vm.runInContext('showConsoleRoute(consoleWantsApp())',routeContext);assert.equal(routeContext.appOpen,false);assert.equal(routeEls['#workflow-shell'].hidden,true);assert.equal(routeEls['#console-home'].hidden,false);assert.equal(routeContext.data,null);assert.equal(resumes,0);
vm.runInContext('showConsoleRoute(true,true)',routeContext);assert.equal(routeEls['#workflow-shell'].hidden,false);assert.equal(routeEls['#console-home'].hidden,true);assert.equal(routeHistory.at(-1),'/?app=pidailey');assert.equal(resumes,1);assert.equal(focusedRoute,'#heading');
routeContext.data={private:'new data'};vm.runInContext('showConsoleRoute(false,true)',routeContext);assert.equal(routeContext.data,null);assert.equal(routeHistory.at(-1),'/');assert.equal(routeContext.drafts.get('fixture').title,'unsaved local draft');assert.equal(resumes,1);assert.equal(focusedRoute,'#open-pidailey');
routeContext.location.search='?view=cloudflare';assert(vm.runInContext('consoleWantsApp()',routeContext));vm.runInContext('showConsoleRoute(consoleWantsApp())',routeContext);assert.equal(routeContext.tab,'cloudflare');assert.equal(resumes,2);
routeContext.studioLocked=true;vm.runInContext('showConsoleRoute(false,true)',routeContext);assert.equal(routeContext.appOpen,true);
console.log('PASS: hosted and generated Modules launcher, private native button and public no-referrer bridge / sign-out button with exact bowtie, responsive/keyboard styling and focus, legacy metrics deep link, private view clearing and preserved local drafts.');
// Closing the application must stop even an already-started dashboard response
// from restoring private data or causing a second background fetch.
let releaseAppDashboard;ac.studioLocked=false;ac.appOpen=true;ac.consoleRouteEpoch=7;ac.profile='profile-fixture';ac.loading=false;ac.data=null;ac.canPoll=()=>ac.appOpen;
const previousRenders=renderCount;ac.window.studioFetch=()=>new Promise(resolve=>releaseAppDashboard=resolve);
const closingApp=vm.runInContext('refresh()',ac);ac.appOpen=false;ac.consoleRouteEpoch++;
releaseAppDashboard({ok:true,json:async()=>({account:'profile-fixture',access:'drive',workspace:{runs:[{run:'private-late'}]},events:[]})});await closingApp;
assert.equal(ac.data,null);assert.equal(renderCount,previousRenders);
timing.studioLocked=false;vm.runInContext('appOpen=false',timing);assert.equal(vm.runInContext('canPoll()',timing),false);
console.log('PASS: launcher blocks dashboard polling and ignores late private app response.');

// Exercise both served lock-screen entry points end-to-end with actual File
// objects and the real WebCrypto derivation, without any production auth calls.
// DOM fixtures are initialized from the respective rendered HTML (including
// genuine ids and hidden flags); the network is a local synthetic response.
const {default:gateWorker}=await import('../worker/index.js');
const gateOrigin='https://studio.example.invalid';
const servedGate=await gateWorker.fetch(new Request(gateOrigin+'/'),{});
const servedScript=await gateWorker.fetch(new Request(gateOrigin+'/key.js'),{});
assert.equal(servedGate.status,200);assert.equal(servedScript.status,200);
const workerLock=await servedGate.text(),workerKeyCode=await servedScript.text();assert(workerLock.includes('id="gate"'));assert(!workerLock.includes('id="gate" hidden'));assert(!workerLock.includes('id="restore-panel"'));
function renderedLock(markup,script,pages,{lostUnlock=false,eligibility=[]}={}){
 const elements={},requests=[],navigations=[],local=memory(),tabStorage=memory();let shown=false,focused=null,lost=lostUnlock;
 for(const match of markup.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){
  const [tag,,attrs,id]=match;if(elements[id])continue;
  const after=markup.slice(match.index+tag.length);
  const inner=/^([^<]*)/.exec(after)?.[1]||'';
  const attributes={};let value='',selectedFiles=[];
  elements[id]={id,hidden:/\bhidden(?:\s|$)/.test(attrs),required:/\brequired(?:\s|$)/.test(attrs),disabled:false,textContent:inner,attributes,events:{},
   get value(){return value},set value(v){value=String(v);if(id==='drive-file'&&value==='')selectedFiles=[]},
   get files(){return selectedFiles},set files(v){selectedFiles=v},
   setAttribute(k,v){attributes[k]=String(v)},addEventListener(n,fn,opt){(this.events[n]??=[]).push({fn,capture:opt===true||opt?.capture===true})},
   focus(){focused=id},remove(){},content:{cloneNode(){return {}}}};
 }
 for(const id of ['gate','key','email','message','go','drive-mode','drive-picker','drive-file','drive-file-name'])assert(elements[id],id);
 const window={localStorage:local,sessionStorage:tabStorage,addEventListener(){}};window.top=window;window.self=window;
 const context=vm.createContext({document:{visibilityState:'visible',getElementById:id=>elements[id]||null,addEventListener(){},createElement:()=>({}),head:{append(){}},body:{replaceChildren(){shown=true},append(){}}},window,localStorage:local,sessionStorage:tabStorage,location:{hash:'',pathname:'/',search:'',replace:x=>navigations.push(x)},history:{replaceState(){}},navigator:{onLine:true},setTimeout:()=>1,clearTimeout(){},Date,Headers,TextEncoder,URLSearchParams,crypto,btoa,console,
  fetch:async(url,options)=>{const path=new URL(url,gateOrigin).pathname;const body=options?.body?JSON.parse(options.body):null;requests.push([path,body]);assert(['/auth/drive-challenge','/auth/drive-unlock','/auth/challenge','/auth/unlock'].includes(path),'unexpected fixture route '+path);
   if(path==='/auth/drive-unlock'&&lost){lost=false;throw new TypeError('Synthetic transport reset')};
   if(path==='/auth/drive-challenge'&&eligibility.length){const next=eligibility.shift();if(next===null)throw new TypeError('Synthetic network failure');return {ok:next.status===200,status:next.status,json:async()=>next.body}}
   return {ok:true,status:200,json:async()=>path.endsWith('challenge')?{eligible:true,salt:'a'.repeat(64),configured:true}:{token:'k'.repeat(43)}}}});
 vm.runInContext(script,context);
 async function fire(id,n){for(const entry of [...(elements[id].events[n]||[])].sort((a,b)=>Number(b.capture)-Number(a.capture)))await entry.fn({preventDefault(){}})}
 return {elements,fire,requests,local,navigations,shown:()=>shown,focused:()=>focused,choose:async(name,body)=>{elements['drive-file'].files=[new File([body],name,{type:'text/plain'})];elements['drive-file'].value='selected';await fire('drive-file','change')},pages};
}
for(const [markup,script,pages] of [[workerLock,workerKeyCode,false],[html,keyCode,true]]){
 for(const detail of ['<label class="key-pick-label" for="drive-file">','id="drive-picker" hidden','stroke="#fff"','aria-hidden="true" focusable="false"','id="drive-file-name"','aria-label="Private Drive key file"','aria-describedby="drive-file-name message"','id="go" type="submit" aria-describedby="message"','.key-picker:focus-within','opacity:0','button:disabled{opacity:.48;cursor:not-allowed}'])assert(markup.includes(detail),detail);
 // The rendered email stage must reject unknown and stale inputs without
 // exposing the key picker or progressing on legacy salt-only responses.
 const rejected=renderedLock(markup,script,pages,{eligibility:[
  {status:403,body:{error:'Email not connected with database',code:'drive_email_not_connected'}},
  {status:503,body:{code:'drive_roster_stale'}},
  {status:200,body:{salt:'a'.repeat(64)}},
  {status:429,body:{error:'Too many attempts. Try in 10 minutes.'}},
  null,
  {status:200,body:{eligible:true,salt:'a'.repeat(64)}}
 ]});
 await rejected.fire('drive-mode','click');rejected.elements.email.value='Unknown@Example.Test';
 for(const [i,message] of ['Email not connected with database','Could not verify email. Try again.','Could not verify email. Try again.','Too many attempts. Try in 10 minutes.','Could not verify email. Try again.'].entries()){
  await rejected.fire('gate','submit');const e=rejected.elements;
  assert.equal(e.message.textContent,message);assert.equal(e.message.attributes['data-auth-error'],'true');assert.equal(e.email.attributes['aria-invalid'],i===0?'true':'false');
  assert.equal(e.email.hidden,false);assert.equal(e.email.required,true);assert.equal(e.email.disabled,false);assert.equal(e['drive-picker'].hidden,true);assert.equal(e['drive-file'].hidden,true);assert.equal(e['drive-file'].required,false);assert.equal(e.go.textContent,'Continue');assert.equal(e.go.disabled,false);assert.equal(rejected.requests.length,i+1);assert.equal(rejected.requests.at(-1)[0],'/auth/drive-challenge');
 }
 rejected.elements.email.value='Synthetic@Example.Test';await rejected.fire('gate','submit');assert.equal(rejected.elements['drive-file'].hidden,false);assert.equal(rejected.elements.email.hidden,true);assert.equal(rejected.elements.email.attributes['aria-invalid'],'false');assert.equal(rejected.elements.message.attributes['data-auth-error'],'false');assert.equal(rejected.requests.length,6);assert(!rejected.shown());assert.equal(rejected.navigations.length,0);
 assert(markup.includes('p[data-auth-error="true"]{color:#f19e9e}'));assert(markup.includes('id="message" role="status"'));assert(markup.includes('maxlength="254" aria-describedby="message"'));
 const lock=renderedLock(markup,script,pages,{lostUnlock:true}),el=lock.elements;
 assert.equal(el['drive-picker'].hidden,true);assert.equal(el['drive-file'].hidden,true);assert.equal(el.key.required,true);
 await lock.fire('drive-mode','click');assert.equal(el.key.hidden,true);assert.equal(el.email.hidden,false);
 el.email.value='Synthetic@Example.Test';
 await lock.fire('gate','submit');assert.equal(el.go.textContent,'Check Auth');assert.equal(el.go.disabled,true);assert.equal(el['drive-mode'].disabled,false);assert.equal(el['drive-picker'].hidden,false);assert.equal(el['drive-file'].required,true);assert.equal(lock.focused(),'drive-file');
 assert.deepEqual(lock.requests,[['/auth/drive-challenge',{email:'synthetic@example.test'}]]);
 for(const [name,body] of [['key.txt',rawFixture],['auth.subhajitkey.txt',rawFixture],['auth.subhajitkey','short'],['auth.subhajitkey','x'.repeat(513)]]){
  await lock.choose(name,body);assert.equal(el['drive-file-name'].textContent,name);assert.equal(el['drive-file'].attributes['aria-invalid'],'true');assert.equal(el.go.disabled,true);assert.equal(el['drive-mode'].disabled,false);
  if(name.endsWith('.txt')){assert(el.message.textContent.includes('press and hold'));assert(el.message.textContent.includes('tap Rename, enter auth.subhajitkey'));assert(el.message.textContent.includes('confirm the extension change'))}else assert(el.message.textContent.includes('wrong size'));
  const message=el.message.textContent;await lock.fire('gate','submit');assert.equal(lock.requests.length,1);assert.equal(el.message.textContent,message);assert.equal(el['drive-file-name'].textContent,name);assert.equal(el.go.disabled,true);assert.equal(el.go.attributes['aria-busy'],'false');
 }
 await lock.choose('auth.subhajitkey','!'.repeat(43));assert.equal(el.go.disabled,false);await lock.fire('gate','submit');assert.equal(lock.requests.length,1);assert.equal(el.go.disabled,true);assert(el.message.textContent.includes('could not be read as a valid Drive key'));assert.equal(el['drive-file-name'].textContent,'auth.subhajitkey');
 await lock.choose('key (2).subhajitkey',rawFixture);assert.equal(el['drive-file-name'].textContent,'key (2).subhajitkey');assert.equal(el['drive-file'].attributes['aria-invalid'],'false');assert.equal(el.go.disabled,false);
 await lock.fire('gate','submit');assert.equal(lock.requests.length,2);assert.equal(el.go.disabled,false);assert(el.message.textContent.includes('Tap Check Auth to retry'));assert.equal(el['drive-file-name'].textContent,'key (2).subhajitkey');assert.equal(el['drive-file'].files.length,1);assert(!lock.shown());assert.equal(lock.navigations.length,0);
 await lock.fire('gate','submit');
 assert.equal(lock.requests.length,3);assert.deepEqual(lock.requests[1],lock.requests[2]);assert.equal(lock.requests[2][0],'/auth/drive-unlock');assert.equal(lock.requests[2][1].email,'synthetic@example.test');assert(/^[A-Za-z0-9_-]{43}$/.test(lock.requests[2][1].proof));assert.notEqual(lock.requests[2][1].proof,rawFixture);assert.match(lock.requests[2][1].attemptId,/^[a-f0-9]{32}$/);assert(!JSON.stringify(lock.requests).includes(rawFixture));assert.equal(el['drive-file'].files.length,0);
 if(pages){assert(lock.shown());assert.equal(lock.local.getItem(STORAGE),'k'.repeat(43))}else assert.deepEqual(lock.navigations,['/']);
 // A disabled invalid file check is not an authentication busy state.
 // Switch directly back to owner password and only send the old routes.
 const owner=renderedLock(markup,script,pages);await owner.fire('drive-mode','click');owner.elements.email.value='Synthetic@Example.Test';await owner.fire('gate','submit');await owner.choose('key.txt',rawFixture);
 assert.equal(owner.elements.go.disabled,true);assert.equal(owner.elements['drive-mode'].disabled,false);await owner.fire('drive-mode','click');assert.equal(owner.elements.go.disabled,false);assert.equal(owner.elements.key.hidden,false);assert.equal(owner.focused(),'key');assert.equal(owner.elements['drive-file'].files.length,0);
 owner.elements.key.value='synthetic-owner-passphrase';await owner.fire('gate','submit');
 assert.equal(owner.elements['drive-picker'].hidden,true);assert.deepEqual(owner.requests.map(x=>x[0]),['/auth/drive-challenge','/auth/challenge','/auth/unlock']);assert(!JSON.stringify(owner.requests).includes('synthetic-owner-passphrase'));
 const canonical=renderedLock(markup,script,pages);await canonical.fire('drive-mode','click');canonical.elements.email.value='Synthetic@Example.Test';await canonical.fire('gate','submit');await canonical.choose('auth.subhajitkey',rawFixture);await canonical.fire('gate','submit');assert.equal(canonical.requests.length,2);assert.equal(canonical.requests[1][0],'/auth/drive-unlock');
}
console.log('PASS: hosted and generated lock entrypoints reject unknown/stale/legacy email challenges and gate local filename/size/content, preserve invalid selection, guide iOS rename, allow owner switching, retry lost transport with same attempt proof, and accept old/new valid files.');

assert(app.includes('Login security'));

// Public module shares the Pages origin: no auto sign-out or private fetch on
// bridge entry. A real click must confirm revocation, remove every remembered
// Console token from both stores, then navigate in the same tab. Synthetic
// fixtures intentionally exercise failure, malformed values and races.
function publicModuleHarness({bridge=true,localValue=null,tabValue=null,lockReply=null,denyStorage=false}={}){
 const requests=[],navigations=[],events={},elements={},removeCalls=[];
 let shown=false;
 const makeStore=(name,value)=>{const values=new Map(value===null?[]:[[STORAGE,value]]);return {
  getItem(k){if(denyStorage&&name==='local')throw Error('storage unavailable');return values.get(k)??null},setItem(k,v){values.set(k,v)},
  removeItem(k){removeCalls.push([name,k]);values.delete(k)}
 }};
 const local=makeStore('local',localValue),tabStorage=makeStore('tab',tabValue);
 const element=id=>elements[id]??=({hidden:false,required:false,value:'',disabled:false,textContent:'',events:{},setAttribute(k,v){this[k]=v},addEventListener(n,fn,opt){(this.events[n]??=[]).push({fn,capture:opt===true||opt?.capture===true})},focus(){},remove(){},content:{cloneNode(){return {}}}});
 const window={localStorage:local,sessionStorage:tabStorage,addEventListener(n,fn){events[n]=fn}};window.self=window;window.top=window;
 const ctx=vm.createContext({window,localStorage:local,sessionStorage:tabStorage,Headers,TextEncoder,URLSearchParams,Date,navigator:{onLine:true},setTimeout:()=>1,clearTimeout(){},document:{visibilityState:'visible',getElementById:element,querySelector:()=>element('title'),addEventListener(){},createElement:()=>({}),head:{append(){}},body:{replaceChildren(){shown=true},append(){}}},
  location:{pathname:'/',search:bridge?'?module=gng-house':'',replace(url){if(url==='https://bbgshah.github.io/birthday/'){assert.equal(local.getItem(STORAGE),null);assert.equal(tabStorage.getItem(STORAGE),null)}navigations.push(url)}},
  fetch:async(url,options)=>{const path=new URL(url,fixtureOrigin).pathname;requests.push({path,authorization:options.headers.get('Authorization'),credentials:options.credentials,referrerPolicy:options.referrerPolicy,redirect:options.redirect});
   assert(['/auth/remember','/auth/lock'].includes(path),'unexpected public bridge read '+path);
   if(path==='/auth/remember')return {ok:true,status:200,json:async()=>({ok:true})};
   return lockReply?lockReply({local,tabStorage,events,requests}):{ok:true,status:200,json:async()=>({ok:true})}},console});
 vm.runInContext(keyCode,ctx);
 async function submit(){for(const h of element('gate').events.submit||[])await h.fn({preventDefault(){}})}
 return {requests,navigations,removeCalls,events,local,tabStorage,elements,element,submit,window,shown:()=>shown};
}
const tokenA='a'.repeat(43),tokenB='b'.repeat(43),tokenC='c'.repeat(43),destination='https://bbgshah.github.io/birthday/';
const bridge=publicModuleHarness({localValue:tokenA,tabValue:tokenB});await wait();
assert.equal(bridge.requests.length,0);assert(!bridge.shown());assert.equal(bridge.local.getItem(STORAGE),tokenA);assert.equal(bridge.tabStorage.getItem(STORAGE),tokenB);
assert.equal(bridge.element('go').textContent,'Lock Pages Console & open');assert(bridge.element('message').textContent.includes('signs out any saved Pages Console session first'));
await bridge.submit();assert.deepEqual(bridge.navigations,[destination]);assert.deepEqual(bridge.requests.map(x=>[x.path,x.authorization]),[['/auth/lock','Bearer '+tokenA],['/auth/lock','Bearer '+tokenB]]);
assert.deepEqual(bridge.removeCalls,[['local',STORAGE],['tab',STORAGE]]);
for(const req of bridge.requests){assert.equal(req.credentials,'omit');assert.equal(req.referrerPolicy,'no-referrer');assert.equal(req.redirect,'error')}
assert(!bridge.navigations[0].includes('?')&&!bridge.navigations[0].includes('#'));assert(!JSON.stringify(bridge.navigations).includes(tokenA));
const returnAfterBridge=publicModuleHarness({bridge:false});await wait();assert(!returnAfterBridge.shown());assert.equal(returnAfterBridge.requests.length,0);
const malformed=publicModuleHarness({localValue:'invalid-local',tabValue:'invalid-tab'});await malformed.submit();assert.equal(malformed.requests.length,0);assert.deepEqual(malformed.navigations,[destination]);assert.equal(malformed.local.getItem(STORAGE),null);assert.equal(malformed.tabStorage.getItem(STORAGE),null);
const stale=publicModuleHarness({localValue:tokenA,tabValue:tokenA});await stale.submit();assert.equal(stale.requests.length,1);assert.deepEqual(stale.navigations,[destination]);
for(const lockReply of [()=>({ok:false,status:503}),()=>({ok:true,status:200,json:async()=>({ok:false})}),()=>({ok:true,status:200,json:async()=>{throw Error('bad response')}}),()=>{throw Error('transport reset')} ]){
 const blocked=publicModuleHarness({localValue:tokenA,tabValue:tokenB,lockReply});await blocked.submit();assert.equal(blocked.navigations.length,0);assert.equal(blocked.local.getItem(STORAGE),tokenA);assert.equal(blocked.tabStorage.getItem(STORAGE),tokenB);assert(blocked.element('message').textContent.includes('Public site not opened'));assert.equal(blocked.element('go').disabled,false);
}
const competing=publicModuleHarness({localValue:tokenA,lockReply:({local,events})=>{local.setItem(STORAGE,tokenC);events.storage({key:STORAGE,newValue:tokenC});return {ok:true,status:200,json:async()=>({ok:true})}}});await competing.submit();assert.equal(competing.navigations.length,0);assert.equal(competing.local.getItem(STORAGE),tokenC);assert(competing.element('message').textContent.includes('sign-in changed'));
const storageBlocked=publicModuleHarness({localValue:tokenA,denyStorage:true});await storageBlocked.submit();assert.equal(storageBlocked.requests.length,0);assert.equal(storageBlocked.navigations.length,0);assert(storageBlocked.element('message').textContent.includes('Public site not opened'));
const activePublic=publicModuleHarness({bridge:false,localValue:tokenA});await wait();assert(activePublic.shown());assert.equal(activePublic.requests[0].path,'/auth/remember');
activePublic.tabStorage.setItem(STORAGE,tokenB);await activePublic.window.studioOpenGngHouse();assert.deepEqual(activePublic.navigations,[destination]);assert.deepEqual(activePublic.requests.map(x=>x.path),['/auth/remember','/auth/lock','/auth/lock']);assert.equal(activePublic.local.getItem(STORAGE),null);assert.equal(activePublic.tabStorage.getItem(STORAGE),null);
console.log('PASS: explicit public module sign-out bridge; no pre-click restore/data reads; revoke and clear all current remembered tokens before same-tab navigation; malformed/stale tokens, failed sign-out, competing writes and storage denial fail safely; normal auth restoration remains.');
