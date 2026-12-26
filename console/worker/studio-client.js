// Authenticated Console browser code, emitted unchanged as /app.js.
import {mountStyles} from './style-library.js';
import styleCatalog from '../../codevideo/presets/index.json' with {type:'json'};
const previewCatalog={defaults:styleCatalog.defaults,entries:Object.fromEntries(Object.entries(styleCatalog.presets)
 .filter(([key])=>!styleCatalog.archived?.includes(key))
 .map(([key,v])=>[key,styleCatalog.previews?.[key]||{palette:v.tags}]))};
const client=`
const mountStyles = ${mountStyles.toString()};
const previewCatalog = ${JSON.stringify(previewCatalog)};
const $=s=>document.querySelector(s),esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const allowedUrl=v=>{try{let u=new URL(v);return u.protocol==='https:'&&['github.com','drive.google.com','colab.research.google.com','www.youtube.com','youtu.be'].includes(u.hostname)?u.href:'#'}catch{return '#'}};
const link=(url,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(allowedUrl(url))+'">'+esc(t)+'</a>';
let lastPoll=0,nextPoll=0,pollError=false,assignmentRunId="",assignmentStepId="",assignmentAgent="";
const POLL_MS=60000,LIVE_POLL_MS=30000,ERROR_POLL_MS=120000,NATIVE_POLL_MS=60000,INFRA_POLL_MS=300000;
let studioLocked=false,appOpen=true,consoleRouteEpoch=0,pushReady=null,pushConfig=null,pushConfigEpoch=0,pushConfigLoading=false;
function canPoll(){return appOpen&&!studioLocked&&navigator.onLine&&document.visibilityState==='visible'}
function pollDelay(){return pollError?ERROR_POLL_MS:(tab==='live'||(data?.requests||[]).some(x=>x.status==='pending'))?LIVE_POLL_MS:POLL_MS}
let accessMode='unknown';
let data=null,profile=localStorage.getItem('pidailey-profile')||'workspace',tab=(location.pathname==='/stats'||new URLSearchParams(location.search).get('view')==='cloudflare')?'cloudflare':'dashboard',runIndex=0,loading=false;
const fmt=t=>t?new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'Not synced';
const pill=(x,t)=>'<span class="pill '+(x==='done'||x==='approved'||x==='ok'||x==='pass'?'good':x==='claimed'||x==='pending'||x==='ready'||x==='warning'?'warn':x==='blocked'||x==='fail'||x==='error'?'bad':'')+'">'+esc(t||x)+'</span>';
const card=(title,html,span='span6')=>'<section class="card '+span+'"><h2>'+esc(title)+'</h2>'+html+'</section>';
const stat=(v,t)=>'<div class="stat"><strong>'+esc(v)+'</strong><span>'+esc(t)+'</span></div>';
function toast(m){const el=$('#toast');el.textContent=m;el.classList.remove('hidden');setTimeout(()=>el.classList.add('hidden'),4500)}
function activeRun(){return data?.workspace?.runs?.[runIndex]||null}
function updatePulse(){if(!appOpen)return;const status=$('#liveStatus'),tick=$('#liveClock'),next=$('#liveNext'),age=$('#syncFreshness');if(!status||!tick)return;const d=new Date();tick.textContent=d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'});const synced=data?.workspace?.syncedAt,mins=synced&&Number.isFinite(Date.parse(synced))?Math.max(0,Math.floor((Date.now()-Date.parse(synced))/60000)):null;const state=!navigator.onLine?['Offline','warm']:loading?['Checking','warm']:pollError?['Connection issue','bad']:!lastPoll?['Connecting','warm']:document.visibilityState==='hidden'?['Paused','warm']:Date.now()-lastPoll>2*pollDelay()?['Stale read','warm']:mins===null?['Awaiting sync','warm']:mins>35?['Source stale','warm']:['Live','good'];status.textContent=state[0];status.className='live-dot '+state[1];if(next)next.textContent=loading?'Checking…':document.visibilityState==='hidden'?'Paused while hidden':lastPoll?'Next read '+Math.max(0,Math.ceil((nextPoll-Date.now())/1000))+'s':'Waiting';if(age){age.textContent=mins===null?'Not synced':mins===0?'Synced just now':'Source '+mins+'m ago';age.classList.toggle('stale-text',mins!==null&&mins>35)}}
function discardDashboard(message,locked=false){
 data=null;runIndex=0;selectedNode=null;lastPoll=0;
 clearPrivateDesk();if(locked){studioLocked=true;accessMode='unknown'}else{accessMode='drive';if(!['cloudflare','api'].includes(tab))tab='dashboard'}
 $('#profiles').textContent='';$('#runSelect').textContent='';$('#runSelect').classList.add('hidden');
 $('#heading').textContent=locked?'Studio locked':'Drive access paused';$('#body').innerHTML='<section class="card span12"><h2>'+esc(message)+'</h2><p class="meta">'+(locked?'Sign in again to continue.':'Access resumes automatically after the next successful connection check.')+'</p></section>';
 document.querySelectorAll('[data-tab]').forEach(el=>{el.hidden=locked||!workflowTabs.includes(el.dataset.tab)});if(typeof updateSectionGroups==='function')updateSectionGroups();if(typeof setSectionMenu==='function')setSectionMenu(false);
}
async function refresh(){if(loading||!canPoll()){updatePulse();return}loading=true;let requested=profile,routeEpoch=consoleRouteEpoch;$('#refresh').disabled=true;updatePulse();try{let {response:r,body:fresh}=await savedGet('/api/dashboard?profile='+encodeURIComponent(requested),true);if(!r.ok){
 if(studioLocked||!appOpen||!canPoll()||routeEpoch!==consoleRouteEpoch||profile!==requested)return;
 if(r.status===401||r.status===403){discardDashboard('Your session is no longer authorized.',true);location.replace(location.pathname+location.search);return}
 if(r.status===503){const reason=fresh;if(studioLocked||!appOpen||!canPoll()||routeEpoch!==consoleRouteEpoch||profile!==requested)return;if(reason?.code==='drive_roster_stale'){discardDashboard('Drive connection verification is temporarily unavailable.');throw Error('Drive access paused until the next successful sync.')}}
 throw Error('Dashboard unavailable ('+r.status+')')
 }if(studioLocked||!appOpen||!canPoll()||routeEpoch!==consoleRouteEpoch||profile!==requested)return;if(!['full','read_only','none'].includes(fresh?.role)||fresh?.access==='drive'&&(typeof fresh.actorProfile!=='string'||fresh.role!=='full'&&fresh.account!==fresh.actorProfile)){discardDashboard('Console authorization is temporarily unavailable.');throw Error('Invalid capability projection')}const prevId=activeRun()?.run,changed=JSON.stringify(data)!==JSON.stringify(fresh);profile=fresh.account;localStorage.setItem('pidailey-profile',profile);let oldIDs=new Set(data?.account===requested?(data.events||[]).map(e=>e.id):[]),newEvents=data?.account===requested?(fresh.events||[]).filter(e=>!oldIDs.has(e.id)):[];const previousMonitor=monitorRole(),previousAccess=accessMode,previousActor=data?.actorProfile;data=fresh;accessMode=fresh.access==='drive'?'drive':'owner';const permissionChanged=previousAccess!==accessMode||previousMonitor!==monitorRole()||previousActor!==fresh.actorProfile;if(permissionChanged){clearPrivateDesk();runIndex=0;selectedNode=null;assignmentRunId='';assignmentStepId='';assignmentAgent='';draftRefreshPending=false}if(!viewAllowed(tab))tab='dashboard';lastPoll=Date.now();pollError=false;const found=(data.workspace?.runs||[]).findIndex(r=>r.run===prevId);if(!permissionChanged&&found>=0)runIndex=found;else if(runIndex>=(data.workspace?.runs||[]).length)runIndex=0;if(technicalWrite())ensurePushConfig();if(changed||permissionChanged){if(!permissionChanged&&draftUserEditing())draftRefreshPending=true;else render()}if(!permissionChanged&&newEvents.length){toast(newEvents[0].title+' · '+newEvents[0].detail);}}catch(e){if(appOpen&&routeEpoch===consoleRouteEpoch&&canPoll()){if(technicalWrite()){clearPrivateDesk();data=null;runIndex=0;selectedNode=null;$('#profiles').textContent='';$('#runSelect').textContent='';$('#runSelect').classList.add('hidden');$('#body').innerHTML='<section class="card span12"><h2>Access check unavailable</h2><p class="meta">Privileged data is hidden until the next successful authorization check.</p></section>';document.querySelectorAll('[data-tab]').forEach(el=>el.hidden=!workflowTabs.includes(el.dataset.tab));if(typeof updateSectionGroups==='function')updateSectionGroups()}pollError=true;$('#sync').textContent='Refresh failed · '+e.message;toast(e.message)}}finally{loading=false;nextPoll=Date.now()+pollDelay();$('#refresh').disabled=false;updatePulse();if((profile!==requested||routeEpoch!==consoleRouteEpoch)&&canPoll())refresh()}}
function switchProfile(id){if(!technicalWrite()||!data?.profiles?.some(p=>p.id===id)||id===profile)return;clearPrivateDesk();consoleRouteEpoch++;profile=id;localStorage.setItem('pidailey-profile',profile);data=null;$('#body').innerHTML='<section class="card span12"><h2>Switching Drive profile…</h2><p class="meta">Loading only the selected account.</p></section>';refresh()}

async function request(kind,value,target=activeRun(),label=''){if(!technicalWrite()){if(kind==='refresh')return refresh();toast('Full access is required for changes.');return}if(kind==='refresh')return sourceSync('all');const s=target;if(!s&&kind!=='refresh')return;let title=label|| (kind==='render_backend'?'Choose '+(value==='colab'?'Google Colab':'Internal Hardware'):kind==='reassign'?'Reassign '+value:kind==='recovery_review'?'Request recovery review: '+value:'Request a fresh connector sync');if(!confirm(title+'? This records a request at the current revision. It will not publish any video.'))return;const start=telemetryEpoch,actor=data?.actorProfile,targetProfile=profile,owns=()=>technicalWrite()&&canPoll()&&telemetryEpoch===start&&data?.actorProfile===actor&&profile===targetProfile;try{let r=await fetch('/api/request',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind,value,profile,run:s?.run,revision:s?.revision,confirmed:true})});let j=await r.json();if(!owns())return;if(!r.ok)throw Error(j.error||'Request failed');toast(j.message);await refresh()}catch(e){if(owns())toast(e.message)}}
function requests(){const q=data?.requests||[];return q.length?q.map(x=>'<div class="task"><div class="row"><strong>'+esc(x.kind.replaceAll('_',' '))+'</strong>'+pill(x.status)+'</div><div class="meta">'+esc(x.value)+' · '+fmt(x.created)+'</div>'+(x.result?'<p>'+esc(x.result)+'</p>':'')+'</div>').join(''):'<div class="empty">No requests for this Drive user.</div>'}
let selectedNode=null,flowMode=localStorage.getItem('pidailey-flow-mode')==='list'?'list':'graph';
const statusLabel=x=>x.state==='done'?'Complete':x.state==='skipped'?'Skipped':x.state==='claimed'?'In progress':x.state==='blocked'?'Blocked':x.state==='ready'?'Ready':'Pending';
function chosenStep(s){if(!s)return null;const selected=s.view.steps.find(x=>x.id===selectedNode);return selected||s.view.next||s.view.steps.at(-1)}
function nodeClass(x,n){return x.ready===true?'ready':x.state==='pending'&&x.id===n?.id&&x.ready===undefined?'ready':x.state}
function pipeline(s){const v=s.view,n=v.next,sel=chosenStep(s);return '<section class="canvas"><header class="canvas-head"><h2>Workflow · '+esc(v.total)+' nodes</h2><div class="segmented" aria-label="Pipeline view"><button data-flow="graph" class="'+(flowMode==='graph'?'active':'')+'">Graph</button><button data-flow="list" class="'+(flowMode==='list'?'active':'')+'">List</button></div></header>'+
(flowMode==='graph'?'<div class="graph-stage" id="graphStage"><svg class="wire-svg" id="wires" aria-hidden="true"></svg><div class="graph-grid" id="graphGrid">'+v.steps.map((x,i)=>{const st=nodeClass(x,n);return '<button class="node '+esc(st)+(x.id===sel?.id?' selected':'')+'" data-node="'+esc(x.id)+'" aria-pressed="'+(x.id===sel?.id)+'" aria-label="'+esc(x.label+' · '+x.agent+' · '+statusLabel({...x,state:st}))+'"><div class="node-head"><span class="node-num">'+esc(x.id.split('-')[0])+'</span><span class="node-name">'+esc(x.label)+'</span></div><div class="node-body"><span class="node-agent">'+esc(x.agent)+'</span><span class="node-status"><i class="dot"></i>'+esc(statusLabel({...x,state:st}))+'</span>'+(x.note?'<span class="node-note" title="'+esc(x.note)+'">'+esc(x.note)+'</span>':'')+'</div></button>'}).join('')+'</div></div>':'<div class="flowlist">'+v.steps.map(x=>'<button data-node="'+esc(x.id)+'" class="'+(x.id===sel?.id?'selected':'')+'"><span class="num">'+esc(x.id.split('-')[0])+'</span><span><strong>'+esc(x.label)+'</strong><br><span class="small">'+esc(x.agent)+'</span></span>'+pill(nodeClass(x,n),statusLabel({...x,state:nodeClass(x,n)}))+'</button>').join('')+'</div>')+
'<footer class="canvas-foot"><div class="legend"><span><i class="dot done"></i> Done</span><span><i class="dot claimed"></i> Ready / busy</span><span><i class="dot"></i> Pending</span><span><i class="dot blocked"></i> Blocked</span></div><span>Tap a node for details</span></footer></section>'}
function drawGraph(){const stage=$('#graphStage'),grid=$('#graphGrid'),svg=$('#wires');if(!stage||!grid||!svg)return;const nodes=[...grid.querySelectorAll('[data-node]')];if(!nodes.length)return;let width=grid.clientWidth,cols=width>=780?4:width>=500?3:width>=285?2:1;grid.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';nodes.forEach((el,i)=>{const row=Math.floor(i/cols),left=i%cols,col=row%2?cols-left:left+1;el.style.gridRow=String(row+1);el.style.gridColumn=String(col)});let b=stage.getBoundingClientRect(),out='';const map=new Map(nodes.map((node,i)=>[node.dataset.node,i])),dep=graphDependencies(activeRun()),edges=Object.entries(dep).flatMap(([target,parents])=>(parents||[]).map(parent=>[map.get(parent),map.get(target)])).filter(([a,c])=>Number.isInteger(a)&&Number.isInteger(c));for(let [j,i] of edges){let a=nodes[j].getBoundingClientRect(),c=nodes[i].getBoundingClientRect(),x1,y1,x2,y2,d;let same=Math.abs(a.top-c.top)<8;if(same){const forward=c.left>a.left;x1=(forward?a.right:a.left)-b.left;y1=a.top+a.height*.59-b.top;x2=(forward?c.left:c.right)-b.left;y2=c.top+c.height*.59-b.top;let mid=(x1+x2)/2;d='M '+x1+' '+y1+' C '+mid+' '+y1+', '+mid+' '+y2+', '+x2+' '+y2}else{x1=a.left+a.width/2-b.left;y1=a.bottom-b.top;x2=c.left+c.width/2-b.left;y2=c.top-b.top;let mid=(y1+y2)/2;d='M '+x1+' '+y1+' C '+x1+' '+mid+', '+x2+' '+mid+', '+x2+' '+y2}let color=nodes[i].classList.contains('done')?'#dddddd':nodes[i].classList.contains('ready')||nodes[i].classList.contains('claimed')?'#999999':'#666666';out+='<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round"/><circle cx="'+x1+'" cy="'+y1+'" r="3" fill="'+color+'"/><circle cx="'+x2+'" cy="'+y2+'" r="3" fill="'+color+'"/>'}svg.innerHTML=out}
function inspector(s){const n=chosenStep(s),v=s.view,up=v.next,st=n?nodeClass(n,up):'pending';const approvals=Object.entries(s.approvals||{}).map(([k,val])=>'<div class="row"><span class="meta">'+esc(k[0].toUpperCase()+k.slice(1))+'</span>'+pill(val)+'</div>').join('');
const artifacts=(s.artifacts||[]).map(a=>'<div class="task"><div class="row"><strong>'+esc(a.type.replaceAll('_',' '))+'</strong>'+pill(a.verified?'ok':'pending',a.verified?'Verified':'Pending')+'</div>'+((a.location||'').startsWith('https://')?link(a.location,a.file||'Open artifact'):'<span class="source">'+esc(a.file||a.location)+'</span>')+'</div>').join('');
return '<aside class="inspector"><div class="inspect-panel"><div class="inspect-head row">Node inspector<button class="mobile-back" id="backGraph" aria-label="Return to workflow graph">Back to graph</button></div><div class="inspect-content">'+(n?'<div class="section mono">'+esc(n.id)+'</div><h3>'+esc(n.label)+'</h3><div class="row"><span class="meta">Agent</span><strong>'+esc(n.agent)+'</strong></div><div class="row"><span class="meta">State</span>'+pill(st==='ready'?'pending':st,statusLabel({...n,state:st}))+'</div>'+(n.updated?'<div class="row"><span class="meta">Updated</span><span class="small">'+fmt(n.updated)+'</span></div>':'')+(n.note?'<p class="notice inspect-note">'+esc(n.note)+'</p>':'')+(Array.isArray(n.deps)?'<p class="small">Dependencies: '+esc(n.deps.join(', ')||'None')+'</p>':'')+(n.unmet?.length?'<p class="small">Waiting on '+esc(n.unmet.join(', '))+'</p>':'')+(n.gateWaiting?'<p class="small">Approval gate: '+esc(n.gate)+'</p>':'')+(n.id===up?.id&&v.waiting?'<p class="notice">'+esc(v.waiting)+'</p>':'')+(n.state==='done'?'<div class="details">'+link('https://github.com/pidailey/videoworkflow/blob/main/runs/'+encodeURIComponent(s.run)+'/'+encodeURIComponent(n.id)+'.md','Open step report')+'</div>':''):'<div class="empty">Select a workflow node.</div>')+'</div></div><div class="inspect-panel"><div class="inspect-head">Run controls</div><div class="inspect-content">'+approvals+'<p class="small">Upload requires explicit approval.</p><details class="details"><summary>Artifacts ('+((s.artifacts||[]).length)+')</summary>'+(artifacts||'<div class="empty">None registered.</div>')+'</details></div></div></aside>'}
function current(){const s=activeRun(),w=data?.workspace;if(!w)return card('Awaiting first sync','<p class="meta">No workflow data synced yet.</p><button data-kind="refresh" data-value="">Request sync</button>','span12');if(!s)return card('No active runs','<p class="meta">Start a new run with Gemini or Muse. It will appear here after sync.</p>','span12');const v=s.view,n=v.next,waiting=v.waiting;
let out='<section class="runbar"><div><div class="section">ACTIVE RUN · '+esc(s.format?.toUpperCase())+'</div><h2>'+esc(s.topic||s.run)+'</h2><div class="runmeta"><span class="mono">rev '+esc(s.revision)+'</span><span>·</span><span>'+esc(s.render_backend==='colab'?'Google Colab':s.render_backend==='internal'?'Internal hardware':'Render not selected')+'</span><span>·</span>'+link('https://github.com/pidailey/videoworkflow/tree/main/runs/'+encodeURIComponent(s.run),'Run files')+'</div></div><div class="runstats"><div class="row"><strong>'+v.percent+'%</strong><span class="meta">'+v.done+'/'+v.total+'</span></div><div class="progress" role="progressbar" aria-valuenow="'+v.percent+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+v.percent+'%"></span></div><span class="small">Steps resolved</span></div></section>';
out+='<section class="nextbar'+(waiting?' alert':'')+'"><div><span class="small">'+(waiting?'ACTION REQUIRED':n?'NEXT / WAITING':'STATUS')+'</span><div><strong>'+esc(n?n.agent+' · '+n.label:'Run complete')+'</strong>'+(waiting?'<span class="small"> · '+esc(waiting)+'</span>':'')+'</div></div>'+(waiting==='Choose rendering backend'?'<div class="button-row"><button class="primary" data-kind="render_backend" data-value="internal">Internal hardware</button><button data-kind="render_backend" data-value="colab">Colab</button></div>':pill(n?.state||'done',n?.state==='claimed'?'In progress':n?.ready?'Ready':n?'Waiting':'Complete'))+'</section>';
return out+pipeline(s)+inspector(s)}
function handoffs(){
 const activeIds=new Set((data?.workspace?.runs||[]).map(r=>r.run)),all=data?.events||[],q=all.filter(x=>activeIds.has(x.run)),old=data?.historicalEvents||all.filter(x=>!activeIds.has(x.run));
 const row=x=>'<div class="task"><div class="row"><strong>'+esc(x.title)+'</strong><span class="small">'+fmt(x.created)+'</span></div><p>'+esc(x.detail)+'</p><span class="source">'+esc(x.run)+' · rev '+esc(x.revision)+'</span></div>';
 return card('Active run handoffs','<p class="meta">Deduplicated by run revision and step, from verified sync. Push notices are not agent-presence indicators.</p>'+(q.length?q.map(row).join(''):'<div class="empty">No active-run handoffs.</div>')+'<div class="button-row"><button data-kind="refresh" data-value="">Request fresh sync</button><button id="enableNotifications">Enable push</button><button id="testNotifications">Send test</button><button id="disableNotifications">Disable</button></div><p class="small">On iPhone, install Studio to your Home Screen before enabling push.</p>','span8')+card('Requests',requests(),'span4')+card('Historical handoffs · not active',old.length?old.map(row).join(''):'<div class="empty">No historical handoff events returned.</div>','span12')
}
function ongoingRuns(){return (data?.workspace?.runs||[]).filter(r=>r.view&&r.view.done<r.view.total)}
const COVER={'06-art':['Claude','Muse'],'08-motion':['Claude','Muse'],'12-upload':['Claude','ChatGPT']};
const canon=a=>String(a||'').toLowerCase().includes('muse')?'Muse':a;
function assignmentModel(){const runs=ongoingRuns();let run=runs.find(r=>r.run===assignmentRunId)||runs.find(r=>r.run===activeRun()?.run)||runs[0]||null;assignmentRunId=run?.run||'';const steps=(run?.view?.steps||[]).filter(x=>x.state==='pending'&&COVER[x.id]?.some(a=>a!==canon(x.agent)));let step=steps.find(x=>x.id===assignmentStepId)||steps[0]||null;assignmentStepId=step?.id||'';let agents=(COVER[step?.id]||[]).filter(a=>a!==canon(step?.agent));if(!agents.includes(assignmentAgent))assignmentAgent=agents[0]||'';return {runs,run,steps,step,agents}}
function assignments(){const m=assignmentModel(),{runs,run,steps,step,agents}=m;return card('Task reassignment','<p class="meta">Choose an ongoing run, a pending task, and its replacement agent. The controller restricts replacements to approved cover roles. Completed or claimed tasks cannot be reassigned.</p><div class="assignment-flow"><div class="field"><label for="assignRun">01 · Ongoing run</label><select id="assignRun" '+(!runs.length?'disabled':'')+'>'+ (runs.length?runs.map(r=>'<option value="'+esc(r.run)+'" '+(r.run===assignmentRunId?'selected':'')+'>'+esc(r.topic||r.run)+' · '+esc(r.view.done)+'/'+esc(r.view.total)+'</option>').join(''):'<option>No ongoing runs</option>')+'</select></div><div class="field"><label for="assignTask">02 · Task to replace</label><select id="assignTask" '+(!steps.length?'disabled':'')+'>'+ (steps.length?steps.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===assignmentStepId?'selected':'')+'>'+esc(x.label)+' · '+esc(x.agent)+'</option>').join(''):'<option>No eligible pending tasks</option>')+'</select></div><div class="field"><label for="assignAgent">03 · Replacement agent</label><select id="assignAgent" '+(!agents.length?'disabled':'')+'>'+ (agents.length?agents.map(a=>'<option '+(a===assignmentAgent?'selected':'')+' value="'+esc(a)+'">'+esc(a)+'</option>').join(''):'<option>No replacement available</option>')+'</select></div></div>'+(step?'<div class="assignment-review"><div class="row"><span class="meta">Current agent</span><strong>'+esc(step.agent)+'</strong></div><div class="row"><span class="meta">Replace with</span><strong>'+esc(assignmentAgent)+'</strong></div><div class="row"><span class="meta">Revision guard</span><span class="mono">'+esc(run.revision)+'</span></div></div>':'<p class="notice">No eligible task for this run. Approved covers: Art (Muse/Claude), Motion (Muse/Claude), Upload (ChatGPT/Claude).</p>')+'<button class="primary" id="reassignButton" '+(!step||!assignmentAgent?'disabled':'')+'>Request reassignment</button><p class="small">A request applies to this run only. The coordinator verifies GitHub before changing the assignment.</p>','span8')+card('Request queue',requests(),'span4')}
function recovery(){const s=activeRun(),v=s?.view;const alerts=[...(v?.stale||[]).map(x=>({t:'Stale claim: '+x.label,d:x.agent+' · more than 6 hours',v:'stale_claim'})),...(v?.steps||[]).filter(x=>x.state==='blocked').map(x=>({t:'Blocked: '+x.label,d:x.note||'No reason recorded',v:'blocked'}))];if(data?.workspace?.analytics?.status==='quota_exceeded'||data?.workspace?.analytics?.dataApiStatus==='quota_exceeded')alerts.push({t:'YouTube quota exhausted',d:'Analytics and upload may be unavailable. Do not retry uploads blindly.',v:'quota'});return card('Recovery center',alerts.length?alerts.map(x=>'<div class="task"><strong>'+esc(x.t)+'</strong><p class="meta">'+esc(x.d)+'</p><button data-kind="recovery_review" data-value="'+esc(x.v)+'">Request review</button></div>').join(''):'<div class="ok">No blocked steps or stale claims detected.</div>','span8')+card('Safe recovery','<p class="meta">Preserve completed work. Rerender invalidates steps 09–12 only.</p><button data-kind="recovery_review" data-value="rerender">Review rerender</button><div class="rule"></div><button data-tab="assignments">Open task reassignment</button><div class="rule"></div>'+requests(),'span4')}
function live(){const rs=ongoingRuns(),events=data?.events||[],pending=(data?.requests||[]).filter(x=>x.status==='pending'),busy=rs.flatMap(r=>r.view.steps).filter(x=>x.state==='claimed').length,blocked=rs.flatMap(r=>r.view.steps).filter(x=>x.state==='blocked').length;return card('Production now','<div class="stat-grid">'+stat(rs.length,'Ongoing runs')+stat(busy,'In progress')+stat(blocked,'Blocked')+stat(pending.length,'Queued requests')+'</div><p class="meta">The live view checks the private backend regularly while visible. GitHub pushes trigger verified run updates; Drive and agent requests reconcile every 30 minutes.</p><button data-kind="refresh" data-value="">Request source sync</button>','span12')+card('Ongoing runs',rs.length?rs.map(r=>'<div class="task"><div class="row"><strong>'+esc(r.topic||r.run)+'</strong>'+pill(r.view.waiting?'pending':r.view.next?.state||'done',r.view.waiting?'Needs choice':r.view.percent+'%')+'</div><div class="progress"><span style="width:'+r.view.percent+'%"></span></div><p class="meta">'+esc(r.view.next?r.view.next.agent+' · '+r.view.next.label:'Complete')+' · rev '+esc(r.revision)+'</p><button data-open-run="'+esc(r.run)+'">Open pipeline</button></div>').join(''):'<div class="empty">No ongoing runs.</div>','span8')+card('Recent activity',events.length?events.slice(0,6).map(e=>'<div class="task"><div class="row"><strong>'+esc(e.title)+'</strong><span class="small">'+fmt(e.created)+'</span></div><div class="meta">'+esc(e.detail)+'</div></div>').join(''):'<div class="empty">Waiting for activity.</div>','span4')}

function qa(){const s=activeRun(),q=data?.workspace?.qa?.[s?.run];if(!q)return card('QA scorecard','<div class="empty">No current report synced. No scores are invented.</div>','span12');const checks=q.checks||[],known=checks.filter(x=>x.status==='pass'||x.status==='fail'),passes=known.filter(x=>x.status==='pass').length;const count=known.length;return card('Quality scorecard','<p class="meta">Derived from current report evidence, not a new video inspection.</p><div class="stat-grid">'+stat(count?Math.round(passes/count*100)+'%':'—','Checked items passed')+stat(count+'/'+checks.length,'Coverage')+stat(q.duration??'—','Render duration (s)')+stat(q.lufs??'—','Integrated LUFS')+stat(q.hook??'—','Hook /100 (heuristic)')+stat(q.critic??'—','Critic /100 (heuristic)')+'</div><div class="rule"></div>'+checks.map(c=>'<div class="task"><div class="row"><strong>'+esc(c.name)+'</strong>'+pill(c.status,c.status==='unknown'?'Not checked':c.status)+'</div><p class="meta">'+esc(c.detail||'')+'</p></div>').join(''),'span8')+card('Evidence and gaps','<p>'+esc(q.verdict||'Not reported')+'</p><div class="notice">'+esc(q.gaps||'No gaps reported; independent QC still required.')+'</div>'+link('https://github.com/pidailey/videoworkflow/blob/main/runs/'+encodeURIComponent(s.run)+'/09-render-qa.md','Render QA report')+'<p class="small">Final QC status: '+esc(s.steps?.['11-quality-check']?.state||'not reported')+'</p>','span4')}
function analytics(){let a=data?.workspace?.analytics||{},vs=a.videos||[];return card('Channel analytics','<div class="row"><strong>'+esc(a.channel||'Pivozap')+'</strong>'+pill(a.status==='ok'?'ok':'warning',a.status==='ok'?'Connected':a.status||'Not available')+'</div><p class="meta">Last attempt '+fmt(a.checkedAt)+'</p>'+(a.status!=='ok'?'<div class="notice">'+esc(a.message||'Analytics not available. Missing metrics stay blank.')+'</div>':'')+'<div class="stat-grid">'+stat(a.views??'—','Views')+stat(a.subscribersGained??'—','Subscribers gained')+stat(a.avgViewPercentage!=null?a.avgViewPercentage+'%':'—','Avg viewed')+'</div><div class="rule"></div>'+(vs.length?vs.map(v=>'<div class="task"><strong>'+esc(v.title||v.id)+'</strong><div class="meta">'+esc(v.views??'—')+' views · '+esc(v.avgViewPercentage??'—')+'% avg viewed · '+esc(v.swipeAway??'—')+'% swipe away</div></div>').join(''):'<div class="empty">No verified video-level metrics available yet.</div>'),'span8')+card('Feedback loop','<p class="meta">Verified metrics feed future hook and script decisions. Missing or quota-blocked metrics never become fake scores.</p>'+(a.insights?.length?a.insights.map(i=>'<div class="task">'+esc(i)+'</div>').join(''):'<div class="empty">Waiting for actual published-video performance.</div>')+'<div class="rule"></div><h2>Saved metrics history</h2>'+((data?.history||[]).length?(data.history||[]).slice(0,8).map(x=>'<div class="task">'+esc(x.date||fmt(x.syncedAt))+' · '+esc(x.views??'—')+' views</div>').join(''):'<div class="empty">No successful analytics snapshots yet.</div>')+'<button data-kind="refresh" data-value="">Request sync</button>','span4')}
let infra=null,infraLoading=false,infraError='',lastInfraPoll=0,infraReadAt=null,infraNotice='',infraEpoch=0;
let gatewayStatus=null,gatewayBusy=false,gatewayEpoch=0,gatewayMessage='',gatewayDraftProvider=null;
let discordIdentity=null,discordIdentityBusy=false,discordIdentityEpoch=0;
let discordNotice=null,discordNoticeBusy=false,discordNoticeEpoch=0,discordNoticeMessage='',discordSetupCode=null,discordDraftEnabled=false,discordDraftCategories=[];
const discordCategoryLabels={run_connected:'Run connected',stage_completed:'Stage completed',handoff:'Handoff ready',approval_waiting:'Approval awaiting review',workflow_complete:'Workflow completed'};
// A stalled mobile fetch or response body must not indefinitely retain
// loading state or a Full user's last privileged view. Only saved GETs use
// this deadline; mutating requests and the established polling cadence do not.
async function savedGet(path,readUnavailableBody=false){
 const controller=new AbortController();let timer;
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{reject(Error('Saved data request timed out.'));controller.abort()},15000)});
 const read=(async()=>{const response=await fetch(path,{cache:'no-store',signal:controller.signal});let body=null;
  if(response.ok)body=await response.json();
  else if(readUnavailableBody&&response.status===503){try{body=await response.json()}catch{}}
  return {response,body}
 })();
 try{return await Promise.race([read,deadline])}finally{clearTimeout(timer)}
}
let nativeSources=null,nativeBusy=false,nativeTimer=null,nativeLoading=false,lastNativePoll=0,telemetryEpoch=0;
function monitorRole(){const role=typeof data!=='undefined'?data?.role:null;return ['full','read_only','none'].includes(role)&&['owner','drive'].includes(accessMode)&&!(accessMode==='drive'&&(data?.access!=='drive'||data?.roster?.accessState==='paused'))&&!(accessMode==='owner'&&data?.access==='drive')?role:'none'}
function monitorAccess(){return monitorRole()!=='none'}
function technicalRead(){return monitorAccess()}
function technicalWrite(){return monitorRole()==='full'}
const workflowTabs=['dashboard','live','handoffs','assignments','recovery','qa','agents','review'];
function viewAllowed(name){return workflowTabs.includes(name)||monitorAccess()&&['analytics','cloudflare','api','users'].includes(name)}

function technicalAccounts(){if(technicalWrite())return data?.profiles||[];if(!technicalRead())return [];const rows=new Map((monitorPermissions||[]).map(x=>[x.profile,{id:x.profile,label:x.label||'Registered Drive account',accessKeyRegistered:false,status:'Registered'}]));for(const k of (typeof rotationStatus!=='undefined'?rotationStatus?.accounts||[]:[])){const old=rows.get(k.profile)||{};rows.set(k.profile,{...old,id:k.profile,label:k.label||old.label||'Connected Drive account',accessKeyRegistered:k.status==='registered',status:k.status||'Unknown'})}return [...rows.values()]}
function technicalLabel(id){return technicalAccounts().find(x=>x.id===id)?.label||rotationStatus?.accounts?.find(x=>x.profile===id)?.label||'Connected Drive profile'}
function monitorNativeAccess(){return monitorAccess()}
function clearDeniedTelemetry(){clearProviderTelemetry();lastInfraPoll=Date.now();lastNativePoll=Date.now();infraError='Monitor authorization temporarily unavailable. Sign in or refresh access.';if(['cloudflare','api'].includes(tab))render()}
function monitorPermissionFailure(status){return [401,403,503].includes(status)}
const stepUpPaths=new Set(['/api/monitor-permissions','/api/drive-key/lifecycle','/api/drive-key/rotate','/api/security/revoke','/api/security/recover-owner','/api/discord/notifications/register','/api/discord/notifications/code','/api/discord/notifications/config','/api/discord/notifications/delete','/api/ai-gateway']);
let stepUpCancel=null,stepUpBusy=false;
function cancelStepUp(){if(stepUpCancel)stepUpCancel()}
function localProofDialog(master=false){
 return new Promise(resolve=>{
  if(stepUpCancel){resolve(null);return}
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Confirm current authentication');
  dialog.innerHTML='<form method="dialog"><h3>Confirm current authentication</h3><p class="meta">'+(master?'Enter the current master key. It stays on this device.':'Choose your current private Drive key file. Only a derived proof is sent.')+'</p>'+(master?'<label>Current master key<input type="password" autocomplete="off" id="stepup-key"></label>':'<label>Private Drive key<input type="file" accept=".subhajitkey" id="stepup-key"></label>')+'<p role="status" id="stepup-error"></p><div class="row"><button type="button" id="stepup-cancel">Cancel</button><button type="submit">Confirm authentication</button></div></form>';
  const input=dialog.querySelector('#stepup-key'),error=dialog.querySelector('#stepup-error');let finished=false,busy=false;
  const done=key=>{if(finished)return;finished=true;stepUpCancel=null;input.value='';dialog.close();dialog.remove();resolve(key)};
  stepUpCancel=()=>done(null);dialog.querySelector('#stepup-cancel').addEventListener('click',stepUpCancel);dialog.addEventListener('cancel',e=>{e.preventDefault();done(null)});
  dialog.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();if(busy||finished)return;busy=true;try{if(!canPoll()||!technicalWrite())throw Error('Access changed.');let key;if(master){key=input.value;if(!key||key.length>512)throw Error('Enter the current master key.')}else{const f=input.files?.[0];if(!f||typeof f.name!=='string'||!/^[a-zA-Z0-9._() -]+[.]subhajitkey$/i.test(f.name)||!Number.isInteger(f.size)||f.size<43||f.size>512)throw Error('Select the genuine auth.subhajitkey file (43–512 bytes).');key=(await f.text()).trim();if(!/^[A-Za-z0-9_-]{43}$/.test(key))throw Error('Invalid Drive key file.')}if(finished)return;done(key)}catch(e){if(!finished)error.textContent=e.message}finally{busy=false}});
  document.body.append(dialog);try{dialog.showModal();input.focus()}catch{dialog.remove();stepUpCancel=null;resolve(null)}
 })
}
const toHex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const toBase64Url=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
async function deriveConsoleProof(key,salt){
 const enc=new TextEncoder(),raw=await crypto.subtle.importKey('raw',enc.encode(key),'PBKDF2',false,['deriveBits']);return toBase64Url(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('Pidailey Studio key v1:'+salt),iterations:600000},raw,256))
}
async function securityPost(path,body){
 if(!technicalWrite()||!canPoll())throw Error('Full access is required.');
 const raw=JSON.stringify(body),headers={'content-type':'application/json'},epoch=telemetryEpoch,mode=accessMode,actor=data?.actorProfile,owns=()=>technicalWrite()&&canPoll()&&epoch===telemetryEpoch&&accessMode===mode&&data?.actorProfile===actor;
 if(mode!=='drive'||!stepUpPaths.has(path))return fetch(path,{method:'POST',headers,body:raw,cache:'no-store'});
 if(stepUpBusy)throw Error('Another security confirmation is active.');stepUpBusy=true;
 let key,proof;
 try{
  key=await localProofDialog(false);if(!key||!owns())throw Error('Authentication cancelled or access changed.');
  const payloadHash=toHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)));
  if(!owns())throw Error('Access changed.');
  const response=await fetch('/api/security/step-up/challenge',{method:'POST',headers,body:JSON.stringify({action:path,payloadHash}),cache:'no-store'}),challenge=await response.json();
  if(!response.ok||!/^[A-Za-z0-9_-]{43}$/.test(challenge?.challenge||'')||!/^[a-f0-9]{64}$/.test(challenge?.salt||'')||!Number.isFinite(Date.parse(challenge.expiresAt))||Date.parse(challenge.expiresAt)<=Date.now()||!owns())throw Error('Authentication challenge unavailable. Recheck access.');
  proof=await deriveConsoleProof(key,challenge.salt);key=undefined;if(!owns()||Date.parse(challenge.expiresAt)<=Date.now())throw Error('Authentication expired or access changed.');
  return await fetch(path,{method:'POST',headers:{...headers,'X-Console-Step-Up':challenge.challenge,'X-Console-Step-Up-Proof':proof},body:raw,cache:'no-store'});
 }finally{key=undefined;proof=undefined;stepUpBusy=false}
}


// Identity is private; numerical observations may remain cached while access
// is rechecked. Invalidate only this reader, not unrelated native sync work.
function redactInfraIdentity(){
 if(!infra)return false;
 // The safe numeric observation is usable at Read-only. Strip only private
 // identities, never infer a connection from old ordinal aliases.
 let changed=Object.hasOwn(infra,'composioAccountIdentities');
 const {composioAccountIdentities,...metrics}=infra;
 const withoutEmail=v=>{
  if(!Array.isArray(v?.accounts)||!v.accounts.some(a=>a&&Object.hasOwn(a,'email')))return v;
  changed=true;return {...v,accounts:v.accounts.map(a=>{if(!a||!Object.hasOwn(a,'email'))return a;const {email,...numeric}=a;return numeric})}
 };
 if(metrics.driveProviderObservations)metrics.driveProviderObservations=withoutEmail(metrics.driveProviderObservations);
 if(metrics.providerObservations?.drive){const safe=withoutEmail(metrics.providerObservations.drive);if(safe!==metrics.providerObservations.drive)metrics.providerObservations={...metrics.providerObservations,drive:safe}}
 if(changed)infra=metrics;return changed
}
function pauseInfraIdentity(){
 if(typeof cancelStepUp==='function')cancelStepUp();
 const apiChanged=clearApiEphemeral();
 infraEpoch++;infraLoading=false;lastInfraPoll=0;
 if((redactInfraIdentity()||apiChanged)&&appOpen&&tab==='api')render()
}
function clearProviderTelemetry(){
 clearApiEphemeral();
 telemetryEpoch++;nativeSources=null;nativeLoading=false;nativeBusy=false;lastNativePoll=0;
 if(nativeTimer!==null)clearTimeout(nativeTimer);nativeTimer=null;
 infra=null;infraLoading=false;lastInfraPoll=0;infraError='';infraReadAt=null;infraNotice='';
}
async function readNative(force=false){
 if(!monitorNativeAccess())return null;
 if(!canPoll()||nativeLoading||(!force&&Date.now()-lastNativePoll<NATIVE_POLL_MS))return nativeSources;
 const epoch=telemetryEpoch,mode=accessMode,role=monitorRole();
 nativeLoading=true;try{const {response:r,body:result}=await savedGet('/api/native-sync');if(!r.ok){if(epoch===telemetryEpoch&&mode===accessMode&&monitorPermissionFailure(r.status))clearDeniedTelemetry();throw Error('Sync status unavailable')}if(epoch!==telemetryEpoch||mode!==accessMode||role!==monitorRole()||!monitorNativeAccess())return null;nativeSources=result;return nativeSources}catch{return null}finally{if(epoch===telemetryEpoch){lastNativePoll=Date.now();nativeLoading=false}}
}
function relevantNative(force=false){
 if(!monitorNativeAccess()||!canPoll()||nativeBusy||nativeLoading||!['live','cloudflare'].includes(tab))return;
 if(!force&&Date.now()-lastNativePoll<NATIVE_POLL_MS)return;
 readNative(force).then(()=>{if(monitorNativeAccess()&&canPoll()&&['live','cloudflare'].includes(tab))render()});
}
function composioDriveStatus(x){
 const roster=data?.roster,stamp=Date.parse(roster?.syncedAt||''),age=Date.now()-stamp;
 const verified=roster?.accessState==='fresh'&&Number.isFinite(stamp)&&age>=-5000&&age<=70*60000;
 const state=verified?'Roster verified at last check':roster?.accessState==='paused'||roster?.accessState==='fresh'?'Roster stale or access paused':'Roster not yet verified';
 const native=x?.configured&&x.status!=='needs_setup'&&x.updated?'<br><small>Optional Composio-backed native read: '+esc(x.cooldownUntil?'Cooling down':String(x.status||'unknown').replaceAll('_',' '))+' · Checked '+esc(fmt(x.updated))+' · Last native success '+esc(fmt(x.lastSuccessAt))+'</small>':'';
 return '<div class="task"><div class="row"><strong>Google Drive</strong>'+pill('pending','Composio only')+'</div><small>Managed through Composio. No independent Drive setup is required.</small><br><small>'+esc(state)+' · Roster checked '+esc(fmt(Number.isFinite(stamp)?roster.syncedAt:null))+'</small>'+native+'</div>'
}
function nativeStatusCard(){
 const owner=technicalWrite(),list=nativeSources?.sources||[];
 const heading='Provider status from the saved observation; GitHub and Cloudflare are checked independently. Google Drive is managed through Composio.';
 const body=list.length?list.map(x=>x.source==='drive'?composioDriveStatus(x):'<div class="task"><div class="row"><strong>'+esc(x.source==='github'?'GitHub':'Cloudflare')+'</strong>'+pill(x.status==='done'?'ok':x.status==='needs_setup'?'warning':x.status==='failed'?'blocked':'pending',(x.cooldownUntil?'Cooling down':x.status.replaceAll('_',' ')))+'</div><small>'+esc(x.message|| (x.configured?'Awaiting provider read':'Provider credential setup required'))+'</small><br><small>Last native success '+esc(fmt(x.lastSuccessAt))+' · Checked '+esc(fmt(x.updated))+'</small>'+(x.cooldownUntil?'<p class="small">Provider cooldown until '+esc(fmt(x.cooldownUntil))+'</p>':'')+'</div>').join(''):'<p class="small">Checking source status…</p>';
 return card('Independent sync','<p class="meta">'+heading+' Manual sync queues a fresh read, not a publishing action.</p>'+body+(owner&&!list.some(x=>x.source==='drive')?composioDriveStatus(): '')+(owner?'<button data-kind="refresh" data-value="">Sync now</button>':''),'span12')
}
async function sourceSync(source){
 if(!technicalWrite())return refresh();if(nativeBusy||!canPoll())return;const epoch=telemetryEpoch,mode=accessMode,role=monitorRole(),owns=()=>epoch===telemetryEpoch&&mode===accessMode&&role===monitorRole()&&monitorNativeAccess();nativeBusy=true;
 try{const r=await fetch('/api/native-sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({source})});if(!owns())return;if(!r.ok&&monitorPermissionFailure(r.status)){clearDeniedTelemetry();return}const j=await r.json();if(!owns())return;if(!r.ok)throw Error(j.error||'Could not start sync');
 const ready=j.jobs?.filter(x=>['queued','pending','processing','already_requested'].includes(x.status))||[],waiting=j.jobs?.filter(x=>x.status==='deferred_backoff')||[],needs=j.jobs?.filter(x=>x.status==='needs_setup'&&x.source!=='drive')||[];
 const managedDrive=j.jobs?.some(x=>x.source==='drive'&&x.status==='needs_setup')===true,deferred=j.jobs?.some(x=>x.status==='deferred_quota')===true;
 toast(waiting.length?(ready.length?'Eligible reads queued; limited sources are cooling down.':'Provider cooldown active. Last verified data retained.'):!ready.length?(needs.length?'Provider setup required. Last saved data retained.':managedDrive&&!deferred?'Google Drive is managed through Composio. Last saved data retained.':'Optional reads deferred by quota guard.'):needs.length?'Eligible reads queued; private providers need setup.':managedDrive?'Eligible reads queued. Google Drive is managed through Composio.':'Source sync queued. Status updates as jobs complete.');
 await readNative(true);if(!owns())return;if(tab==='cloudflare')await refreshInfra(false,true);await refresh();if(!owns())return;
 clearTimeout(nativeTimer);
 let attempts=0;const poll=async()=>{if(!owns())return;if(!canPoll()){nativeTimer=setTimeout(poll,15000);return}const current=await readNative(true);if(!owns())return;if(tab==='cloudflare'){await refreshInfra(false);render()}else if(tab==='live')render();const pending=!current||current.sources?.some(x=>['pending','processing','queued'].includes(x.status)&&!x.cooldownUntil);if(pending&&++attempts<32){nativeTimer=setTimeout(poll,attempts<4?10000:30000)}else{await refresh();if(tab==='cloudflare')await refreshInfra(false,true)}};
 nativeTimer=setTimeout(poll,5000);
 }catch(e){if(owns())toast(e.message)}finally{if(epoch===telemetryEpoch)nativeBusy=false}
}
function infraControls(){const full=monitorRole()==='full';return '<button id="'+(full?'refreshCloudflare':'refreshSavedMonitor')+'" '+(infraLoading?'disabled aria-busy="true"':'')+'>'+(infraLoading?'Checking…':full?'Sync provider':'Refresh saved metrics')+'</button>'}
function infraStatus(){return '<p class="small" role="status" aria-live="polite">'+esc(infraLoading?'Checking the latest saved metrics…':infraNotice||(infraReadAt?'View checked '+fmt(infraReadAt):'Waiting for the latest snapshot'))+'</p>'}
async function refreshInfra(force=false,immediate=false){
 if(!monitorAccess()||!canPoll()||infraLoading||(!force&&!immediate&&Date.now()-lastInfraPoll<INFRA_POLL_MS))return;
 const previous=infra?.checkedAt,epoch=telemetryEpoch,readEpoch=infraEpoch,mode=accessMode,role=monitorRole(),owns=()=>epoch===telemetryEpoch&&readEpoch===infraEpoch&&mode===accessMode&&role===monitorRole()&&monitorAccess()&&canPoll(),apiView=tab==='api';infraLoading=true;const redacted=redactInfraIdentity();if((force&&['cloudflare','api'].includes(tab))||(redacted&&apiView))render();
 try{const {response:r,body:fresh}=await savedGet('/api/cloudflare-stats');if(!r.ok){if(owns()&&monitorPermissionFailure(r.status)){clearDeniedTelemetry();return}throw Error('Cloudflare snapshot unavailable ('+r.status+')')}if(!owns())return;infra=fresh;if(role!=='full')redactInfraIdentity();infraError='';infraReadAt=new Date().toISOString();
 if(force){infraNotice=apiView?'Saved API observations checked; no live billing or provider calls made.':fresh.status==='ok'?(fresh.checkedAt!==previous?'New provider snapshot loaded.':'Latest saved metrics loaded; no newer provider snapshot yet. Source updates approximately every 30 minutes.'):'No verified snapshot has been collected yet.';toast(infraNotice)}
 else if(fresh.checkedAt!==previous)infraNotice='';
 }catch(e){if(owns()){infraError=e.message;if(force){infraNotice='Could not refresh. Last confirmed metrics retained.';toast(infraNotice)}}}finally{if(epoch===telemetryEpoch&&readEpoch===infraEpoch){lastInfraPoll=Date.now();infraLoading=false;if(monitorAccess()&&['cloudflare','api'].includes(tab))render()}}
}
const nfmt=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString():'—';
const mfmt=v=>typeof v==='number'&&Number.isFinite(v)?(Math.round(v*100)/100).toLocaleString()+' ms':'—';
function bytesfmt(v){if(typeof v!=='number'||!Number.isFinite(v))return '—';if(v<1024)return nfmt(v)+' B';if(v<1048576)return (v/1024).toFixed(1)+' KiB';if(v<1073741824)return (v/1048576).toFixed(2)+' MiB';return (v/1073741824).toFixed(2)+' GiB'}
const observed=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
function storageUsedCard(used){return '<div class="quota-item"><div class="row"><strong>D1 storage</strong></div><div class="quota-value">'+esc(observed(used)?bytesfmt(used)+' used':'Unavailable')+'</div></div>'}
function usageCard(name,used,max,format=nfmt){const ok=observed(used)&&observed(max)&&max>0,percent=ok?used/max*100:null;return '<div class="quota-item"><div class="row"><strong>'+esc(name)+'</strong><span class="quota-rate">'+esc(percent===null?'—':percent===0?'0%':percent<.01?'<0.01%':percent.toFixed(2)+'%')+'</span></div><div class="quota-value">'+esc(format(used))+' <span>/ '+esc(format(max))+'</span></div>'+(percent===null?'<div class="quota-track unknown" role="img" aria-label="'+esc(name)+' usage unavailable"></div>':'<div class="quota-track" role="progressbar" aria-label="'+esc(name)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.min(100,percent)+'"><i style="width:'+Math.max(0,Math.min(100,percent))+'%;background:'+(percent>=80?'#ffffff':'#aaaaaa')+'"></i></div>')+'</div>'}
// Only draw measured numeric samples. Break traces over missing/invalid
// buckets; a single point is a dot, never an invented flat line.
function performancePlot(title,rows,series,{bucket=3600000,unit='',format=nfmt,empty='No observations returned.'}={}){
 const points=(Array.isArray(rows)?rows:[]).map(r=>({r,t:Date.parse(r.time)})).filter(p=>Number.isFinite(p.t)).sort((a,b)=>a.t-b.t);
 if(!points.some(p=>series.some(k=>observed(p.r[k.key]))))return '<section class="performance-plot"><h3>'+esc(title)+'</h3><div class="empty">'+esc(empty)+'</div></section>';
 const max=Math.max(1,...points.flatMap(p=>series.map(k=>p.r[k.key])).filter(observed)),start=points[0].t,end=points.at(-1).t,span=Math.max(bucket,end-start),left=54,right=620,top=16,bottom=155;
 const x=t=>left+(t-start)/span*(right-left),y=v=>bottom-v/max*(bottom-top),coord=v=>Number(v.toFixed(2));
 let shape='',paths='',grid='';
 for(let i=0;i<=4;i++){const gy=top+(bottom-top)*i/4;grid+='<line class="plot-grid" x1="'+left+'" x2="'+right+'" y1="'+gy+'" y2="'+gy+'"/><text class="plot-label" x="47" y="'+(gy+4)+'" text-anchor="end">'+esc(format(max*(1-i/4)))+'</text>'}
 for(let i=0;i<=6;i++){const gx=left+(right-left)*i/6;grid+='<line class="plot-grid" y1="'+top+'" y2="'+bottom+'" x1="'+gx+'" x2="'+gx+'"/>'}
 for(const [seriesIndex,k] of series.entries()){let path='',previous=null;for(const p of points){const v=p.r[k.key];if(!observed(v)){previous=null;continue}const xx=coord(x(p.t)),yy=coord(y(v));path+=(previous!==null&&p.t-previous<=bucket*1.01?' L':' M')+xx+' '+yy;previous=p.t;shape+='<circle cx="'+xx+'" cy="'+yy+'" r="2" fill="'+k.color+'"><title>'+esc(new Date(p.t).toISOString()+' · '+k.label+': '+format(v))+'</title></circle>'}if(path)paths+='<path class="plot-trace" stroke="'+k.color+'" stroke-dasharray="'+(seriesIndex%2?'8 5':'none')+'" d="'+path.trim()+'"/>'}
 const legend=series.map((k,i)=>'<span><i data-dash="'+(i%2?'true':'false')+'" style="--series:'+k.color+'"></i>'+esc(k.label)+'</span>').join('');
 const rowsHtml=points.map(p=>'<tr><td>'+esc(new Date(p.t).toISOString())+'</td>'+series.map(k=>'<td>'+esc(observed(p.r[k.key])?format(p.r[k.key]):'—')+'</td>').join('')+'</tr>').join('');
 return '<section class="performance-plot"><h3>'+esc(title)+'</h3><p class="small">'+esc(unit)+' · observed buckets · UTC</p><svg viewBox="0 0 636 177" role="img" aria-label="'+esc(title+' trend; exact timestamps and values in the table below')+'">'+grid+paths+shape+'<text class="plot-label" x="'+left+'" y="172">'+esc(new Date(start).toISOString().slice(bucket>=86400000?0:11,bucket>=86400000?10:16))+'</text><text class="plot-label" text-anchor="end" x="'+right+'" y="172">'+(end===start?'':esc(new Date(end).toISOString().slice(bucket>=86400000?0:11,bucket>=86400000?10:16)))+'</text></svg><div class="performance-legend">'+legend+'</div><p class="small">Observed '+esc(new Date(start).toISOString())+' → '+esc(new Date(end).toISOString())+'; gaps not filled with zero.</p><details><summary>Exact observations</summary><div class="infra-table"><table><thead><tr><th>UTC timestamp</th>'+series.map(k=>'<th>'+esc(k.label)+'</th>').join('')+'</tr></thead><tbody>'+rowsHtml+'</tbody></table></div></details></section>'
}
function cpuHourlyChart(rows){return performancePlot('CPU time by observed hour · account',rows,[{key:'cpuP50Ms',label:'p50 CPU',color:'#ffffff'},{key:'cpuP99Ms',label:'p99 CPU',color:'#aaaaaa'}],{unit:'ms per invocation',format:mfmt,empty:'No hourly CPU percentile observations returned.'})}
function performanceOverview(w,d,days,day,total){
 const samples=(Array.isArray(w.hourly)?w.hourly:[]).filter(r=>Number.isFinite(Date.parse(r.time))).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)),latest=samples.at(-1)||{},seen=latest.time?'Latest observed hour · '+fmt(latest.time):'No hourly observation';
 const cards=[['CPU execution',mfmt(latest.cpuP99Ms),'p99 · '+seen,'#ffffff'],['Requests',nfmt(latest.requests),seen,'#eeeeee'],['Errors',nfmt(latest.errors),seen,'#aaaaaa'],['D1 rows read',nfmt(total('rowsRead')),'UTC day · '+(day||'not reported'),'#dddddd'],['D1 rows written',nfmt(total('rowsWritten')),'UTC day · '+(day||'not reported'),'#dddddd'],['D1 storage',bytesfmt(d.storageBytes),'Current inventory · no time series','#aaaaaa']];
 const list=cards.map(([label,value,note,color])=>'<div class="performance-item" style="--metric:'+color+'"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><small>'+esc(note)+'</small></div>').join('');
 const daily=[...new Set(days.map(r=>r.date).filter(x=>typeof x==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(x)))].map(date=>{const entries=days.filter(r=>r.date===date),sum=key=>entries.every(r=>observed(r[key]))?entries.reduce((n,r)=>n+r[key],0):null;return {time:date+'T00:00:00Z',rowsRead:sum('rowsRead'),rowsWritten:sum('rowsWritten')}});
 return '<div class="performance-layout"><aside class="performance-list" aria-label="Latest reported resource values">'+list+'</aside><div class="performance-charts">'+cpuHourlyChart(samples)+performancePlot('Request activity · account',samples,[{key:'requests',label:'Requests',color:'#eeeeee'},{key:'errors',label:'Invocation errors',color:'#aaaaaa'}],{unit:'Count per observed hour'})+performancePlot('D1 row activity · observed UTC days',daily,[{key:'rowsRead',label:'Rows read',color:'#dddddd'},{key:'rowsWritten',label:'Rows written',color:'#aaaaaa'}],{bucket:86400000,unit:'Rows per observed UTC day'})+'</div></div><p class="small">Latest measured hourly bucket or current inventory. Missing measurements are not inferred.</p>'
}
// Separate observed Composio usage from Cloudflare and plan entitlements.
function usagePeriod(v){return v==='current_billing_period'?'Current billing period':v==='lifetime'?'Lifetime':v==='last_7_days'?'Last 7 days':v==='last_30_days'?'Last 30 days':'Period not reported'}
function composioUsagePanel(usage,title='Composio usage & billing'){
 const stamp=typeof usage?.observedAt==='string'?Date.parse(usage.observedAt):NaN,age=Date.now()-stamp;
 const valid=usage?.source==='dashboard_observation'&&Number.isFinite(stamp)&&age>=-300000;
 const link='<a class="cf-link" href="https://dashboard.composio.dev/" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Open Composio dashboard</a>';
 if(!valid)return card(title,'<p class="meta">No verified Composio billing observation is available yet.</p><div class="cf-metrics">'+stat('Unavailable','Total tool calls')+stat('Unavailable','Wallet balance (USD)')+'</div><p class="small">Unknown figures are not zero.</p>'+link,'span12');
 const count=v=>Number.isSafeInteger(v)&&v>=0?nfmt(v):'Unavailable',usd=v=>Number.isSafeInteger(v)&&v>=0?'USD '+(v/100).toFixed(2):'Unavailable',period=usagePeriod(usage.toolCallsPeriod),stale=usage.stale===true||age>86400000;
 const p=usage.platform;
 let body='<div class="row"><p class="meta">Source: Composio dashboard observation · '+esc(new Date(stamp).toISOString())+'</p>'+pill(stale?'warning':'ok',stale?'Observation stale':'Observation recent')+'</div><div class="cf-metrics">'+stat(count(usage.toolCallsTotal),'Total tool calls')+stat(usd(usage.walletBalanceUsdCents),'Wallet balance (USD)')+'</div><p class="small">Total tool calls period: '+esc(period)+'.</p>';
 if(p&&p.plan==='Hobby')body+='<div class="row"><span class="small">Platform plan · separate allowance '+pill('pending','Hobby')+'</span>'+stat(count(p.monthlyToolCallLimit),'Monthly tool-call limit')+'</div>';
 else body+='<p class="small">Platform allowance: not reported.</p>';
 return card(title,body+'<p class="small">Saved observation, not live metering.</p>'+link,'span12');
}
function clearDiscordIdentity(){
 const changed=discordIdentity!==null||discordIdentityBusy||discordNotice!==null||discordNoticeBusy||discordSetupCode!==null||!!discordNoticeMessage;
 discordIdentityEpoch++;discordIdentity=null;discordIdentityBusy=false;
 discordNoticeEpoch++;discordNotice=null;discordNoticeBusy=false;discordNoticeMessage='';discordSetupCode=null;discordDraftEnabled=false;discordDraftCategories=[];return changed
}
// A saved preference is NOT a connected execution gateway. This card performs
// only explicitly requested saved-state reads/writes; no runner/provider calls.
const gatewayProviders=Object.freeze({nvidia_nim:'NVIDIA NIM (benchmark only)',openrouter_free:'OpenRouter free'});
const gatewayAvailability=Object.freeze({not_configured:'Not configured',unverified:'Unverified · disconnected',verified:'Verified observation',stale:'Stale observation',unavailable:'Unavailable'});
const gatewayPeriods=Object.freeze({benchmark_session:'Benchmark session',last_24_hours:'Last 24 hours'});
const gatewayCount=v=>Number.isSafeInteger(v)&&v>=0?v:null;
function clearGatewayState(){
 const changed=!!gatewayStatus||gatewayBusy||!!gatewayMessage||gatewayDraftProvider!==null;
 gatewayEpoch++;gatewayStatus=null;gatewayBusy=false;gatewayMessage='';gatewayDraftProvider=null;
 return changed
}
function clearApiEphemeral(){const a=clearDiscordIdentity(),b=clearGatewayState();return a||b}
function gatewayProjection(v){
 const c=v?.config,u=v?.usage,options=v?.options,provider=c?.provider;
 if(v?.engine!=='fcc'||v.capability!=='text_assistance'||v.executionReady!==false||c?.schema!==1||c.enabled!==false||!Number.isSafeInteger(c.revision)||c.revision<0||c.model!==null||!(provider===null||Object.hasOwn(gatewayProviders,provider))||!Object.hasOwn(gatewayAvailability,v.availability)||!u||!Array.isArray(options)||options.length!==2)return null;
 if(Object.keys(gatewayProviders).some(k=>options.filter(x=>x?.provider===k&&Array.isArray(x.models)&&x.models.length===0).length!==1))return null;
 const recent=['verified','stale'].includes(v.availability),stamp=typeof v.observedAt==='string'?Date.parse(v.observedAt):NaN;
 const observed=recent&&provider!==null&&Number.isFinite(stamp)&&stamp<=Date.now()+5000&&Object.hasOwn(gatewayPeriods,u.period);
 if(recent&&!observed)return null;
 if(provider===null&&v.availability!=='not_configured'||provider!==null&&v.availability==='not_configured')return null;
 const usage={calls:null,inputTokens:null,outputTokens:null,costUsdMicros:null,period:null};
 if(observed){usage.period=u.period;for(const k of ['calls','inputTokens','outputTokens','costUsdMicros'])if(u[k]!==null){const n=gatewayCount(u[k]);if(n===null)return null;usage[k]=n}}
 return {provider,revision:c.revision,availability:v.availability,observedAt:observed?new Date(stamp).toISOString():null,usage}
}
function gatewayCard(){
 if(!technicalRead())return '';
 const g=canPoll()?gatewayStatus:null,full=technicalWrite(),active=canPoll()&&!gatewayBusy;
 const btn=(action,label,disabled=false)=>'<button type="button" data-gateway-action="'+action+'" '+(!active||disabled?'disabled':'')+'>'+esc(label)+'</button>';
 let body='<p class="meta">FCC · Text assistance · execution disabled. Saved provider preferences do not connect a runner or make model calls.</p>'+btn('check','Check saved AI Gateway');
 if(gatewayMessage)body+='<p role="status" aria-live="polite">'+esc(gatewayMessage)+'</p>';
 if(!g)return card('AI Gateway',body+'<p class="small">No verified status loaded. Check saved preferences; no provider call is made.</p><div class="cf-metrics">'+stat('Unavailable','Calls')+stat('Unavailable','Input tokens')+stat('Unavailable','Output tokens')+stat('Unavailable','Cost (USD)')+'</div>','span12');
 body+='<div class="row"><strong>Saved provider preference</strong>'+pill('warning',gatewayAvailability[g.availability])+'</div><p>'+esc(g.provider===null?'None':gatewayProviders[g.provider])+'</p><p class="small">Model: unavailable · no verified model catalog. NVIDIA NIM is benchmark/evaluation only; OpenRouter free requires a verified zero-priced model. No automatic fallback, paid routes or credential rotation.</p>';
 const amount=v=>v===null?'Unavailable':nfmt(v),u=g.usage;
 body+='<div class="cf-metrics">'+stat(amount(u.calls),'Calls')+stat(amount(u.inputTokens),'Input tokens')+stat(amount(u.outputTokens),'Output tokens')+stat(u.costUsdMicros===null?'Unavailable':'USD '+(u.costUsdMicros/1000000).toFixed(6),'Cost (USD)')+'</div>';
 body+='<p class="small">'+(g.observedAt?'Saved observation · '+esc(g.observedAt)+' · '+esc(gatewayPeriods[u.period]):'Usage and provider rate limits unavailable; no zero or free quota inferred.')+'</p>';
 if(full){body+='<div class="field"><label for="gatewayProvider">Preferred provider (not connected)</label><select id="gatewayProvider" '+(!active?'disabled':'')+'><option value="none" '+(gatewayDraftProvider===null?'selected':'')+'>None</option>'+Object.entries(gatewayProviders).map(([id,label])=>'<option value="'+id+'" '+(gatewayDraftProvider===id?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></div>'+btn('apply','Save gateway preference',gatewayDraftProvider===g.provider)}
 return card('AI Gateway',body,'span12')
}
function setGatewayPreference(value){
 if(!technicalWrite()||tab!=='api'||!canPoll()||gatewayBusy||!gatewayStatus)return;
 if(value!=='none'&&!Object.hasOwn(gatewayProviders,value))return;
 gatewayDraftProvider=value==='none'?null:value;render()
}
async function gatewayAction(action){
 if(!technicalRead()||tab!=='api'||!canPoll()||gatewayBusy||!['check','apply'].includes(action))return;
 let body=null;
 if(action==='apply'){
  if(!technicalWrite()||!gatewayStatus||gatewayDraftProvider===gatewayStatus.provider||!(gatewayDraftProvider===null||Object.hasOwn(gatewayProviders,gatewayDraftProvider)))return;
  if(!confirm('Save this AI Gateway provider preference? Execution remains disabled and no model, credential or provider request is made.'))return;
  body={confirmed:true,expectedRevision:gatewayStatus.revision,enabled:false,provider:gatewayDraftProvider,model:null}
 }
 const epoch=++gatewayEpoch,role=monitorRole(),mode=accessMode,actor=data?.actorProfile,telemetry=telemetryEpoch,owns=()=>epoch===gatewayEpoch&&role===monitorRole()&&mode===accessMode&&actor===data?.actorProfile&&telemetry===telemetryEpoch&&technicalRead()&&tab==='api'&&canPoll();
 gatewayBusy=true;gatewayMessage='';render();
 try{
  let result;
  if(body){const response=await securityPost('/api/ai-gateway',body);if(!owns())return;result={response,body:response.ok?await response.json():null}}
  else result=await savedGet('/api/ai-gateway');
  if(!owns())return;
  if(!result.response.ok){gatewayStatus=null;gatewayDraftProvider=null;gatewayMessage=result.response.status===409?'Preference changed or execution unavailable. Check saved gateway before retrying.':'Gateway status or preference unavailable. Check saved gateway before retrying.';return}
  const safe=gatewayProjection(result.body);if(!safe)throw Error('Invalid saved gateway status');
  gatewayStatus=safe;gatewayDraftProvider=safe.provider;
  gatewayMessage=body?'Gateway preference saved. Execution remains disabled.':'Saved gateway checked. No provider request made.'
 }catch{if(owns()){gatewayStatus=null;gatewayDraftProvider=null;gatewayMessage='Gateway status unavailable. Check saved gateway before retrying.'}}
 finally{if(owns()){gatewayBusy=false;render()}}
}
function discordIdentityCard(){
 if(!monitorAccess())return '';
 const usage='<p class="meta">Native Discord API usage: unavailable.</p>'+usageDashboardLink('https://discord.com/developers/applications','Discord developer portal')+usageDashboardLink('https://console.pidailey.workers.dev/discord-privacy.html','Privacy notice');
 if(!technicalWrite())return card('Discord',usage+discordNotificationControls(),'span12');
 const d=discordIdentity,health={not_configured:'Private bot secret or verifier is not configured.',authorization_failed:'Discord rejected authentication. Reset the token and update the private Worker secret.',rate_limited:'Discord rate-limited the verification. Try again later.',cooldown:'Wait at least one minute between verification attempts.',deferred_quota:'Deferred to protect the Cloudflare quota.',invalid_identity_response:'Discord did not return a valid bot identity.',unavailable:'Verification unavailable. Try again later.'};
 const status=discordIdentityBusy?'Verifying bot identity…':d?.ok===true&&canPoll()?'Verified bot: '+d.username+' · ID '+d.id:d?.health?health[d.health]||health.unavailable:'No verification in this view.';
 return card('Discord',usage+'<p class="meta">Identity verification; notification setup below uses a signed one-time command.</p><p role="status" aria-live="polite">'+esc(status)+'</p><button id="verifyDiscordBot" '+(discordIdentityBusy||!canPoll()?'disabled':'')+'>Verify Discord bot</button>'+discordNotificationControls(),'span12')
}
async function verifyDiscordBot(){
 if(!technicalWrite()||tab!=='api'||!canPoll()||discordIdentityBusy)return;
 const epoch=++discordIdentityEpoch,owns=()=>epoch===discordIdentityEpoch&&technicalWrite()&&tab==='api'&&canPoll();
 discordIdentity=null;discordIdentityBusy=true;render();
 try{
  const r=await fetch('/api/discord/verify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({confirmed:true}),cache:'no-store'});
  const d=await r.json();if(!owns())return;
  if(r.ok&&d?.ok===true&&d.bot===true&&typeof d.id==='string'&&/^[1-9][0-9]{16,19}$/.test(d.id)&&typeof d.username==='string'&&d.username.length<=32)discordIdentity={ok:true,id:d.id,username:d.username};
  else discordIdentity={ok:false,health:['not_configured','authorization_failed','rate_limited','cooldown','deferred_quota','invalid_identity_response','unavailable'].includes(d?.health)?d.health:'unavailable'}
 }catch{if(owns())discordIdentity={ok:false,health:'unavailable'}}
 finally{if(owns()){discordIdentityBusy=false;render()}}
}
const discordRegistrationLabels={not_checked:'Not registered yet',registered:'Registered',conflict:'Existing command conflicts with this setup',uncertain:'Registration uncertain; do not retry blindly',blocked:'Registration blocked',rate_limited:'Rate limited',unavailable:'Registration unavailable',registering:'Registration pending verification'};
function discordRegistrationRetry(v){return typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):null}
function discordCanRegister(d){
 if(!technicalWrite()||d?.registrationReady!==true)return false;
 if(d.registration==='not_checked')return true;
 const at=discordRegistrationRetry(d.registrationRetryAt);
 return ['rate_limited','unavailable'].includes(d.registration)&&at!==null&&at<=Date.now()
}
function discordNotificationControls(){
 if(!technicalRead())return '';
 const d=canPoll()?discordNotice:null,c=d?.config,code=canPoll()&&discordSetupCode&&Date.parse(discordSetupCode.expiresAt)>Date.now()?discordSetupCode:null;
 const disabled=discordNoticeBusy||!canPoll()||!technicalWrite()?'disabled':'',ready=d?.ready===true,linked=c?.linked===true;
 const btn=(action,label,blocked=false)=>'<button type="button" data-discord-action="'+action+'" '+((action==='check'?discordNoticeBusy||!canPoll():disabled)||blocked?'disabled':'')+'>'+esc(label)+'</button>';
 let out='<div class="rule"></div><h3>Notifications</h3><p class="meta">Use the one-time setup code in the desired Discord server text channel. Notifications remain off until you enable specific categories. No message history, account identities or private workflow details are read or sent.</p>'+btn('check','Check notification setup');
 if(discordNoticeMessage)out+='<p role="status" aria-live="polite">'+esc(discordNoticeMessage)+'</p>';
 if(!c)return out+'<p class="small">Check the saved configuration first. No automatic Discord request is made.</p>';
  const registration=d?.registration,registered=registration==='registered',retryAt=discordRegistrationRetry(d?.registrationRetryAt);
 out+='<div class="row"><strong>/setup command</strong>'+pill(registered?'ok':'warning',discordRegistrationLabels[registration]||'Not verified')+'</div>';
 if(retryAt!==null&&retryAt>Date.now())out+='<p class="small">Retry after '+esc(fmt(retryAt))+'</p>';
 if(technicalWrite())out+=btn('register','Register /setup command',!discordCanRegister(d));
 out+='<p class="meta">'+(ready&&registered?'Command verified. Generate a code, then run /setup in your intended Discord server channel.':d?.registrationReady===true?'Register and verify the command before generating a code.':'Setup unavailable until the signed interaction endpoint and policy are configured.')+'</p>';
 out+=btn('code','Generate setup code',!ready||!registered);
 if(code)out+='<div class="notice"><p>Run <strong>/setup</strong> in the intended server text channel and enter this one-time code:</p><p class="mono"><strong>'+esc(code.code)+'</strong></p><p class="small">Expires '+esc(fmt(code.expiresAt))+'; shown only in this view. Do not share it.</p></div>';
 if(linked){
  out+='<div class="task"><strong>Linked channel</strong>'+(technicalWrite()?'<p class="small">Server ID '+esc(c.guildId)+' · Channel ID '+esc(c.channelId)+'</p>':'')+pill(c.enabled?'ok':'warning',c.enabled?'Notifications enabled':'Notifications off')+'</div><p class="meta">Choose generic event notices to send to this channel. Existing events are not replayed.</p>';
  out+=Object.entries(discordCategoryLabels).map(([k,label])=>'<label class="row"><span>'+esc(label)+'</span><input type="checkbox" data-discord-category="'+k+'" '+(discordDraftCategories.includes(k)?'checked ':'')+disabled+'></label>').join('');
  out+='<label class="row"><span>Enable notifications for selected categories</span><input type="checkbox" id="discord-notice-enabled" '+(discordDraftEnabled?'checked ':'')+disabled+'></label>';
  out+=btn('apply','Apply notification settings',discordDraftEnabled&&(!ready||!discordDraftCategories.length))+btn('test','Send test notification',!ready);
 }else out+='<p class="small">No channel linked yet.</p>';
 if(c.cooldownUntil)out+='<p class="small">Provider cooldown until '+esc(fmt(c.cooldownUntil))+'</p>';
 const totals=c.last30Days||{};
 out+='<p class="small">Last 30 days in the local journal: '+['accepted','pending','sending','uncertain','failed','cancelled'].map(k=>esc(nfmt(totals[k]))+' '+esc(k)).join(' · ')+'. Accepted means Discord accepted the message, not that anyone read it.</p>';
 out+=btn('delete','Delete stored notification setup')+'<p class="small">Local deletion removes setup and delivery records, not messages already sent to Discord. An in-flight delivery must finish first.</p>';
 return out
}
function validDiscordConfig(response){
 const c=response?.config,validId=v=>typeof v==='string'&&/^[1-9][0-9]{16,19}$/.test(v);
 return typeof response?.ready==='boolean'&&typeof response.registrationReady==='boolean'&&Object.hasOwn(discordRegistrationLabels,response.registration)&&(!response.ready||response.registrationReady&&response.registration==='registered')&&(response.registrationRetryAt===null||response.registrationRetryAt===undefined||discordRegistrationRetry(response.registrationRetryAt)!==null)&&c&&Number.isSafeInteger(c.generation)&&c.generation>0&&typeof c.linked==='boolean'&&typeof c.enabled==='boolean'&&(!c.linked||(technicalWrite()?validId(c.guildId)&&validId(c.channelId):c.guildId===null&&c.channelId===null))&&Array.isArray(c.categories)&&c.categories.every(k=>Object.hasOwn(discordCategoryLabels,k))&&new Set(c.categories).size===c.categories.length
}
async function discordNotificationAction(action){
 if(!technicalRead()||action!=='check'&&!technicalWrite()||tab!=='api'||!canPoll()||discordNoticeBusy)return;
 const d=discordNotice,c=d?.config,ready=d?.ready===true;
 let path='/api/discord/notifications',body=null;
 if(action==='register'){
  if(!discordCanRegister(d)||!confirm('Register the single /setup command for this Discord application? No channel is linked and no notification is sent.'))return;path+='/register';body={confirmed:true}
 }else if(action==='code'){
  if(!ready||d?.registration!=='registered')return;path+='/code';body={confirmed:true}
 }else if(action==='apply'){
  if(!c?.linked||discordDraftEnabled&&(!ready||!discordDraftCategories.length))return;
  if(!confirm(discordDraftEnabled?'Enable selected generic workflow notices in channel '+c.channelId+'? This allows future automatic project notifications.':'Disable notification delivery?'))return;
  path+='/config';body={confirmed:true,expectedGeneration:c.generation,enabled:discordDraftEnabled,categories:[...discordDraftCategories]}
 }else if(action==='test'){
  if(!ready||!c?.linked||!confirm('Queue one test notification to channel '+c.channelId+'?'))return;
  path+='/test';body={confirmed:true,expectedGeneration:c.generation}
 }else if(action==='delete'){
  if(!c||!confirm('Delete stored Discord notification setup and local delivery records? This will not delete previously sent Discord messages.'))return;
  path+='/delete';body={confirmed:true,expectedGeneration:c.generation}
 }else if(action!=='check')return;
 const epoch=++discordNoticeEpoch,role=monitorRole(),owns=()=>epoch===discordNoticeEpoch&&monitorRole()===role&&technicalRead()&&tab==='api'&&canPoll();
 discordNoticeBusy=true;discordNoticeMessage='';discordSetupCode=null;render();
 try{
  const r=body?await securityPost(path,body):await fetch(path,{cache:'no-store'});
  const value=await r.json();if(!owns())return;
  if(!r.ok){discordNotice=null;discordNoticeMessage='Request not applied. Check the current setup before retrying.';return}
  if(action==='code'){
   if(typeof value?.code!=='string'||!/^[A-Za-z0-9_-]{22}$/.test(value.code)||!Number.isFinite(Date.parse(value.expiresAt))||Date.parse(value.expiresAt)<=Date.now())throw Error('Invalid setup code');
   discordSetupCode={code:value.code,expiresAt:value.expiresAt};discordNoticeMessage='One-time code ready. Open Discord and run /setup.'
  }else if(action==='test'){
   if(value?.status!=='queued')throw Error('Test not queued');
   discordNoticeMessage='Test queued for the existing delivery schedule. Check the linked channel or refresh status.'
  }else{
   if(!validDiscordConfig(value))throw Error('Invalid setup status');
   discordNotice=value;discordDraftEnabled=value.config.enabled;discordDraftCategories=[...value.config.categories];
   discordNoticeMessage=action==='register'?(value.registration==='registered'?'Command verified. Generate a setup code next.':discordRegistrationLabels[value.registration]||'Registration not confirmed.'):action==='delete'?'Stored notification setup deleted.':action==='apply'?'Notification settings saved.':'Saved notification setup checked.'
  }
 }catch{if(owns()){discordNotice=null;discordSetupCode=null;discordNoticeMessage='Setup unavailable. Check status before retrying.'}}
 finally{if(owns()){discordNoticeBusy=false;render()}}
}
function cpu24hMetrics(rolling,studio){return stat(mfmt(rolling.cpuP50Ms),'Account CPU p50')+stat(mfmt(rolling.cpuP99Ms),'Account CPU p99')+stat(mfmt(studio.cpuP50Ms),'Studio CPU p50')+stat(mfmt(studio.cpuP99Ms),'Studio CPU p99')}
function workers24hMetrics(rolling,studio,rate){return stat(nfmt(rolling.requests),'Requests')+stat(nfmt(rolling.errors),'Invocation errors')+stat(rate,'Error rate')+stat(nfmt(rolling.subrequests),'Subrequests')+stat(nfmt(studio.requests),'Studio requests')+stat(nfmt(studio.errors),'Studio invocation errors')}
function d1QueryActivity(days){return days.length?'<div class="infra-table"><table><thead><tr><th>UTC day</th><th>Database</th><th>Read queries</th><th>Write queries</th><th>Rows read</th><th>Rows written</th><th>p90 SQL</th></tr></thead><tbody>'+days.map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.database)+'</td><td>'+esc(nfmt(x.readQueries))+'</td><td>'+esc(nfmt(x.writeQueries))+'</td><td>'+esc(nfmt(x.rowsRead))+'</td><td>'+esc(nfmt(x.rowsWritten))+'</td><td>'+esc(mfmt(x.p90Ms))+'</td></tr>').join('')+'</tbody></table></div><p class="small">D1 p90 reflects SQL execution only; network latency is excluded.</p>':'<div class="empty">No query metrics returned.</div>'}
function usageDashboardLink(url,label){return '<a class="cf-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">'+esc(label)+'</a>'}
function cloudflareApiUsage(){
 const s=infra,link=usageDashboardLink('https://dash.cloudflare.com/','Cloudflare dashboard');
 if(s?.status!=='ok')return card('Cloudflare usage','<p class="meta">No verified Cloudflare usage snapshot is available.</p>'+link,'span12');
 const w=s.workers||{},d=s.d1||{},today=w.today||{},rolling=w.last24h||{},studio=w.studio||{},days=Array.isArray(d.days)?d.days:[],day=s.window?.todayUTC,dbToday=days.filter(x=>x.date===day);
 const age=Date.now()-Date.parse(s.checkedAt),current=Number.isFinite(age)&&age>=-60000&&age<=45*60000,rate=observed(rolling.requests)&&rolling.requests>0&&observed(rolling.errors)?(rolling.errors/rolling.requests*100).toFixed(2)+'%':'—';
 const measuredWindow=s.window?.start&&s.window?.end?esc(s.window.start)+' → '+esc(s.window.end):'Exact window not reported';
 const sum=key=>dbToday.length&&new Set(dbToday.map(r=>r.database)).size===dbToday.length&&dbToday.every(r=>observed(r[key]))?dbToday.reduce((n,r)=>n+r[key],0):null;
 const build=s.build?.has_reached_build_minutes_limit===true?'Limit reached':s.build?.has_reached_build_minutes_limit===false?'Not reached':'Unavailable';
 return card('Cloudflare usage','<div class="row"><p class="meta">Source: Cloudflare Workers GraphQL analytics · Observed '+esc(fmt(s.checkedAt))+'</p>'+pill(current?'ok':'warning',current?'Observation recent':'Observation stale or unverified')+'</div><p class="small">Rolling window: '+measuredWindow+' · UTC day '+esc(day||'not reported')+'</p><h3>Workers · UTC day</h3><div class="cf-metrics">'+stat(nfmt(today.requests),'Account UTC-day requests')+stat(nfmt(today.errors),'Account UTC-day errors')+stat(nfmt(today.subrequests),'Account UTC-day subrequests')+'</div><h3>Workers · rolling 24h</h3><div class="cf-metrics">'+workers24hMetrics(rolling,studio,rate)+cpu24hMetrics(rolling,studio)+'</div><p class="small">Studio is a subset of account activity. CPU is milliseconds per invocation, not utilization.</p><h3>D1 · reported database-days</h3><div class="cf-metrics">'+stat(nfmt(sum('readQueries')),'Observed UTC-day read queries')+stat(nfmt(sum('writeQueries')),'Observed UTC-day write queries')+stat(nfmt(sum('rowsRead')),'Observed UTC-day rows read')+stat(nfmt(sum('rowsWritten')),'Observed UTC-day rows written')+stat(bytesfmt(d.storageBytes),'D1 storage inventory')+stat(build,'Worker build limit status')+'</div><p class="small">D1 source: Cloudflare GraphQL D1 analytics and REST inventory. Observed database-day sums are not account-wide totals; unreported metrics remain unavailable. Build limit is a status, not consumed minutes.</p><details><summary>Reported D1 activity (up to 7 days)</summary>'+d1QueryActivity(days)+'</details><div class="row">'+link+'<button data-tab="cloudflare" type="button">Open Resource Monitor</button></div>','span12')
}
function ownerProviderObservations(){
 if(!monitorAccess()||!canPoll())return '';
 const p=infra?.providerObservations,stamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):NaN,validTime=v=>Number.isFinite(stamp(v))&&stamp(v)<=Date.now()+5000;
 if(p?.schema!==1||!validTime(p.observedAt))return '';
 const when=v=>validTime(v)?v:'Unavailable',reset=v=>Number.isFinite(stamp(v))?v:'Unavailable',aged=v=>!validTime(v)||Date.now()-stamp(v)>=6*3600000;
 const state=(v,at,until)=>v?.status==='unavailable'?'Unavailable':v?.stale===true||v?.status==='stale'||aged(at)||(Number.isFinite(stamp(until))&&stamp(until)<=Date.now())?'Last observation stale':'Observed';
 const badge=(v,at,until)=>{const text=state(v,at,until);return pill(text==='Observed'?'ok':'warning',text)};
 const count=v=>observed(v)?nfmt(v):'Unavailable';
 let out='',g=p.github,q=p.vidiq;
 if(g?.source==='github_oauth_rate_limit'&&g.period==='current_rate_limit_window'&&validTime(g.observedAt)&&g.buckets&&typeof g.buckets==='object'){
  const families=[['core','Core REST'],['graphql','GraphQL'],['search','Search'],['code_search','Code search']];
  out+=card('GitHub · API rate windows','<p class="meta">Source: authenticated OAuth rate-limit observation · '+esc(when(g.observedAt))+'</p><p class="small">Separate rate-limit resource families; these are saved observations, not current cumulative API calls.</p>'+families.map(([key,label])=>{const b=g.buckets[key];return '<article class="task"><div class="row"><strong>'+esc(label)+'</strong>'+(b?badge(b,g.observedAt,b.resetAt):pill('warning','Unavailable'))+'</div>'+(b?'<div class="cf-metrics">'+stat(count(b.limit),'Observed window limit')+stat(count(b.used),'Observed window used')+stat(count(b.remaining),'Observed window remaining')+'</div><p class="small">Reset: '+esc(reset(b.resetAt))+(Number.isFinite(stamp(b.resetAt))&&stamp(b.resetAt)<=Date.now()?' · Window reset since observation.':'')+'</p>':'<p class="small">No verified counts for this resource family.</p>')+'</article>'}).join('')+usageDashboardLink('https://docs.github.com/en/rest/rate-limit/rate-limit','GitHub rate-limit reference'),'span12');
 }

 if(q?.source==='vidiq_credit_balance'&&q.period==='current_credit_balance'&&validTime(q.observedAt)&&['limited','unlimited'].includes(q.type)){
  out+=card('vidIQ · credit balance','<div class="row"><p class="meta">Source: vidIQ credit balance · '+esc(when(q.observedAt))+'</p>'+badge(q,q.observedAt,q.renewableResetsAt)+'</div><div class="cf-metrics">'+stat(q.type==='unlimited'?'Unlimited as reported':count(q.totalCredits),'Credits balance')+stat(count(q.renewableCredits),'Renewable credits')+stat(count(q.maxRenewableCredits),'Renewable credit limit')+stat(count(q.addOnCredits),'Add-on credits')+stat(count(q.maxAddOnCredits),'Add-on credit limit')+'</div><p class="small">Renewable reset: '+esc(reset(q.renewableResetsAt))+(Number.isFinite(stamp(q.renewableResetsAt))&&stamp(q.renewableResetsAt)<=Date.now()?' · Renewal passed since observation.':'')+' · Credits are not API request counts or billing plan inference.</p>'+usageDashboardLink('https://app.vidiq.com/','vidIQ dashboard'),'span12');
 }
 return out
}
function driveProviderQuota(){
 if(!monitorAccess()||!canPoll())return '';
 const stamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?Date.parse(v):NaN,validTime=v=>Number.isFinite(stamp(v))&&stamp(v)<=Date.now()+5000;
 const valid=(d,source)=>d?.source===source&&d.period==='point_in_time'&&validTime(d.observedAt)&&Array.isArray(d.accounts)&&d.accounts.length>0&&d.accounts.length<=20&&d.accounts.every(a=>a&&typeof a.id==='string'&&/^drive-(?:[1-9]|1[0-9]|20)$/.test(a.id)&&validTime(a.observedAt))&&new Set(d.accounts.map(a=>a.id)).size===d.accounts.length;
 const verified=infra?.driveProviderObservations,paired=valid(verified,'drive_storage_quota_verified'),historic=monitorAccess()&&infra?.providerObservations?.schema===1&&validTime(infra.providerObservations.observedAt)?infra.providerObservations.drive:null;
 const d=paired?verified:valid(historic,'drive_storage_quota')?historic:null;if(!d)return '';
 const email=a=>technicalWrite()&&paired&&a.stale===false&&a.status==='observed'&&Date.now()-stamp(a.observedAt)<6*3600000&&typeof a.email==='string'&&a.email.length<=254&&/^[A-Za-z0-9_%+-]+(?:[.][A-Za-z0-9_%+-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?[.])+[A-Za-z]{2,63}$/.test(a.email)?a.email:'';
 const duplicates=new Set(),seen=new Set();for(const a of d.accounts){const e=email(a).toLowerCase();if(e&&seen.has(e))duplicates.add(e);seen.add(e)}
 const bytes=v=>observed(v)?bytesfmt(v):'Unavailable';
 return card('Google Drive · storage quota','<p class="meta">Source: '+(paired?'verified Drive account and storage-quota observation':'Drive storage-quota observation')+' · per account, point in time</p><p class="small">Reported storage usage is not API usage. '+(paired?'Account observations remain separate.':'Historical numeric observations; account identity unavailable.')+'</p>'+d.accounts.map(a=>{const e=email(a),old=a.stale===true||a.status==='stale'||Date.now()-stamp(a.observedAt)>=6*3600000,unavailable=a.status==='unavailable',label=e&&!duplicates.has(e.toLowerCase())?e:'Drive account '+a.id.slice(6);return '<article class="task"><div class="row"><strong>'+esc(label)+'</strong>'+pill(old||unavailable?'warning':'ok',unavailable?'Unavailable':old?'Last observation stale':'Observed')+'</div><p class="small">Observed '+esc(a.observedAt)+'</p><div class="cf-metrics">'+stat(bytes(a.limitBytes),'Storage limit')+stat(bytes(a.usageBytes),'Storage usage')+stat(bytes(a.usageInDriveBytes),'Usage in Drive')+stat(bytes(a.usageInDriveTrashBytes),'Usage in Drive trash')+'</div></article>'}).join('')+usageDashboardLink('https://console.cloud.google.com/apis/dashboard','Google Cloud API dashboard'),'span12');
}
function providerUsageDashboards(){
 // Fixed public provider URLs only. These are destinations, not connections
 // or proof of live usage. Never put account IDs, keys or emails in URLs.
 const rows=[['GitHub',[['https://github.com/settings/developers','GitHub developer settings'],['https://docs.github.com/en/rest/rate-limit/rate-limit','GitHub rate-limit reference']]],['Google APIs · Drive, Gmail, Sheets, Calendar, Docs, YouTube',[['https://console.cloud.google.com/apis/dashboard','Google Cloud API dashboard']]],['vidIQ MCP',[['https://app.vidiq.com/','vidIQ dashboard']]],['UptimeRobot',[['https://dashboard.uptimerobot.com/','UptimeRobot dashboard']]]];
 return card('Provider dashboards','<p class="meta">Open the provider directly for its own figures where access permits. Connector tool calls, native API requests, D1 queries and usage periods are not interchangeable.</p>'+rows.map(([label,links])=>'<article class="task"><strong>'+esc(label)+'</strong><div class="source-links">'+links.map(([url,title])=>usageDashboardLink(url,title)).join('')+'</div></article>').join(''),'span12')
}
function apiMonitor(){
 if(!monitorAccess())return card('API Monitor','<p class="notice">Monitor access is not enabled for this Drive key. Ask someone with Full access to change your permissions.</p><button type="button" data-tab="dashboard">Back to workflow</button>','span12');
 const usage=infra?.composioUsage;
 const status=infraLoading?'Checking saved observations…':infraNotice||(infraReadAt?'View checked '+fmt(infraReadAt):'Waiting for saved observations');
 let out='<section class="runbar cf-head"><div><span class="section">AUTHENTICATED · API &amp; PROVIDER USAGE</span><h2>API Monitor</h2><p class="meta">Private provider/account observations. These are saved measurements, not live metering.</p></div><div class="cf-actions"><button id="refreshApiUsage" '+(infraLoading?'disabled aria-busy="true"':'')+'>'+(infraLoading?'Checking…':'Refresh saved observations')+'</button></div><p class="small" role="status" aria-live="polite">'+esc(status)+'</p></section>';
 if(infraError)out+=card('Refresh note','<p class="notice">'+esc(infraError)+' · Last confirmed observations retained if available.</p>','span12');
 const accounts=usage?.source==='dashboard_observation'&&typeof usage.observedAt==='string'&&Number.isFinite(Date.parse(usage.observedAt))&&Date.now()-Date.parse(usage.observedAt)>=-300000&&Array.isArray(usage.accounts)?usage.accounts:null;
 if(accounts!==null){
  const safe=accounts.length>0&&accounts.length<=20&&accounts.every(a=>a&&typeof a.id==='string'&&/^account-(?:[1-9]|1[0-9]|20)$/.test(a.id))&&new Set(accounts.map(a=>a.id)).size===accounts.length;
  if(safe){const ids=canPoll()&&monitorRole()==='full'&&Array.isArray(infra?.composioAccountIdentities)?infra.composioAccountIdentities:[];out+=card('Composio accounts','<p class="meta">'+esc(String(accounts.length))+' separately reported account observation(s). Totals are not combined.</p>','span12');for(const a of accounts){const match=ids.filter(i=>i?.id===a.id&&typeof i.email==='string'&&i.email.length<=254),email=match.length===1?match[0].email:'';out+=composioUsagePanel({...a,source:'dashboard_observation'},'Composio · Account '+a.id.slice(8)+(email?' · '+email:''))}}
  else out+=composioUsagePanel(null);
 }else out+=composioUsagePanel(null);
 return out+cloudflareApiUsage()+ownerProviderObservations()+driveProviderQuota()+gatewayCard()+providerUsageDashboards()+discordIdentityCard()
}
function hardwareProfile(){
 return card('Configured hardware profile','<p class="meta">Configured profile</p><div class="hardware-profile"><div><strong>RAM</strong><span>128 GB</span></div><div><strong>GPU</strong><span>NVIDIA RTX PRO 6000 Blackwell Workstation Edition</span></div><div><strong>VRAM</strong><span>96 GB GDDR7</span></div><div><strong>CPU</strong><span>Intel Xeon Platinum 8592+ · 64 cores / 128 threads</span></div><div><strong>VM disk</strong><span>12 TB</span></div></div>','span4')
}
function cloudflare(){
 if(!monitorAccess())return card('Resource Monitor','<p class="notice">Monitor access is not enabled for this Drive key. Ask someone with Full access to change your permissions.</p><button type="button" data-tab="dashboard">Back to workflow</button>','span12');
 const s=infra;if(!s||s.status!=='ok')return card('Resource Monitor','<p class="meta">'+esc(infraError||s?.message||'Reading the private metrics snapshot…')+'</p>'+infraControls()+infraStatus(),'span12')+hardwareProfile();
 const w=s.workers||{},d=s.d1||{},l=s.limits||{},today=w.today||{},rolling=w.last24h||{},studio=w.studio||{},day=s.window?.todayUTC,days=d.days||[],dbToday=days.filter(x=>x.date===day),total=(key)=>dbToday.length&&dbToday.every(x=>observed(x[key]))?dbToday.reduce((sum,x)=>sum+x[key],0):null;
 const snapshotAge=Date.now()-Date.parse(s.checkedAt),rate=observed(rolling.requests)&&rolling.requests>0&&observed(rolling.errors)?(rolling.errors/rolling.requests*100).toFixed(2)+'%':'—';
 const state=Number.isFinite(snapshotAge)&&snapshotAge>=-60000&&snapshotAge<=45*60000?'ok':'warning';
 const measuredWindow=s.window?.start&&s.window?.end?esc(s.window.start)+' → '+esc(s.window.end):'Exact start/end not reported';
 let out='<section class="runbar cf-head"><div><span class="section">AUTHENTICATED · INFRASTRUCTURE TELEMETRY</span><h2>Resource Monitor</h2><p class="meta">Cloudflare account snapshot · verified '+esc(fmt(s.checkedAt))+' · source refresh approx. 30 min</p><p class="small">UTC observation window: '+measuredWindow+'</p></div><div class="cf-actions">'+pill(state,state==='ok'?'Snapshot current':'Snapshot stale or unverified')+infraControls()+'</div>'+infraStatus()+'</section>';
 if(infraError)out+=card('Refresh note','<p class="notice">'+esc(infraError)+' · Showing the last confirmed snapshot.</p>','span12');
 out+=card('Performance',performanceOverview(w,d,days,day,total),'span12');
 out+=card('API usage','<p class="meta">Provider usage, billing and account observations have their own private monitor.</p><button data-tab="api" type="button">Open API Monitor</button>','span12');
 out+=card('CPU execution · rolling 24 hours','<div class="cf-metrics">'+cpu24hMetrics(rolling,studio)+'</div><p class="small">CPU time per invocation in milliseconds · p50 median / p99 99th percentile. Measured account and Studio observations.</p>','span8')+hardwareProfile();
 out+=card('Workers · last 24 hours','<div class="cf-metrics">'+workers24hMetrics(rolling,studio,rate)+'</div><p class="small">Account-wide totals and Studio-specific observations from adaptive analytics; Studio is a subset of the account, not additional traffic.</p>','span12');
 out+=card('Studio invocation outcomes',(w.outcomes||[]).length?w.outcomes.map(x=>'<div class="task"><div class="row"><strong>'+esc(x.status)+'</strong><span>'+esc(nfmt(x.requests))+'</span></div><span class="meta">'+esc(nfmt(x.errors))+' errors</span></div>').join(''):'<div class="empty">No outcome breakdown returned.</div>','span12');
 out+=card('D1 database resources · UTC '+esc(day||'day not reported'),'<div class="cf-metrics">'+stat(bytesfmt(d.storageBytes),'Inventory storage')+stat(nfmt(d.count),'Databases')+stat(nfmt(total('readQueries')),'Read queries today')+stat(nfmt(total('writeQueries')),'Write queries today')+stat(nfmt(total('rowsRead')),'Rows read today')+stat(nfmt(total('rowsWritten')),'Rows written today')+'</div><p class="small">Storage is current D1 inventory, not machine disk usage. UTC-day sums use returned database observations only. Per-database SQL latency appears in the query activity table; percentiles are not averaged across databases.</p>','span12');
out+=card('Free-tier quota reference · UTC '+esc(day),'<div class="quota-grid">'+usageCard('Workers requests',today.requests,l.requestsDaily)+usageCard('Workers deployed',w.count,l.workers)+usageCard('D1 rows read',total('rowsRead'),l.d1ReadsDaily)+usageCard('D1 rows written',total('rowsWritten'),l.d1WritesDaily)+storageUsedCard(d.storageBytes)+usageCard('D1 databases',d.count,l.d1Databases)+usageCard('Cron triggers',(s.cron||[]).length,l.cronTriggers)+'</div><p class="small">'+esc(l.basis||'Billing plan and quota limits are not independently verified.')+' Daily quotas reset at 00:00 UTC. Usage is based on returned measurements, not an estimated bill.</p>','span12');
out+=card('Workers inventory',(w.items||[]).length?w.items.map(x=>'<div class="task"><div class="row"><strong>'+esc(x.name)+'</strong>'+pill(x.publicEndpoint?'ok':'warning',x.publicEndpoint?'Endpoint enabled':'Endpoint disabled')+'</div><p class="meta">Deployed '+esc(fmt(x.deployedAt))+' · '+(x.observability?'Logs enabled':'Logs disabled')+' · '+(x.previewsEnabled?'Previews on':'Previews off')+'</p><p class="source">'+esc(x.url||'No assigned URL')+'</p></div>').join(''):'<div class="empty">No Worker resources returned.</div>','span6');
out+=card('D1 inventory',(d.items||[]).length?d.items.map(x=>'<div class="task"><div class="row"><strong>'+esc(x.name)+'</strong><span class="mono">'+esc(bytesfmt(x.storageBytes))+'</span></div><p class="meta">'+esc(x.region||'Region not reported')+' · '+esc(x.tables??'—')+' tables · created '+esc(fmt(x.createdAt))+'</p></div>').join(''):'<div class="empty">No D1 resources returned.</div>','span6');
out+=card('D1 query activity · up to 7 days',d1QueryActivity(days),'span12');
out+=card('Deployment history',(s.deployments||[]).length?s.deployments.map((x,i)=>'<div class="task"><div class="row"><strong>'+esc(x.message||'Deployment')+'</strong>'+pill(i===0?'ok':'pending',i===0?'Most recent':'Previous')+'</div><p class="meta">'+esc(fmt(x.at))+' · '+esc(x.source||'')+' · '+esc((x.versions||[]).map(v=>v.id+' ('+v.percent+'%)').join(', '))+'</p></div>').join(''):'<div class="empty">No deployment records.</div>','span8')+card('Automation and build status',(s.cron||[]).map(x=>'<div class="task"><strong>Worker Cron</strong><p class="mono">'+esc(x.schedule)+'</p><p class="small">Configured '+esc(fmt(x.createdAt))+'</p></div>').join('')+'<div class="task"><strong>Worker build limit</strong><p>'+esc(s.build?.has_reached_build_minutes_limit===true?'Limit reached':s.build?.has_reached_build_minutes_limit===false?'Not reached':'Unknown')+'</p><span class="small">Refresh: '+esc(fmt(s.build?.build_minutes_refresh_on))+'</span></div><div class="button-row"><a class="cf-link" href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare dashboard</a><a class="cf-link" href="https://console.pidailey.workers.dev/">Studio home</a></div>','span4');
return out+card('Data sources','<div class="source-links"><a href="https://developers.cloudflare.com/workers/observability/metrics-and-analytics/" target="_blank" rel="noopener noreferrer">Workers telemetry</a><a href="https://developers.cloudflare.com/d1/observability/metrics-analytics/" target="_blank" rel="noopener noreferrer">D1 telemetry</a><a href="https://developers.cloudflare.com/workers/platform/limits/" target="_blank" rel="noopener noreferrer">Workers limits</a><a href="https://developers.cloudflare.com/d1/platform/pricing/" target="_blank" rel="noopener noreferrer">D1 quota reference</a></div><p class="small">Account statistics are available only to authenticated Console accounts. No provider token is sent to the browser.</p>','span12')}
let accountSyncBusy=false;
function pendingAccountSync(){return (data?.requests||[]).find(r=>r.kind==='refresh'&&r.value==='accounts'&&r.status==='pending')}
async function requestAccountSync(){
 if(!technicalWrite())return refresh();
 if(accountSyncBusy||!canPoll()||pendingAccountSync())return;
 const epoch=telemetryEpoch,owns=()=>technicalWrite()&&epoch===telemetryEpoch;accountSyncBusy=true;if(tab==='users')render();
 try{const r=await fetch('/api/request',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind:'refresh',value:'accounts',profile:'workspace',confirmed:true})});const j=await r.json();if(!owns())return;if(!r.ok||!j.ok)throw Error(j.error||'Account sync request unavailable');toast(j.message||'Account sync queued for the next verified connector check.');await refresh()}
 catch(e){if(owns())toast(e.message)}
 finally{accountSyncBusy=false;if(owns()&&tab==='users')render()}
}
let monitorPermissions=null,monitorPermissionsLoading=false,monitorPermissionsError='',monitorPermissionBusy=false,monitorPermissionEpoch=0;
const pendingMonitorModes=new Map(),monitorModes=['full','read_only','none'],monitorModeLabel=m=>m==='full'?'Full access':m==='read_only'?'Read-only':'None';
function clearMonitorPermissions(){monitorPermissionEpoch++;monitorPermissions=null;monitorPermissionsLoading=false;monitorPermissionBusy=false;monitorPermissionsError='';pendingMonitorModes.clear()}
async function refreshMonitorPermissions(force=false){
 if(!technicalRead()||tab!=='users'||!canPoll()||monitorPermissionsLoading||(!force&&monitorPermissions!==null))return;
 const epoch=monitorPermissionEpoch,owns=()=>epoch===monitorPermissionEpoch&&technicalRead();monitorPermissionsLoading=true;
 try{const r=await fetch('/api/monitor-permissions',{cache:'no-store'});if(!r.ok)throw Error('Monitor permissions unavailable ('+r.status+')');const result=await r.json();if(!owns())return;
  if(!Array.isArray(result.permissions)||result.permissions.some(x=>!x||typeof x.profile!=='string'||!monitorModes.includes(x.mode)||typeof x.revision!=='string'||!/^[a-f0-9]{64}$/.test(x.revision))||new Set(result.permissions.map(x=>x.profile)).size!==result.permissions.length)throw Error('Invalid monitor permissions response');
  monitorPermissions=result.permissions;monitorPermissionsError='';
 }catch(e){if(owns()){monitorPermissions=[];monitorPermissionsError=e.message;if(accessMode==='drive'){relayEpoch++;relay=null;relayAt=0;relayLoading=false;rotationStatus=null;rotationAt=0;relayError='Technical access unavailable.'}}}
 finally{if(owns()){monitorPermissionsLoading=false;if(tab==='users')render()}}
}
async function applyMonitorPermission(profileId){
 if(!technicalWrite()||tab!=='users'||!canPoll()||monitorPermissionBusy||monitorPermissionsLoading)return;
 const row=monitorPermissions?.find(x=>x.profile===profileId),mode=pendingMonitorModes.get(profileId);
 if(!row||!monitorModes.includes(mode)||mode===row.mode||!technicalAccounts().some(p=>p.id===profileId)||!confirm('Set '+technicalLabel(profileId)+' to '+monitorModeLabel(mode)+'?'))return;
 const epoch=monitorPermissionEpoch,owns=()=>epoch===monitorPermissionEpoch&&technicalWrite();monitorPermissionBusy=true;
 try{const r=await securityPost('/api/monitor-permissions',{profile:profileId,mode,revision:row.revision,confirmed:true});if(!owns())return;if(!r.ok){if(r.status===409){toast('Permission changed elsewhere. Reloaded current value; review and Apply again.');await refreshMonitorPermissions(true);return}if([401,403,503].includes(r.status)){monitorPermissions=[];pendingMonitorModes.clear();monitorPermissionsError='Permission update unavailable ('+r.status+'). Refresh permissions after access is verified.'}throw Error('Permission update unavailable ('+r.status+')')}
  const result=await r.json();if(!owns())return;if(result.ok!==true||result.profile!==profileId||result.mode!==mode)throw Error('Permission update not confirmed');
  pendingMonitorModes.delete(profileId);toast('Technical access updated.');if(accessMode==='drive'&&profileId===data?.actorProfile){const self=data.actorProfile;consoleRouteEpoch++;clearPrivateDesk();data=null;profile=self;localStorage.setItem('pidailey-profile',self);clearConsoleView();await refresh();return}await refreshMonitorPermissions(true)
 }catch(e){if(owns())toast(e.message)}
 finally{if(owns()){monitorPermissionBusy=false;if(tab==='users')render()}}
}
function monitorPermissionControl(profileId){
 if(!technicalRead())return '';
 const row=monitorPermissions?.find(x=>x.profile===profileId);
 if(!row)return '<p class="small">Technical permission: '+(monitorPermissionsLoading?'Checking…':'Not available until registration is verified.')+'</p>';
 const selected=pendingMonitorModes.get(profileId)||row.mode;
 if(!technicalWrite())return '<p class="small">Technical access: <strong>'+esc(monitorModeLabel(row.mode))+'</strong></p>';
 return '<p class="small">Technical access: <strong>'+esc(monitorModeLabel(row.mode))+'</strong></p><select aria-label="Technical access for '+esc(technicalLabel(profileId))+'" data-monitor-mode="'+esc(profileId)+'" '+(monitorPermissionBusy||monitorPermissionsLoading?'disabled':'')+'>'+monitorModes.map(m=>'<option value="'+m+'" '+(m===selected?'selected':'')+'>'+esc(monitorModeLabel(m))+'</option>').join('')+'</select><button type="button" data-monitor-apply="'+esc(profileId)+'" '+(monitorPermissionBusy||monitorPermissionsLoading||selected===row.mode?'disabled':'')+'>Apply</button>'
}
function users(){
 const p=data?.profiles?.find(x=>x.id===profile),files=data?.drive?.files||[],owner=technicalWrite(),roster=data?.roster||{},state=roster.accessState,pending=pendingAccountSync();
 const rosterLabel=state==='fresh'?'Roster verified':state==='paused'?'Drive access paused':'Roster unverified';
 const rosterTone=state==='fresh'?'ok':'warning';
 let control=owner?'<button id="requestAccountSync" '+(accountSyncBusy||pending||!canPoll()?'disabled':'')+'>'+(accountSyncBusy?'Queuing…':pending?'Account sync queued':'Request account sync')+'</button>':'<button data-kind="refresh" data-value="">Refresh saved view</button>';
 let description=owner?'Connect, disconnect or rename accounts in Composio. The authoritative roster is checked by the coordinator, normally every 30 minutes.':'This session can view its own connected Drive profile and saved account settings.';
 const signup=owner?'<p class="small">Each connected account is registered automatically with its own private <code>auth.subhajitkey</code>. A registered key is not a guarantee of current file availability. '+(state==='paused'?'The last connection check is stale; Drive sign-in and access pause until the next verified sync, while master-key access remains available.':'')+'</p>':'';
 const status=owner&&pending?'<p class="notice" role="status">Account refresh requested '+esc(fmt(pending.created))+'; it will be processed by the next verified connector check.</p>':'';
 const last=owner&&!pending?(data?.requests||[]).find(r=>r.kind==='refresh'&&r.value==='accounts'):null;
 return card('Separate Drive users','<p class="meta">'+esc(description)+'</p><div class="row">'+pill(rosterTone,rosterLabel)+'<span class="small">Roster checked '+esc(fmt(roster.syncedAt))+'</span>'+control+'</div>'+signup+status+(owner&&typeof monitorPermissionControl==='function'?'<div class="task"><strong>Technical access permissions</strong><p class="small">Full: view and change all Console sections. Read-only: view all sections without changes. None: Workflow only. Sensitive security actions require fresh authentication and confirmation. New registrations default to None.</p><button type="button" id="refreshMonitorPermissions" '+(monitorPermissionsLoading?'disabled':'')+'>Refresh permissions</button><p class="small" role="status">'+esc(monitorPermissionsError)+'</p></div>':'')+(last?'<p class="small">Last account refresh: '+esc(last.status)+' · '+esc(fmt(last.updated||last.created))+'</p>':'')+'<div class="tiles">'+(data?.profiles||[]).map(x=>'<div class="tile"><div class="row"><strong>'+esc(x.label)+'</strong>'+pill(x.id===profile?'ok':'pending',x.id===profile?'Selected':'Connected')+'</div><p class="source">'+esc(owner?(x.email||'Email not reported'):'')+'</p>'+(owner?'<p>'+pill(x.accessKeyRegistered===true?'ok':'warning',x.accessKeyRegistered===true?'Key registered':x.accessKeyRegistered===false?'Registration pending':'Registration unverified')+'</p>':'')+'<small>Inventory '+esc(fmt(x.updated))+'</small><div class="rule"></div>'+(owner&&typeof monitorPermissionControl==='function'?monitorPermissionControl(x.id):'')+'<button data-profile="'+esc(x.id)+'" '+(x.id===profile?'disabled':'')+'>Switch profile</button></div>').join('')+'</div>','span12')+card((p?.label||'Selected Drive')+' files','<p class="meta">Only workflow files visible to this connected account. A shared file can appear in both.</p>'+(files.length?'<div class="files">'+files.map(f=>'<div class="file"><strong>'+esc(f.name)+'</strong><div class="source">'+esc(fmt(f.modifiedTime))+'</div>'+link(f.webViewLink,'Open in Drive')+'</div>').join('')+'</div>':'<div class="empty">No files synced for this profile.</div>'),'span12')
}
// Owner-only saved draft and review compatibility logic, scoped by Drive profile;
// never stored alongside keys or written to the production workflow without review.
const WORKFLOW_VIEW_TABS=['agents','review'];
const STUDIO_NAMES={agents:'Agent control center',review:'Video review'};
const GRAPH_IDS=['01-research','02-hooks','03-script','04-critic','05-reference','06-art','07-voice','08-motion','09-render-qa','10-package','11-quality-check','12-upload'];
const DEFAULT_FORMATS=['short','clip','video'];
function graphDependencies(run){
 const ids=run?.view?.steps?.map(x=>x.id)||run?.steps?.map?.(x=>x.id)||(run?.format==='clip'?GRAPH_IDS.filter(x=>['01-research','03-script','09-render-qa','10-package','11-quality-check','12-upload'].includes(x)):GRAPH_IDS);
 const explicit=run?.view?.steps?.every(x=>Array.isArray(x.deps));
 if(explicit)return Object.fromEntries(run.view.steps.map(x=>[x.id,x.deps.filter(y=>ids.includes(y))]));
 const isParallel=!run||Number(run.version)>=4||run.view?.steps?.some(x=>x.id==='05-reference'&&x.state==='skipped');
 const dep=Object.fromEntries(ids.map((x,i)=>[x,i?[ids[i-1]]:[]]));
 if(isParallel&&ids.includes('05-reference')&&ids.includes('01-research'))dep['05-reference']=['01-research'];
 if(isParallel&&ids.includes('06-art')&&ids.includes('04-critic')&&ids.includes('05-reference'))dep['06-art']=['04-critic','05-reference'];
 if((!run||run.creative)&&ids.includes('05-reference')){dep['05-reference']=[];dep['01-research']=['05-reference']}
 return dep;
}
function validGraph(graph){
 const ids=Object.keys(graph),seen=new Set(),stack=new Set();
 if(!ids.length||ids.length>24||!ids.every(x=>GRAPH_IDS.includes(x)&&Array.isArray(graph[x])))return false;
 function visit(id){if(stack.has(id))return false;if(seen.has(id))return true;stack.add(id);if(!graph[id].every(d=>d!==id&&ids.includes(d)&&visit(d)))return false;stack.delete(id);seen.add(id);return true}
 return ids.every(visit);
}
let drafts=new Map(),reviewFiles=new Map(),draftRefreshPending=false;
function blankDesk(){return {library:{versions:[],favorite:""},blueprint:null,templates:[],ideas:[],calendar:[],assets:[],script:[],storyboard:[],packaging:[],provider:[],notes:{},reviewFields:{},fields:{}}}
function desk(){if(!technicalWrite()||!data)return null;if(!drafts.has(profile))drafts.set(profile,blankDesk());return drafts.get(profile)}
function reviewKey(){const r=activeRun();return r?'run '+r.run+' · rev '+r.revision:'No active run'}
function allowedDraftUrl(v){if(!v)return true;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2000}catch{return false}}
const fieldsBySection={
 templates:[['name','Template name','text',1],['format','Format','select',1,DEFAULT_FORMATS],['brief','Production brief','textarea',1],['reference','Optional public YouTube URL','url',0]],
 ideas:[['title','Idea','text',1],['evidence','Evidence URL','url',0],['why','Why this could work / evidence','textarea',1],['hook','Hook potential (0–5, judgment)','number',1],['fit','Channel fit (0–5, judgment)','number',1],['confidence','Evidence strength (0–5, judgment)','number',1]],
 calendar:[['title','Planned content','text',1],['date','Target date (local)','date',1],['platform','Platform','select',1,['YouTube Shorts','YouTube','Instagram','TikTok']],['note','Scheduling note','textarea',0]],
 assets:[['name','Asset name','text',1],['kind','Type','select',1,['Original artwork','Background','Voice','Sound effect','Music','Template','Footage']],['source','Source or file URL (metadata only)','url',0],['rights','Ownership / license / use restrictions','textarea',1]],
 script:[['name','Variant label','text',1],['hook','Opening hook','textarea',1],['script','Script / beat notes','textarea',1],['clarity','Clarity (0–5, self-review)','number',1],['retention','Retention potential (0–5, self-review)','number',1]],
 storyboard:[['visual','Scene visual / original asset needs','textarea',1],['duration','Duration seconds (0.1–600)','duration',1],['audio','Narration, caption or audio cue','textarea',0]],
 packaging:[['title','Title option','text',1],['platform','Platform','select',1,['YouTube Shorts','YouTube','Instagram','TikTok']],['thumb','Thumbnail text / concept','textarea',1],['description','Caption or description','textarea',1]],
 provider:[['task','Task','text',1],['primary','Proposed provider','select',1,['ChatGPT','Gemini','Muse','Claude','vidIQ','Internal hardware','Google Colab','Other']],['fallback','Fallback plan','text',1],['cost','Cost assurance','select',1,['Unknown – hold','Verified free – review']],['note','Source / quota evidence','textarea',1]]
};
function normalizeDraft(section,f){
 let out={};for(const [id,,type,required,opts] of fieldsBySection[section]){let v=String(f[id]??'').trim();if(required&&!v)return null;if(type==='url'&&!allowedDraftUrl(v))return null;if(type==='select'&&v&&!opts.includes(v))return null;if(type==='number'||type==='duration'){if(!v&&required)return null;let n=Number(v);if(!Number.isFinite(n)||(type==='number'&&(!Number.isInteger(n)||n<0||n>5))||(type==='duration'&&(n<0.1||n>600)))return null;out[id]=n}else out[id]=v.slice(0,3000)}
 if(section==='templates'&&out.reference){try{const url=new URL(out.reference);const id=url.hostname==='youtu.be'?url.pathname.slice(1):['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)?(url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.startsWith('/shorts/')?url.pathname.split('/')[2]:null):null;if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id)||out.format==='clip')return null}catch{return null}}
 if(section==='ideas')out.score=out.hook+out.fit+out.confidence;if(section==='script')out.score=out.clarity+out.retention;
 return out;
}
const draftRevisions=new Map();let draftSaveBusy=false;
function persistedDesk(value){
 if(value==null)return blankDesk();
 if(typeof value!=='object'||Array.isArray(value))throw Error('Invalid saved draft.');
 const result=blankDesk();
 if(value.library){
  if(!Array.isArray(value.library.versions)||value.library.versions.length>60)throw Error('Invalid saved style library.');
  result.library=JSON.parse(JSON.stringify(value.library))
 }
 if(value.blueprint!==null&&value.blueprint!==undefined){if(!validGraph(value.blueprint))throw Error('Invalid saved workflow proposal.');result.blueprint=JSON.parse(JSON.stringify(value.blueprint))}
 for(const section of Object.keys(fieldsBySection)){
  const rows=value[section]||[];if(!Array.isArray(rows)||rows.length>60)throw Error('Invalid draft collection: '+section);
  result[section]=rows.map(x=>{const clean=normalizeDraft(section,x||{});if(!clean)throw Error('Invalid draft item: '+section);return clean})
 }
 const notes=value.notes||{};if(typeof notes!=='object'||Array.isArray(notes)||Object.keys(notes).length>60)throw Error('Invalid review notes.');
 for(const [key,rows] of Object.entries(notes)){
  if(key.length>300||!(key==='No active run'||key.startsWith('run '))||!Array.isArray(rows)||rows.length>120)throw Error('Invalid review note collection.');
  result.notes[key]=rows.map(x=>{const time=x?.time,note=x?.note,severity=x?.severity;if(typeof time!=='number'||!Number.isFinite(time)||time<0||time>86400||typeof note!=='string'||!note.trim()||note.length>1200||!['note','issue','question'].includes(severity))throw Error('Invalid saved timecoded note.');return {time,severity,note}})
 }
 return result;
}
async function savedDesk(action){
 if(!technicalWrite()||!data||draftSaveBusy||!['load','save'].includes(action))return false;const account=profile,label=data?.profiles?.find(x=>x.id===account)?.label||'Workspace',model=desk();if(!model)return false;
 if(action==='load'&&!confirm('Load the private saved draft for '+label+'? This replaces local drafts for this profile, not workflow runs. Export any unsaved notes first.'))return false;
 if(action==='save'&&!confirm('Save the validated draft for '+label+' privately to Studio? No GitHub run, provider, approval, or publication will change.'))return false;
 const stillHere=()=>technicalWrite()&&!!data&&profile===account&&drafts.get(account)===model;
 draftSaveBusy=true;render();
 try{
  let revision=draftRevisions.get(account);
  if(action==='load'||revision===undefined){
   const response=await fetch('/api/planner-drafts?profile='+encodeURIComponent(account),{cache:'no-store'});if(!response.ok)throw Error('Private saved drafts unavailable ('+response.status+'). Local export remains available.');
   const saved=await response.json();if(!stillHere())return false;if(saved.profile!==account)throw Error('Saved profile mismatch.');
   if(!Number.isSafeInteger(saved.revision)||saved.revision<0)throw Error('Invalid saved draft revision.');
   revision=saved.revision;
   if(action==='load'){const loaded=persistedDesk(saved.drafts);drafts.set(account,loaded);draftRevisions.set(account,revision);toast('Private draft loaded · revision '+revision);return true}
   if(revision!==0)throw Error('A saved draft already exists. Export your local work, then load it before saving a replacement.');
  }
  const clean=persistedDesk(model),serialized=JSON.stringify(clean);
  if(new TextEncoder().encode(serialized).length>100000)throw Error('Draft too large for private save. Export JSON or reduce draft size first.');
  if(!stillHere())return false;
  const response=await fetch('/api/planner-drafts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({profile:account,expectedRevision:revision,drafts:clean,confirmed:true})});
  if(response.status===409)throw Error('Saved draft changed elsewhere. Your local draft is unchanged; export it, then load latest.');
  if(!response.ok)throw Error('Private save unavailable ('+response.status+'). Local drafts kept.');
  const saved=await response.json();if(!stillHere())return false;if(saved.profile!==account)throw Error('Saved profile mismatch.');
  if(!Number.isSafeInteger(saved.revision)||saved.revision!==revision+1)throw Error('Saved revision not verified. Load before trying again.');
  draftRevisions.set(account,saved.revision);toast('Private draft saved · revision '+saved.revision);return true
 }catch(e){if(stillHere())toast(e.message);return false}
 finally{draftSaveBusy=false;if(technicalWrite()&&tab==='review')render()}
}

function downloadLocal(value,name){
 if(!technicalWrite()||!data)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function agentModel(){
 const runs=data?.workspace?.runs||[],groups=new Map();
 for(const r of runs){const steps=r.view?.steps||[];for(const step of steps){if(!['pending','claimed','blocked','ready'].includes(step.state))continue;const label=step.agent||'Unassigned';if(!groups.has(label))groups.set(label,[]);groups.get(label).push({r,step,next:r.view?.next?.id===step.id,stale:r.view?.stale?.some(s=>s.id===step.id)})}}
 return {runs,groups:[...groups].sort(([a],[b])=>a.localeCompare(b))};
}
function agents(){
 const {runs,groups}=agentModel(),queue=runs.flatMap(r=>(r.view?.steps||[]).filter(x=>x.id==='09-render-qa'&&['pending','claimed','blocked','ready'].includes(x.state)).map(step=>({r,step})));
 const processing=groups.flatMap(([,a])=>a),active=processing.filter(x=>x.step.state==='claimed').length,blocked=processing.filter(x=>x.step.state==='blocked'||x.stale).length;
 return card('Verified assignments · from GitHub','<div class="stat-grid">'+stat(groups.length,'Assigned agents')+stat(active,'Claimed tasks')+stat(blocked,'Blocked / stale')+'</div><p class="meta">Source '+esc(fmt(data?.workspace?.syncedAt))+'. Task claims show workflow state, not agent presence or process health.</p>','span12')+card('Agent lanes',groups.length?'<div class="agent-lanes">'+groups.map(([agent,items])=>'<article class="agent-lane"><div class="row"><strong>'+esc(agent)+'</strong>'+pill(items.some(x=>x.stale||x.step.state==='blocked')?'blocked':items.some(x=>x.step.state==='claimed')?'claimed':'pending',items.length+' work items')+'</div>'+items.map(({r,step,next,stale})=>'<div class="task"><div class="row"><strong>'+esc(step.label)+'</strong>'+pill(stale?'warning':step.state,stale?'Stale claim':next&&step.state==='pending'?'Next in run':statusLabel(step))+'</div><p class="small">'+esc(r.topic||r.run)+' · rev '+esc(r.revision)+'</p>'+(step.note?'<div class="meta">'+esc(step.note)+'</div>':'')+'<button data-open-run="'+esc(r.run)+'">View run</button></div>').join('')+'</article>').join('')+'</div>':'<div class="empty">No currently assigned work.</div>','span12')+card('Render queue · inferred from real pending steps',queue.length?queue.map(({r,step})=>'<div class="task"><div class="row"><strong>'+esc(r.topic||r.run)+'</strong>'+pill(step.state,statusLabel(step))+'</div><p class="meta">'+esc(r.format==='clip'?'Internal hardware (clip)':r.render_backend||'Backend choice not approved')+' · '+esc(r.approvals?.render==='approved'?'Render approved':r.format==='clip'?'Render gate not applicable':'Waiting for render choice')+'</p><button data-open-run="'+esc(r.run)+'">Review run / approval</button></div>').join(''):'<div class="empty">No pending render steps. This list never starts a render.</div>','span12');
}
function reviewModel(){let model=desk();if(!model)return null;let key=reviewKey(),state=reviewFiles.get(profile+'|'+key);return {model,key,state,notes:model.notes[key]||[],fields:model.reviewFields[key]||{}}}
function review(){
 const m=reviewModel();if(!m){const r=activeRun(),links=(r?.artifacts||[]).filter(a=>/video|render|mp4/i.test(String(a.type||'')+' '+String(a.file||''))).map(a=>'<div class="task">'+esc(a.file||a.type||'Video')+' · '+pill(a.verified?'ok':'pending',a.verified?'Verified artifact':'Not verified')+'<br>'+link(a.location,'Open source file')+'</div>').join('');return card('Video review · read-only',links||'<div class="empty">No verified video artifacts available.</div>','span12')+qa()}
 const r=activeRun(),v=m.state,player=v?.url?'<video class="review-video" id="reviewPlayer" controls preload="metadata" playsinline src="'+esc(v.url)+'">'+(v.captionUrl?'<track kind="subtitles" label="Local captions" src="'+esc(v.captionUrl)+'" default>':'')+'</video>':'<div class="review-placeholder">Select an authorized local video to play here</div>';
 const links=(r?.artifacts||[]).filter(a=>/video|render|mp4/i.test(String(a.type||'')+' '+String(a.file||''))).map(a=>'<div class="task">'+esc(a.file||a.type||'Video')+' · '+pill(a.verified?'ok':'pending',a.verified?'Verified artifact':'Not verified')+'<br>'+link(a.location,'Open source file')+'</div>').join('');
 const qaData=data?.workspace?.qa?.[r?.run],markers=(qaData?.checks||[]).map(c=>'<div class="task"><div class="row"><strong>'+esc(c.name)+'</strong>'+pill(c.status||'pending')+'</div><p>'+esc(c.detail)+'</p></div>').join('');
 const notes=m.notes.map((x,i)=>'<div class="task"><div class="row"><button data-review-seek="'+x.time+'">'+esc(x.time.toFixed(1))+'s</button>'+pill(x.severity==='issue'?'warning':'pending',x.severity)+'<button data-review-remove="'+i+'">Remove</button></div><p class="draft-value">'+esc(x.note)+'</p></div>').join('');
 return card('Style library','<div id="styleLibrary"></div>','span12')+card('Video review · '+m.key,'<p class="meta">Playback uses a file you choose on this device. No external video is downloaded, uploaded, or published. Timecoded notes are not quality approval; they stay local until explicitly exported.</p>'+player+'<label class="local-file">Choose local video<input id="reviewFile" type="file" accept="video/*"></label><label class="local-file">Optional local VTT captions<input id="reviewCaption" type="file" accept=".vtt,text/vtt" '+(!v?.url?'disabled':'')+'></label>'+links,'span8')+card('Actual QA snapshot',markers||'<div class="empty">No verified check details available for this run.</div>','span4')+card('Timecoded notes · local draft','<div class="draft-fields"><label for="reviewTime">Timestamp seconds</label><input id="reviewTime" type="number" step=".1" min="0" value="'+esc(m.fields.time??0)+'"><button id="useCurrentTime">Use player time</button><label for="reviewSeverity">Type</label><select id="reviewSeverity"><option '+(m.fields.severity==='note'?'selected':'')+'>note</option><option '+(m.fields.severity==='issue'?'selected':'')+'>issue</option><option '+(m.fields.severity==='question'?'selected':'')+'>question</option></select><label for="reviewNote">Feedback</label><textarea id="reviewNote" rows="3" maxlength="1200">'+esc(m.fields.note||'')+'</textarea><button class="primary" id="addReviewNote">Add note</button><button id="exportReview">Export review notes</button></div>'+(notes||'<div class="empty">No feedback recorded.</div>'),'span12');
}
async function loadReviewFile(file,caption=false){
 const m=reviewModel();if(!m||!file)return;const k=profile+'|'+m.key,old=reviewFiles.get(k)||{};
 if(caption){
  if(!old.url||file.size>1000000||!file.name.toLowerCase().endsWith('.vtt'))return toast('Choose a .vtt file below 1 MB after selecting a video.');
  const text=await file.text();if(!text.trimStart().startsWith('WEBVTT'))return toast('Not a valid WebVTT caption file.');
  if(!technicalWrite()||profile+'|'+reviewKey()!==k)return;
  if(old.captionUrl)URL.revokeObjectURL(old.captionUrl);old.captionUrl=URL.createObjectURL(new Blob([text],{type:'text/vtt'}));
 }else{
  if(!file.type.startsWith('video/')&&!/\\.(?:mp4|mov|m4v|webm)$/i.test(file.name))return toast('Please select a video file.');
  if(old.url)URL.revokeObjectURL(old.url);if(old.captionUrl)URL.revokeObjectURL(old.captionUrl);old.captionUrl=null;old.url=URL.createObjectURL(file);
 }
 reviewFiles.set(k,old);render();
}
function handleReview(button){
 const m=reviewModel();if(!m)return;
 if(button.id==='useCurrentTime'){const v=$('#reviewPlayer');if(v){$('#reviewTime').value=v.currentTime.toFixed(1);(m.model.reviewFields[m.key]||={}).time=$('#reviewTime').value}return}
 if(button.id==='exportReview')return downloadLocal({type:'pidailey-review-draft',run:m.key,notes:m.notes},'pidailey-private-review.json');
 if(button.id==='addReviewNote'){
  const time=Number($('#reviewTime').value),v=$('#reviewPlayer'),note=$('#reviewNote').value.trim(),severity=$('#reviewSeverity').value;
  if(!Number.isFinite(time)||time<0||time>86400||(v&&Number.isFinite(v.duration)&&time>v.duration)||!note||note.length>1200)return toast('Enter valid seconds and a note.');
  if(m.notes.length>=120)return toast('Review note limit reached. Export or remove some notes.');
  m.model.notes[m.key]=[...m.notes,{time,severity,note}].sort((a,b)=>a.time-b.time);m.model.reviewFields[m.key]={time,severity,note:''};render();return
 }
 if(button.dataset.reviewRemove!==undefined){const i=Number(button.dataset.reviewRemove);if(Number.isInteger(i)&&i>=0&&i<m.notes.length){m.notes.splice(i,1);render()}return}
 if(button.dataset.reviewSeek!==undefined){const v=$('#reviewPlayer'),time=Number(button.dataset.reviewSeek);if(v&&Number.isFinite(time)&&Number.isFinite(v.duration)&&time<=v.duration)v.currentTime=time;else toast('Choose the video before seeking.')}
}
const RELAY_POLL_MS=300000,RELAY_BUSY_MS=120000;
let relay=null,relayLoading=false,relayAt=0,relayAttemptAt=0,relayError='',rotationStatus=null,rotationAt=0,rotationError='',relayEpoch=0;
function maintenanceDelay(){
 // Read saved owner status only while Users/Recovery is open. No provider
 // polling or new reads are triggered by these maintenance views.
 const busy=tab==='users'&&(rotationStatus?.jobs?.some(j=>['pending','processing'].includes(j.status))||rotationStatus?.accounts?.some(j=>['revoke_pending','generate_pending'].includes(j.status)));
 return relayError||(tab==='users'&&rotationError)||busy?RELAY_BUSY_MS:RELAY_POLL_MS;
}
function maintenanceVisible(){return technicalRead()&&!!data&&canPoll()&&(tab==='users'||(tab==='recovery'&&technicalWrite()))}
function rotationCurrent(){return tab==='users'&&canPoll()&&!!rotationStatus&&!!rotationAt&&!rotationError&&!relayError&&Date.now()-rotationAt<=RELAY_POLL_MS}
function relevantOwnerMaintenance(){
 const missingRotation=tab==='users'&&!rotationError&&!relayError&&(!rotationAt||Date.now()-rotationAt>RELAY_POLL_MS);
 if(!maintenanceVisible()||relayLoading||(!missingRotation&&relayAttemptAt&&Date.now()-relayAttemptAt<maintenanceDelay()))return;
 return readOwnerMaintenance(missingRotation);
}
async function readOwnerMaintenance(force=false){
 if(!maintenanceVisible()||relayLoading||(!force&&relayAttemptAt&&Date.now()-relayAttemptAt<maintenanceDelay()))return;
 const epoch=relayEpoch,role=monitorRole(),mode=accessMode,owns=()=>epoch===relayEpoch&&mode===accessMode&&role===monitorRole()&&technicalRead()&&!!data;
 relayLoading=true;relayAttemptAt=Date.now();if(force)render();
 try{
  const r=await fetch('/api/reliability',{cache:'no-store'});if(!r.ok)throw Error('Saved security status unavailable ('+r.status+')');
  const x=await r.json();if(!owns())return;
  if(!x||!Array.isArray(x.sources)||(technicalWrite()&&!x.queue))throw Error('Incomplete saved technical status');
  relay=x;relayAt=Date.now();relayError='';
  if(tab==='users'&&maintenanceVisible()){
   try{
    const k=await fetch('/api/drive-key/rotations',{cache:'no-store'});if(!k.ok)throw Error('Rotation status unavailable ('+k.status+')');
    const jobData=await k.json();if(!owns())return;if(!Array.isArray(jobData?.jobs))throw Error('Incomplete rotation status');
    rotationStatus=jobData;rotationAt=Date.now();rotationError='';
   }catch(e){if(owns()){rotationError=e.message;if(accessMode==='drive'){rotationStatus=null;rotationAt=0;relay=null;relayAt=0;relayError='Technical access unavailable.';clearProviderTelemetry()}}}
  }
 }catch(e){if(owns()){relayError=e.message;if(accessMode==='drive'){relay=null;relayAt=0;rotationStatus=null;rotationAt=0}}}
 finally{if(epoch===relayEpoch){relayLoading=false;if(maintenanceVisible())render()}}
}
function maintenanceStatus(){
 return '<div class="row"><p class="meta" role="status" aria-live="polite">'+esc(relayLoading?'Checking saved status…':!canPoll()?'Refresh paused'+(relayAt?' · Last confirmed '+fmt(relayAt):''):relayAt?'Last confirmed '+fmt(relayAt):'Waiting for verified status')+'</p><button id="refreshOwnerMaintenance" '+(relayLoading||!canPoll()?'disabled':'')+' aria-busy="'+(relayLoading?'true':'false')+'">Check saved status</button></div>'+(relayError?'<p class="notice">'+esc(relayError)+(relayAt?' · Last confirmed snapshot shown.':'')+'</p>':'')
}
function checkpointControls(){
 if(!technicalWrite())return '';
 const x=relay;
 return card('Private recovery checkpoints',maintenanceStatus()+((x?.checkpoints||[]).length?x.checkpoints.map(c=>'<article class="task"><strong>'+esc(fmt(c.created))+'</strong><p class="meta">'+esc(c.runCount??'—')+' runs</p><button data-checkpoint="'+esc(c.id)+'">Export private checkpoint</button></article>').join(''):'<div class="empty">No confirmed recovery checkpoint metadata.</div>'),'span12');
}
function sessionInfoCard(){
 if(!technicalRead())return '';
 const info=relayError?null:relay?.sessionInfo,stamp=t=>Number.isSafeInteger(t)&&t>0?fmt(t*1000):'Unknown';
 if(!info||!Array.isArray(info.sessions))return card('Device sessions','<p class="meta">Session metadata is not available yet. Older sessions remain unknown until observed; no historical location is inferred.</p>','span12');
 const items=info.sessions.map(s=>{const who=s.scope==='owner'?'Master-key session':technicalLabel(s.profile),location=s.location?[s.location.city,s.location.region,s.location.country].filter(Boolean).join(', '):'',title=[s.device,s.browser,s.os].filter(Boolean).join(' · ')||'Device not observed';return '<article class="task"><div class="row"><strong>'+esc(title)+'</strong>'+pill(s.current?'ok':'pending',s.current?'This device':'Active')+'</div><p class="meta">'+esc(who)+(s.id?' · <span class="mono">'+esc(s.id.slice(0,8))+'</span>':'')+'</p><div class="row"><span class="small">Login '+esc(stamp(s.loginAt))+'</span><span class="small">Last seen '+esc(stamp(s.lastSeen))+'</span><span class="small">Expires '+esc(stamp(s.expires))+'</span></div><p class="small">Approximate location: '+esc(location||'Unavailable')+'</p></article>'}).join('');
 return card('Device sessions','<p class="meta">'+esc(info.total??info.sessions.length)+' active sessions · Last checked '+esc(stamp(info.observedAt))+'</p><p class="small">Browser, OS and device are coarse browser-reported classifications. Location is approximate network-edge information, not GPS. No IP address is stored or shown.</p>'+(Number(info.total)>info.sessions.length?'<p class="notice">Showing '+esc(info.sessions.length)+' of '+esc(info.total)+' active sessions.</p>':'')+(items||'<div class="empty">No active session metadata.</div>'),'span12')
}
function technicalAccountsCard(){
 if(technicalWrite()||!technicalRead())return '';
 return card('Technical account administration','<p class="meta">'+esc(technicalWrite()?'Full technical access':'Read-only technical access')+' · Own Drive inventory remains isolated.</p><button id="refreshMonitorPermissions" '+(monitorPermissionsLoading?'disabled':'')+'>Refresh permissions</button><p class="small" role="status">'+esc(monitorPermissionsError)+'</p>'+((monitorPermissions||[]).map(x=>'<article class="task"><strong>'+esc(x.label||'Registered Drive account')+'</strong>'+monitorPermissionControl(x.profile)+'</article>').join('')||'<div class="empty">No verified account permissions yet.</div>'),'span12')
}
function securityControls(){
 if(!technicalRead())return '';
 const sec=relay?.security||{};
 let out=technicalAccountsCard()+sessionInfoCard()+card('Authenticated sessions',maintenanceStatus()+'<p class="meta">Revocation signs out devices; it does not delete Drive keys, files, or workflow data.</p><div class="task"><strong>Master-key sessions</strong> · '+esc(sec.ownerSessions??'—')+(technicalWrite()?'<br><button data-revoke-scope="owner" '+(sec.ownerSessions===undefined?'disabled':'')+' >Revoke master-key sessions</button>':'')+'</div>'+((sec.driveSessions||[]).map(s=>'<div class="task"><strong>'+esc(technicalLabel(s.profile))+'</strong> · '+esc(s.count??'—')+(technicalWrite()?'<br><button data-revoke-scope="drive" data-revoke-profile="'+esc(s.profile)+'">Revoke profile sessions</button>':'')+'</div>').join('')),'span6');
 out+=card('Drive key rotation · explicit authorized request','<p class="meta">Rotate only the selected active profile. A verified replacement key will be stored in its own Drive; old key and sessions stop working when completed. The operation is asynchronous. No key is displayed here.</p><p class="small">'+esc(rotationAt?'Last confirmed rotation status '+fmt(rotationAt):'Rotation status not yet confirmed')+'</p>'+(rotationError?'<p class="notice">'+esc(rotationError)+' · Key replacement controls disabled until verified.</p>':rotationStatus&&!rotationCurrent()?'<p class="notice">Rotation status is stale; check saved telemetry before requesting replacement.</p>':'')+ (rotationStatus? technicalAccounts().map(p=>'<article class="task"><strong>'+esc(p.label||'Connected profile')+'</strong><br><span class="small">'+esc(p.status||'Connected')+'</span><br><button data-rotate-profile="'+esc(p.id)+'" '+(!technicalWrite()||!rotationCurrent()||!Array.isArray(rotationStatus.accounts)||p.accessKeyRegistered!==true||(rotationStatus.jobs||[]).some(q=>q.profile===p.id&&['pending','processing'].includes(q.status))||rotationStatus.accounts?.some(q=>q.profile===p.id&&q.status!=='registered')?'disabled':'')+'>Request key rotation</button></article>').join(''):'<div class="empty">Rotation service not yet verified.</div>')+(rotationStatus&&Array.isArray(rotationStatus.jobs)?rotationStatus.jobs.slice(0,10).map(q=>'<div class="task"><div class="row"><strong>'+esc(technicalLabel(q.profile))+'</strong>'+pill(q.status||'pending')+'</div><small>'+esc(fmt(q.updated||q.created))+'</small>'+(q.result?'<p class="small">'+esc(q.result)+'</p>':'')+'</div>').join(''):'') ,'span12');
 out+=card('Drive keys · revoke or generate','<p class="meta">Revoke Key immediately disables the selected key and signs out its devices. The private key file is then moved to Drive trash. Generate Key becomes available after cleanup is verified; no automatic re-creation.</p>'+((rotationStatus?.accounts||[]).map(k=>{const p=technicalAccounts().find(x=>x.id===k.profile);if(!p)return '';const enabled=technicalWrite()&&rotationCurrent()&&!k.rotating&&Array.isArray(rotationStatus?.accounts);return '<article class="task"><div class="row"><strong>'+esc(p.label||'Connected profile')+'</strong>'+pill(k.status.replace(/_/g,' '))+'</div>'+(k.result?'<p class="small">'+esc(k.result)+'</p>':'')+'<div class="row"><button data-key-action="revoke" data-key-profile="'+esc(k.profile)+'" '+(enabled&&(k.status==='registered'||k.needsReconnect)?'':'disabled')+'>'+(k.needsReconnect?'Retry revoke':'Revoke Key')+'</button><button data-key-action="generate" data-key-profile="'+esc(k.profile)+'" '+(enabled&&k.status==='revoked'?'':'disabled')+'>Generate Key</button></div></article>'}).join('')||'<div class="empty">No verified key status.</div>'),'span12');
 if(technicalWrite())out+=card('Master key recovery','<p class="meta">Replace the master key with a newly generated local key, then revoke old master-key sessions. Existing Drive keys remain unchanged.</p><button id="recoverMasterKey" '+(!canPoll()?'disabled':'')+'>Replace master key</button>','span12');
 return out;
}
async function recoverMasterKey(){
 if(!technicalWrite()||!canPoll()||stepUpBusy||!confirm('Replace the master key? All old master-key sessions will be revoked. Existing Drive keys remain unchanged.'))return;
 let key,currentKey,currentProof,newProof;
 const roleEpoch=telemetryEpoch,mode=accessMode,actor=data?.actorProfile,owns=()=>technicalWrite()&&canPoll()&&roleEpoch===telemetryEpoch&&mode===accessMode&&actor===data?.actorProfile;
 try{
  if(mode==='owner'){currentKey=await localProofDialog(true);if(!currentKey||!owns())return;const r=await fetch('/auth/challenge',{cache:'no-store'}),c=await r.json();if(!r.ok||!/^[a-f0-9]{64}$/.test(c?.salt||'')||!owns())throw Error('Master challenge unavailable.');currentProof=await deriveConsoleProof(currentKey,c.salt);currentKey=undefined}
  const newSalt=toHex(crypto.getRandomValues(new Uint8Array(32)));key=toBase64Url(crypto.getRandomValues(new Uint8Array(32)));newProof=await deriveConsoleProof(key,newSalt);if(!owns())return;
  const url=URL.createObjectURL(new Blob([key],{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download='master-key.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);key=undefined;
  if(!confirm('Confirm you saved the new master key privately. Its text is the new master sign-in key. Continue with replacement?')||!owns())return;
  const body=mode==='owner'?{confirmed:true,currentProof,newProof,newSalt}:{confirmed:true,newProof,newSalt},path=mode==='owner'?'/api/security/rotate-owner':'/api/security/recover-owner',r=await securityPost(path,body);
  const result=await r.json().catch(()=>null);if(!owns())return;if(!r.ok||result?.ok!==true)throw Error('Master-key replacement was not confirmed. Check access before retrying.');
  toast('Master key replaced. Old master-key sessions revoked.');if(mode==='owner'){discardDashboard('Sign in with the new master key.',true);location.replace('/')}else{await refresh();await readOwnerMaintenance(true)}
 }catch(e){toast(e.message)}finally{key=undefined;currentKey=undefined;currentProof=undefined;newProof=undefined}
}
async function handleOwnerMaintenance(b){
 if(!maintenanceVisible())return;
 if(b.id==='refreshOwnerMaintenance')return readOwnerMaintenance(true);if(b.id==='recoverMasterKey')return recoverMasterKey();
 if(!technicalWrite())return;
 const actionEpoch=telemetryEpoch,actorProfile=data?.actorProfile,owns=()=>technicalWrite()&&canPoll()&&actionEpoch===telemetryEpoch&&actorProfile===data?.actorProfile;
 try{
  if(b.dataset.checkpoint){if(!technicalWrite()||tab!=='recovery'||!relay?.checkpoints?.some(c=>c.id===b.dataset.checkpoint)||!confirm('Download this private workflow checkpoint to this device?'))return;const r=await fetch('/api/reliability/checkpoint?id='+encodeURIComponent(b.dataset.checkpoint),{cache:'no-store'});if(!r.ok)throw Error('Checkpoint unavailable');const snapshot=await r.json();if(owns())downloadLocal(snapshot,'pidailey-private-checkpoint.json');return}
  let url,body;
  if(b.dataset.keyAction){if(tab!=='users'||!rotationCurrent())return;const a=b.dataset.keyAction,k=rotationStatus?.accounts?.find(x=>x.profile===b.dataset.keyProfile),p=technicalAccounts().find(x=>x.id===k?.profile);if(!p||!k||k.rotating||!['revoke','generate'].includes(a))return;if(a==='revoke'&&k.status!=='registered'&&!k.needsReconnect||a==='generate'&&k.status!=='revoked')return;if(!confirm(a==='revoke'?'Revoke the Drive key for '+p.label+' now? All its sessions will stop, and the exact private key file will be moved to Drive trash.':'Generate a new private Drive key for '+p.label+' after verified cleanup?'))return;url='/api/drive-key/lifecycle';body={profile:k.profile,action:a,revision:k.revision,confirmed:true}}else if(b.dataset.rotateProfile){if(tab!=='users')return;const p=technicalAccounts().find(p=>p.id===b.dataset.rotateProfile);if(!p)return;if(p.accessKeyRegistered!==true){toast('Drive key registration has not been verified.');return}if(!rotationCurrent()||!Array.isArray(rotationStatus?.accounts)||!rotationStatus.accounts.some(k=>k.profile===p.id&&k.status==='registered'&&!k.rotating)){toast('Check saved rotation status before requesting replacement.');return}if(!confirm('Request replacement of the private Drive key for '+p.label+'? Existing key and sessions will be revoked once verified.'))return;url='/api/drive-key/rotate';body={profile:p.id,confirmed:true}}else if(b.dataset.revokeScope){if(tab!=='users')return;const scope=b.dataset.revokeScope;if(!['owner','drive'].includes(scope)||(scope==='owner'&&!technicalWrite())||(scope==='drive'&&!technicalAccounts().some(p=>p.id===b.dataset.revokeProfile))||!confirm(scope==='owner'?'Revoke all master-key sessions? Every master-key device must sign in again.':'Revoke all sessions for this Drive profile? Its key remains valid.'))return;url='/api/security/revoke';body={scope,confirmed:true};if(scope==='drive')body.profile=b.dataset.revokeProfile}
  else return;
  const r=await securityPost(url,body);if(!owns())return;if(!r.ok){const err=await r.json().catch(()=>({}));throw Error(err.nextAttempt?'Provider cooldown until '+fmt(err.nextAttempt):err.error||'Request not applied ('+r.status+')')}toast('Confirmed request accepted.');if(body.scope==='owner'&&accessMode==='owner'){await fetch('/auth/lock',{method:'POST'});location.replace('/');return}if(accessMode==='drive'&&body.profile===data?.actorProfile&&(body.scope==='drive'||body.action==='revoke')){discardDashboard('Your session is no longer authorized.',true);location.replace('/');return}relayAttemptAt=0;await readOwnerMaintenance(true)
 }catch(e){toast(e.message)}
}
function clearPrivateDesk(){
 if(typeof cancelStepUp==='function')cancelStepUp();if(typeof clearPushConfig==='function')clearPushConfig();
 for(const f of reviewFiles.values()){if(f.url)URL.revokeObjectURL(f.url);if(f.captionUrl)URL.revokeObjectURL(f.captionUrl)}
 reviewFiles.clear();drafts.clear();draftRevisions.clear();relayEpoch++;relay=null;relayLoading=false;relayAt=0;relayAttemptAt=0;relayError='';rotationStatus=null;rotationAt=0;rotationError='';clearProviderTelemetry();if(typeof clearMonitorPermissions==='function')clearMonitorPermissions();
}
function draftUserEditing(){
 const focus=document.activeElement;
 return tab==='review'&&!!(focus?.closest?.('#body input,#body textarea,#body select')||($('#reviewPlayer')&&!$('#reviewPlayer').paused));
}

function mobileSections(){return window.matchMedia?.('(max-width: 860px)')?.matches===true}
function updateSectionGroups(){document.querySelectorAll('.nav-group').forEach(g=>{g.hidden=!Array.from(g.querySelectorAll('[data-tab]')).some(b=>!b.hidden)})}
function setSectionMenu(open,focusTarget=''){
 const sidebar=$('#section-sidebar'),trigger=$('#section-menu');if(!sidebar||!trigger)return false;
 const on=!!open&&mobileSections()&&appOpen&&!studioLocked;
 sidebar.dataset.menuOpen=on?'true':'false';trigger.setAttribute('aria-expanded',String(on));trigger.setAttribute('aria-label',on?'Close sections':'Open sections');
 if(on&&focusTarget==='active'){const nav=$('#section-nav');const target=nav?.querySelector('[aria-current="page"]:not([hidden])')||nav?.querySelector('[data-tab]:not([hidden])');target?.focus?.()}
 else if(!on&&focusTarget==='toggle'&&mobileSections())trigger.focus?.();
 else if(!on&&focusTarget==='heading')$('#heading')?.focus?.();
 return on
}
function sectionMenuOpen(){return $('#section-sidebar')?.dataset.menuOpen==='true'}
function render(){if(!data||!appOpen)return;if(tab!=='api'||!technicalRead())clearApiEphemeral();const previousVideo=$('#reviewPlayer'),previousTime=previousVideo?.currentTime||0,previousUrl=previousVideo?.getAttribute('src');const w=data.workspace;$('#sync').textContent=w?.syncedAt?'Updated '+fmt(w.syncedAt)+' · auto refresh':'Awaiting first sync';$('#profiles').disabled=!technicalWrite();$('#profiles').innerHTML=(data.profiles||[]).length?data.profiles.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===profile?'selected':'')+'>'+esc(p.label)+'</option>').join(''):'<option value="workspace">No connected Drive users</option>';$('#runSelect').innerHTML=(w?.runs||[]).map((r,i)=>'<option value="'+i+'" '+(i===runIndex?'selected':'')+'>'+esc(r.topic||r.run)+'</option>').join('');$('#runSelect').classList.toggle('hidden',!(w?.runs||[]).length);const names={dashboard:'Pipeline',live:'Live status',handoffs:'Handoffs',assignments:'Assignments',recovery:'Recovery',qa:'Quality',analytics:'Analytics',cloudflare:'Resource Monitor',api:'API Monitor',users:'Drive users',...STUDIO_NAMES};if(!Object.hasOwn(names,tab)||!viewAllowed(tab))tab='dashboard';$('#heading').textContent=names[tab];const hideSync=['cloudflare','api'].includes(tab)||(tab==='live'&&technicalWrite());$('#refresh').hidden=hideSync;$('#refresh').textContent=technicalWrite()?'Sync now':'Refresh';document.querySelectorAll('[data-tab]').forEach(el=>{el.classList.toggle('active',el.dataset.tab===tab);if(el.closest('.nav')){if(el.dataset.tab===tab)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')}el.hidden=!viewAllowed(el.dataset.tab)});updateSectionGroups();$('#body').innerHTML=({dashboard:current,live,handoffs,assignments,recovery,qa,analytics,cloudflare,api:apiMonitor,users,agents,review}[tab]||current)();if(technicalWrite()&&tab==='review'&&$('#styleLibrary'))mountStyles($('#styleLibrary'),previewCatalog,desk().library,{runs:data.workspace?.runs||[],save:()=>savedDesk('save'),reload:()=>savedDesk('load')});if(technicalRead()&&tab==='users')$('#body').insertAdjacentHTML('beforeend',securityControls());if(technicalWrite()&&tab==='recovery')$('#body').insertAdjacentHTML('beforeend',checkpointControls());if(monitorNativeAccess()&&(tab==='live'||tab==='cloudflare'))$('#body').insertAdjacentHTML('beforeend',nativeStatusCard());const vid=$('#reviewPlayer');if(vid&&previousTime>0&&vid.getAttribute('src')===previousUrl){vid.addEventListener('loadedmetadata',()=>{try{vid.currentTime=Math.min(previousTime,vid.duration)}catch{}},{once:true})}if(!technicalWrite())document.querySelectorAll('#body [data-kind]:not([data-kind=refresh]),#body #reassignButton,#body #enableNotifications,#body #testNotifications,#body #disableNotifications,#body #assignRun,#body #assignTask,#body #assignAgent').forEach(el=>el.disabled=true);if(tab==='dashboard')requestAnimationFrame(drawGraph);if(['cloudflare','api'].includes(tab))refreshInfra();if(tab==='users'&&technicalRead())refreshMonitorPermissions();relevantOwnerMaintenance()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.id==='verifyDiscordBot'){verifyDiscordBot();return}if(b.dataset.discordAction){discordNotificationAction(b.dataset.discordAction);return}if(b.dataset.gatewayAction){gatewayAction(b.dataset.gatewayAction);return}if(b.dataset.tab){if(!viewAllowed(b.dataset.tab))return;if(tab==='users'&&b.dataset.tab!=='users')clearMonitorPermissions();if(tab==='api'&&b.dataset.tab!=='api')clearApiEphemeral();tab=b.dataset.tab;const closeMobile=sectionMenuOpen();render();if(closeMobile)setSectionMenu(false,'heading');if(canPoll()&&Date.now()-lastPoll>=pollDelay())refresh();relevantNative()}if(technicalRead()){if(b.id==='refreshMonitorPermissions'){refreshMonitorPermissions(true);return}if(b.dataset.monitorApply){applyMonitorPermission(b.dataset.monitorApply);return}if(b.id==='refreshOwnerMaintenance'||b.id==='recoverMasterKey'||b.dataset.revokeScope||b.dataset.rotateProfile||b.dataset.keyAction||b.dataset.checkpoint){handleOwnerMaintenance(b);return}}if(technicalWrite()){if(b.id==='useCurrentTime'||b.id==='exportReview'||b.id==='addReviewNote'||b.dataset.reviewRemove!==undefined||b.dataset.reviewSeek!==undefined){handleReview(b);return}}if(b.dataset.node){selectedNode=b.dataset.node;render();if(window.innerWidth<=1100)requestAnimationFrame(()=>document.querySelector('.inspector')?.scrollIntoView({block:'start',behavior:'instant'}))}if(b.id==='backGraph')document.querySelector('.canvas')?.scrollIntoView({block:'start',behavior:'instant'});if(b.dataset.flow){flowMode=b.dataset.flow;localStorage.setItem('pidailey-flow-mode',flowMode);render()}if(b.dataset.profile)switchProfile(b.dataset.profile);if(b.id==='enableNotifications')enablePush();if(b.id==='testNotifications')testPush();if(b.id==='disableNotifications')disablePush();if(b.id==='requestAccountSync'){requestAccountSync();return}if(b.dataset.kind)request(b.dataset.kind,b.dataset.value||'');if(b.id==='refresh'){if(technicalWrite())sourceSync('all');else refresh();}if(b.id==='refreshCloudflare'&&monitorRole()==='full'&&tab==='cloudflare')sourceSync('cloudflare');if(b.id==='refreshSavedMonitor'&&monitorAccess()&&tab==='cloudflare')refreshInfra(true);if(b.id==='refreshApiUsage'&&monitorAccess()&&tab==='api')refreshInfra(true);if(b.dataset.openRun){let i=(data?.workspace?.runs||[]).findIndex(r=>r.run===b.dataset.openRun);if(i>=0){runIndex=i;selectedNode=null;tab='dashboard';render()}}if(technicalWrite()&&b.id==='reassignButton'){const m=assignmentModel();if(m.run&&m.step&&m.agents.includes(assignmentAgent))request('reassign',m.step.id+':'+assignmentAgent,m.run,'Reassign '+m.step.label+' in '+(m.run.topic||m.run.run)+' from '+m.step.agent+' to '+assignmentAgent)}});
$('#profiles').addEventListener('change',e=>switchProfile(e.target.value));$('#runSelect').addEventListener('change',e=>{runIndex=Number(e.target.value);selectedNode=null;render()});document.addEventListener('change',e=>{if(e.target.id==='gatewayProvider'){setGatewayPreference(e.target.value);return}if(technicalWrite()&&tab==='api'&&(e.target.dataset.discordCategory||e.target.id==='discord-notice-enabled')){if(e.target.id==='discord-notice-enabled')discordDraftEnabled=!!e.target.checked;else if(Object.hasOwn(discordCategoryLabels,e.target.dataset.discordCategory)){const k=e.target.dataset.discordCategory;discordDraftCategories=e.target.checked?[...new Set([...discordDraftCategories,k])]:discordDraftCategories.filter(x=>x!==k)}render();return}if(technicalWrite()&&e.target.dataset.monitorMode&&monitorModes.includes(e.target.value)&&monitorPermissions?.some(x=>x.profile===e.target.dataset.monitorMode)){pendingMonitorModes.set(e.target.dataset.monitorMode,e.target.value);render();return}if(technicalWrite()&&(e.target.id==='reviewFile'||e.target.id==='reviewCaption')){loadReviewFile(e.target.files?.[0],e.target.id==='reviewCaption');return}if(technicalWrite()&&e.target.id==='assignRun'){assignmentRunId=e.target.value;assignmentStepId='';assignmentAgent='';render()}if(technicalWrite()&&e.target.id==='assignTask'){assignmentStepId=e.target.value;assignmentAgent='';render()}if(technicalWrite()&&e.target.id==='assignAgent'){assignmentAgent=e.target.value;render()}});document.addEventListener('input',e=>{if(technicalWrite()&&['reviewTime','reviewSeverity','reviewNote'].includes(e.target.id)){const m=reviewModel();if(m)(m.model.reviewFields[m.key]||={})[e.target.id.replace('review','').toLowerCase()]=e.target.value;return}});document.addEventListener('focusout',()=>{if(draftRefreshPending)setTimeout(()=>{if(!draftUserEditing()){draftRefreshPending=false;render()}},0)});function resumeVisible(){pauseInfraIdentity();if(!canPoll())return;refresh();relevantNative(true);if(monitorAccess()&&['cloudflare','api'].includes(tab))refreshInfra(false,true);relevantOwnerMaintenance()}

function consoleWantsApp(){const q=new URLSearchParams(location.search);return q.get('app')==='pidailey'||['cloudflare','api','reliability','planner','planning'].includes(q.get('view'))||location.pathname==='/stats'}
function clearConsoleView(){
 const video=$('#reviewPlayer');if(video)video.pause();
 // Keep local draft maps and chosen media in memory, but remove every
 // rendered private snapshot and reject any late provider reads while away.
 data=null;lastPoll=0;nextPoll=0;pollError=false;relayEpoch++;relay=null;relayLoading=false;relayAt=0;relayAttemptAt=0;relayError='';rotationStatus=null;rotationAt=0;rotationError='';clearProviderTelemetry();if(typeof clearMonitorPermissions==='function')clearMonitorPermissions();
 $('#profiles').textContent='';$('#runSelect').textContent='';$('#runSelect').classList.add('hidden');$('#body').innerHTML='<section class="card span12"><h2>Connecting to Pidailey Workflow</h2><p>Checking your current authorized workspace…</p></section>';
 $('#heading').textContent='Pidailey Workflow';$('#sync').textContent='Checking workspace access…';
}
function showConsoleRoute(open,writeHistory=false){
 if(studioLocked)return;
 const home=$('#console-home'),shell=$('#workflow-shell');if(!home||!shell)return;
 const changed=appOpen!==open||shell.hidden===open;
 if(changed){consoleRouteEpoch++;appOpen=open;clearConsoleView();if(typeof setSectionMenu==='function')setSectionMenu(false)}
 home.hidden=open;shell.hidden=!open;document.title=open?'Pidailey Workflow | Subhajit’s Console':'Subhajit’s Console';
 if(writeHistory){history.pushState(null,'',open?'/?app=pidailey':'/')}
 if(open){const q=new URLSearchParams(location.search);if(location.pathname==='/stats'||q.get('view')==='cloudflare')tab='cloudflare';else if(q.get('view')==='api')tab='api';else if(['reliability','planner','planning'].includes(q.get('view'))){tab='dashboard';history.replaceState?.(null,'','/?app=pidailey')}else if(changed||writeHistory)tab='dashboard';resumeVisible();if(writeHistory)$('#heading').focus?.()}else if(writeHistory)$('#open-pidailey').focus?.();
}
$('#open-pidailey')?.addEventListener('click',()=>showConsoleRoute(true,true));$('#back-console')?.addEventListener('click',()=>showConsoleRoute(false,true));
$('#section-menu')?.addEventListener('click',()=>setSectionMenu(!sectionMenuOpen(),sectionMenuOpen()?'toggle':'active'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sectionMenuOpen()){e.preventDefault();setSectionMenu(false,'toggle')}});
document.addEventListener('click',e=>{const sidebar=$('#section-sidebar');if(sectionMenuOpen()&&sidebar&&!sidebar.contains(e.target))setSectionMenu(false,sidebar.contains(document.activeElement)?'toggle':'')});
window.addEventListener('popstate',()=>showConsoleRoute(consoleWantsApp()));

// The lock page's one-navigation resume marker is never part of the user's URL.
{const q=new URLSearchParams(location.search);if(q.has('_resume')){q.delete('_resume');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q.toString():''))}}
showConsoleRoute(consoleWantsApp());setInterval(()=>{updatePulse();if(!canPoll())return;if(!loading&&Date.now()>=nextPoll)refresh();relevantNative();if(['cloudflare','api'].includes(tab))refreshInfra();relevantOwnerMaintenance()},1000);document.addEventListener('visibilitychange',()=>{if(canPoll())resumeVisible();else{pauseInfraIdentity();if(technicalWrite()&&typeof clearConsoleView==='function'){consoleRouteEpoch++;clearPrivateDesk();clearConsoleView()}updatePulse()}});window.addEventListener('online',resumeVisible);window.addEventListener('offline',()=>{pauseInfraIdentity();if(technicalWrite()&&typeof clearConsoleView==='function'){consoleRouteEpoch++;clearPrivateDesk();clearConsoleView()}updatePulse();if(technicalRead()&&['users','recovery'].includes(tab))render()});
let resizeTimer;window.addEventListener('resize',()=>{if(!mobileSections())setSectionMenu(false);clearTimeout(resizeTimer);resizeTimer=setTimeout(drawGraph,90)});
const supportsPush=()=>('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
if('serviceWorker' in navigator)pushReady=navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null);
function pushActor(){const epoch=telemetryEpoch,role=monitorRole(),mode=accessMode,actor=data?.actorProfile;return ()=>role==='full'&&technicalWrite()&&canPoll()&&epoch===telemetryEpoch&&mode===accessMode&&actor===data?.actorProfile}
function clearPushConfig(){pushConfigEpoch++;pushConfig=null;pushConfigLoading=false}
function ensurePushConfig(){if(!technicalWrite()||!canPoll()||pushConfig||pushConfigLoading)return;const owns=pushActor(),epoch=pushConfigEpoch;pushConfigLoading=true;fetch('/api/push/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>{if(owns()&&epoch===pushConfigEpoch)pushConfig=x}).catch(()=>{}).finally(()=>{if(epoch===pushConfigEpoch)pushConfigLoading=false})}
function pushBytes(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),x=>x.charCodeAt(0))}
async function pushPost(path,body){const r=await fetch('/api/push/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error||d.message||'Push service unavailable');return d}
async function enablePush(){const owns=pushActor();if(!owns())return;ensurePushConfig();if(!supportsPush()){toast('On iPhone: Safari Share → Add to Home Screen, then open the icon and enable push.');return}
 if(!pushConfig?.available||!pushReady){toast('Push service is loading. Refresh and try again.');return}
 try{const permission=await Notification.requestPermission();if(!owns())return;if(permission!=='granted'){toast('Notifications not enabled. Check your device settings.');return}
 const reg=await pushReady;if(!owns())return;if(!reg)throw Error('Service worker not ready');
 let sub=await reg.pushManager.getSubscription();if(!owns())return;if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushBytes(pushConfig.publicKey)});
 if(!owns())return;await pushPost('subscribe',sub.toJSON());if(owns())toast('Background push enabled on this device. Tap Send test to verify.');}catch(e){if(owns())toast(e.message||'Unable to enable push')}}
async function testPush(){const owns=pushActor();if(!owns())return;try{const reg=await pushReady;if(!owns())return;const sub=await reg?.pushManager.getSubscription();if(!owns())return;if(!sub)throw Error('Enable push on this device first');let d=await pushPost('test',{endpoint:sub.endpoint});if(owns())toast(d.message+'. Check your notifications.')}catch(e){if(owns())toast(e.message)}}
async function disablePush(){const owns=pushActor();if(!owns())return;try{const reg=await pushReady;if(!owns())return;const sub=await reg?.pushManager.getSubscription();if(!owns())return;if(sub){await pushPost('unsubscribe',{endpoint:sub.endpoint});if(!owns())return;await sub.unsubscribe()}if(owns())toast('Push disabled on this device.')}catch(e){if(owns())toast(e.message)}}

`;
const lockClient="\n;for(const id of ['lock-studio','lock-mobile'])document.getElementById(id)?.addEventListener('click',async e=>{e.preventDefault();studioLocked=true;accessMode='unknown';data=null;clearPrivateDesk();document.getElementById('body').textContent='Locking Studio…';document.getElementById('profiles').textContent='';document.getElementById('runSelect').textContent='';try{const response=await fetch('/auth/lock',{method:'POST'});if(!response.ok)throw Error('Lock failed');location.replace('/')}catch{document.getElementById('body').textContent='Lock not confirmed. Retry Lock when connected.'}});";

export {client,lockClient};
