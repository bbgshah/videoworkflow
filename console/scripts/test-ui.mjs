import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const app=readFileSync(new URL('../pages/app.js',import.meta.url),'utf8'), html=readFileSync(new URL('../pages/index.html',import.meta.url),'utf8'), css=readFileSync(new URL('../pages/studio.css',import.meta.url),'utf8');
// A stale operator environment must not turn the historical fixture into a
// deployable full frontend or modify the synthetic outputs.
const fixtureFiles=['index.html','key.js','app.js','studio.css'];
const fixtureBytes=fixtureFiles.map(name=>readFileSync(new URL('../pages/'+name,import.meta.url)));
for(const obsoleteOrigin of ['https://console.example.invalid','https://studio.example.invalid/path','']){
  const result=spawnSync(process.execPath,['--import',fileURLToPath(new URL('./test-workers-runtime.mjs',import.meta.url)),fileURLToPath(new URL('./build-pages.mjs',import.meta.url))],
    {encoding:'utf8',env:{PIDAILEY_BACKEND_ORIGIN:obsoleteOrigin},timeout:10000});
  assert.equal(result.status,1);
  assert.match(result.stderr,/Legacy static regression fixture cannot use a real backend origin/);
  for(const [i,name] of fixtureFiles.entries())assert.deepEqual(readFileSync(new URL('../pages/'+name,import.meta.url)),fixtureBytes[i]);
}
assert(fixtureBytes[1].includes('https://studio.example.invalid'));
console.log('PASS: obsolete real-origin static builds denied before regenerating fixture assets.');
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
const statsContext=vm.createContext({accessMode:'owner',data:{role:'full',access:'owner'},canPoll:()=>true,NATIVE_POLL_MS:60000,INFRA_POLL_MS:300000,esc:x=>String(x),fmt:x=>x,card:(name,body)=>'<h2>'+name+'</h2>'+body,stat:(v,t)=>String(v)+' '+t,pill:(x,t)=>t,fetch(){throw Error('Unexpected test request')}});
Object.assign(statsContext,{AbortController,setTimeout,clearTimeout});vm.runInContext(statsCode,statsContext);
const fixture={status:'ok',checkedAt:new Date().toISOString(),window:{todayUTC:'2026-12-25',start:'2026-12-25T06:00:00Z',end:'2026-12-26T06:00:00Z'},workers:{count:1,today:{requests:42},last24h:{requests:42,errors:0,subrequests:2,cpuP50Ms:2.4,cpuP99Ms:8.9},studio:{requests:12,errors:0,cpuP50Ms:1.2,cpuP99Ms:6.8},hourly:[{time:'2026-12-25T21:00Z',requests:42,cpuP50Ms:2.1,cpuP99Ms:9.2},{time:'2026-12-25T22:00Z',requests:0,cpuP50Ms:null,cpuP99Ms:null}],outcomes:[{status:'success',requests:42,errors:0}],items:[{name:'synthetic-worker',publicEndpoint:true}]},d1:{count:1,storageBytes:131072,days:[{date:'2026-12-25',database:'example',rowsRead:88,rowsWritten:11,readQueries:5,writeQueries:2,p90Ms:0.5}],items:[]},limits:{requestsDaily:100000,d1ReadsDaily:5000000,d1WritesDaily:100000,d1StorageBytes:5000000000,cpuMs:10},deployments:[],cron:[],build:{has_reached_build_minutes_limit:false}};
statsContext.fixture=fixture;vm.runInContext('infra=fixture',statsContext);
const statsHtml=vm.runInContext('cloudflare()',statsContext);
const apiStats=vm.runInContext('apiMonitor()',statsContext);
for(const part of ['Cloudflare usage','Workers · UTC day','42 Account UTC-day requests','— Account UTC-day errors','Workers · rolling 24h','42 Requests','0 Invocation errors','2 Subrequests','12 Studio requests','2.4 ms Account CPU p50','6.8 ms Studio CPU p99','5 Observed UTC-day read queries','2 Observed UTC-day write queries','88 Observed UTC-day rows read','11 Observed UTC-day rows written','128.0 KiB D1 storage inventory','Not reached Worker build limit status','Reported D1 activity (up to 7 days)','Observed database-day sums are not account-wide totals','Studio is a subset of account activity','https://dash.cloudflare.com/','https://github.com/settings/developers','https://docs.github.com/en/rest/rate-limit/rate-limit','https://console.cloud.google.com/apis/dashboard','https://discord.com/developers/applications','https://app.vidiq.com/','https://dashboard.uptimerobot.com/'])assert(apiStats.includes(part),part);
const providerLinks=vm.runInContext('providerUsageDashboards()',statsContext);for(const label of ['GitHub','Google APIs · Drive, Gmail, Sheets, Calendar, Docs, YouTube','vidIQ MCP','UptimeRobot'])assert(providerLinks.includes('<strong>'+label+'</strong><div class="source-links">'),label);for(const note of ['Native cumulative API count not observed; any available rate-window observation is shown separately to authorized owner.', 'Native project usage not observed; owning-project access is required, including for connector-managed quotas.', 'Native API usage not observed; the separate owner-only verification checks identity, not billing or counts.', 'Native API call counts not observed; any available credit balance is shown separately to authorized owner.', 'Native API usage not observed.'])assert(!providerLinks.includes(note),note);assert(!providerLinks.includes('<p class="small">'));for(const url of ['https://github.com/settings/developers','https://docs.github.com/en/rest/rate-limit/rate-limit','https://console.cloud.google.com/apis/dashboard','https://app.vidiq.com/','https://dashboard.uptimerobot.com/'])assert(providerLinks.includes(url),url);assert(!providerLinks.includes('Discord developer portal'));assert(!providerLinks.includes('<strong>Discord</strong>'));
assert(!apiStats.includes('54 Requests'));assert(!apiStats.includes('0 Account UTC-day errors'));assert(apiStats.includes('referrerpolicy="no-referrer"'));assert(apiStats.includes('<h2>Discord</h2>'));assert(!apiStats.includes('<h2>Discord bot identity</h2>'));assert.equal(apiStats.split('<h2>Discord</h2>').length-1,1);assert.equal(apiStats.split('Discord developer portal').length-1,1);assert(apiStats.includes('Native Discord API usage: unavailable.'));
const unknownUsage={...fixture,workers:{today:{requests:0,errors:null,subrequests:null},last24h:{requests:null,errors:null,cpuP50Ms:null},studio:{}},d1:{storageBytes:null,days:[{date:'2026-12-25',database:'one',rowsRead:0,rowsWritten:null,readQueries:0,writeQueries:null},{date:'2026-12-25',database:'two',rowsRead:3,rowsWritten:9,readQueries:null,writeQueries:2}]},build:{}};
statsContext.unknownUsage=unknownUsage;vm.runInContext('infra=unknownUsage',statsContext);const unknownHtml=vm.runInContext('apiMonitor()',statsContext);
for(const part of ['0 Account UTC-day requests','— Account UTC-day errors','— Requests','— Account CPU p50','3 Observed UTC-day rows read','— Observed UTC-day rows written','— Observed UTC-day read queries','— Observed UTC-day write queries','— D1 storage inventory','Unavailable Worker build limit status'])assert(unknownHtml.includes(part),part);
unknownUsage.d1.days.push({...unknownUsage.d1.days[0]});assert(vm.runInContext('apiMonitor()',statsContext).includes('— Observed UTC-day rows read'));
statsContext.accessMode='drive';for(const role of ['full','read_only','none']){statsContext.data={access:'drive',role:role,monitorAccess:role};const page=vm.runInContext('apiMonitor()',statsContext);assert.equal(page.includes('Cloudflare usage'),role!=='none');assert.equal(page.includes('Verify Discord bot'),role==='full');assert.equal(page.includes('Discord developer portal'),role!=='none');assert.equal(page.includes('Native Discord API usage: unavailable.'),role!=='none');assert.equal(page.includes('Provider dashboards'),role!=='none')};statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};statsContext.data={role:'full',access:'owner'};vm.runInContext('infra=fixture',statsContext);
console.log('PASS: consolidated API Monitor uses same saved Cloudflare snapshot, observed UTC-day and rolling metrics, null/zero handling, scoped D1 query data, fixed provider links and role gating; no new reads.');
const nowObservation=new Date().toISOString(),pastReset=new Date(Date.now()-1000).toISOString(),futureReset=new Date(Date.now()+3600000).toISOString();
const ownerObservations={schema:1,observedAt:nowObservation,github:{source:'github_oauth_rate_limit',period:'current_rate_limit_window',observedAt:nowObservation,stale:true,status:'stale',buckets:{core:{limit:100,used:3,remaining:97,resetAt:futureReset,stale:false,status:'observed'},graphql:{limit:50,used:0,remaining:50,resetAt:pastReset,stale:false,status:'observed'},search:null,code_search:{limit:5,used:5,remaining:0,resetAt:futureReset,stale:false,status:'observed'}}},drive:{source:'drive_storage_quota',period:'point_in_time',observedAt:nowObservation,stale:false,status:'observed',accounts:[{id:'drive-1',observedAt:nowObservation,limitBytes:100,usageBytes:120,usageInDriveBytes:40,usageInDriveTrashBytes:5,stale:false,status:'observed',email:'not-displayed@example.test'},{id:'drive-2',observedAt:nowObservation,limitBytes:null,usageBytes:0,usageInDriveBytes:0,usageInDriveTrashBytes:0,stale:false,status:'observed'}]},vidiq:{source:'vidiq_credit_balance',period:'current_credit_balance',observedAt:nowObservation,type:'limited',totalCredits:12,renewableCredits:7,maxRenewableCredits:10,addOnCredits:5,maxAddOnCredits:10,renewableResetsAt:pastReset,stale:false,status:'observed'}};
fixture.providerObservations=ownerObservations;let directApi=vm.runInContext('apiMonitor()',statsContext);for(const part of ['GitHub · API rate windows','Core REST','100 Observed window limit','3 Observed window used','97 Observed window remaining','0 Observed window remaining','Window reset since observation','No verified counts for this resource family','Google Drive · storage quota','Drive account 1','100 B Storage limit','120 B Storage usage','40 B Usage in Drive','5 B Usage in Drive trash','Drive account 2','Unavailable Storage limit','0 B Storage usage','vidIQ · credit balance','12 Credits balance','7 Renewable credits','10 Renewable credit limit','5 Add-on credits','Renewal passed since observation','Last observation stale'])assert(directApi.includes(part),part);assert(!directApi.includes('not-displayed@example.test'));assert(!directApi.includes('150 Observed window limit'));
for(const role of ['full','read_only','none']){statsContext.accessMode='drive';statsContext.data={access:'drive',role:role,monitorAccess:role};directApi=vm.runInContext('apiMonitor()',statsContext);for(const privateLabel of ['GitHub · API rate windows','Google Drive · storage quota','vidIQ · credit balance','97 Observed window remaining','120 B Storage usage','12 Credits balance'])assert.equal(directApi.includes(privateLabel),role!=='none',privateLabel)}
statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};statsContext.data={role:'full',access:'owner'};ownerObservations.vidiq={...ownerObservations.vidiq,type:'unlimited',totalCredits:null,renewableCredits:null,maxRenewableCredits:null,renewableResetsAt:null};directApi=vm.runInContext('apiMonitor()',statsContext);assert(directApi.includes('Unlimited as reported Credits balance'));assert(!directApi.includes('0 Credits balance'));delete fixture.providerObservations;assert(!vm.runInContext('apiMonitor()',statsContext).includes('GitHub · API rate windows'));
console.log('PASS: authenticated Full/Read-only numeric GitHub window families, Drive storage quotas and vidIQ credits; individual reset expiry, unknown/zero and overquota semantics, no identity/aggregate leak.');
const pairedDrive={source:'drive_storage_quota_verified',period:'point_in_time',observedAt:nowObservation,accounts:[{...ownerObservations.drive.accounts[0],email:'paired-a@example.test'},{...ownerObservations.drive.accounts[1],email:'paired-b@example.test'}]};
fixture.driveProviderObservations=pairedDrive;fixture.providerObservations=ownerObservations;
for(const role of ['owner','full','read_only','none']){
 statsContext.accessMode=role==='owner'?'owner':'drive';statsContext.data=role==='owner'?{role:'full',access:'owner'}:{access:'drive',role:role,monitorAccess:role};const page=vm.runInContext('apiMonitor()',statsContext),allowed=['owner','full'].includes(role);
 for(const part of ['paired-a@example.test','paired-b@example.test'])assert.equal(page.includes(part),allowed,role+' '+part);
 for(const part of ['120 B Storage usage','Google Drive · storage quota','GitHub · API rate windows','vidIQ · credit balance'])assert.equal(page.includes(part),role!=='none',role+' '+part);
 assert.equal(page.includes('Drive account 1'),role==='read_only');
}
statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};statsContext.data={role:'full',access:'owner'};
pairedDrive.accounts[0].stale=true;assert(!vm.runInContext('apiMonitor()',statsContext).includes('paired-a@example.test'));pairedDrive.accounts[0].stale=false;
pairedDrive.accounts[0].observedAt=new Date(Date.now()-6*3600000-1000).toISOString();assert(!vm.runInContext('apiMonitor()',statsContext).includes('paired-a@example.test'));pairedDrive.accounts[0].observedAt=nowObservation;
pairedDrive.accounts[0].email='<img src=x onerror=alert(1)>';assert(!vm.runInContext('apiMonitor()',statsContext).includes('onerror=alert(1)'));pairedDrive.accounts[0].email='paired-a@example.test';
pairedDrive.accounts[1].email='paired-a@example.test';assert(!vm.runInContext('apiMonitor()',statsContext).includes('paired-a@example.test'));pairedDrive.accounts[1].email='paired-b@example.test';
delete fixture.driveProviderObservations;delete fixture.providerObservations;
console.log('PASS: Full-only verified Drive email; Read-only receives safe paired numeric aliases and other provider numbers; None denied, stale/invalid/duplicate identities hidden, no historical alias join.');



const storageCard=vm.runInContext('storageUsedCard(fixture.d1.storageBytes)',statsContext);
assert(storageCard.includes('128.0 KiB used'));assert(!storageCard.includes(' / '));assert(!storageCard.includes('progressbar'));assert(!storageCard.includes('%'));assert(!statsHtml.includes('4.66 GiB'));assert(statsHtml.includes('128.0 KiB used'));assert.equal(fixture.limits.d1StorageBytes,5000000000);
assert(vm.runInContext('storageUsedCard(0)',statsContext).includes('0 B used'));assert(vm.runInContext('storageUsedCard(303104)',statsContext).includes('296.0 KiB used'));
for(const v of ['undefined','null','NaN','-1']){const html=vm.runInContext('storageUsedCard('+v+')',statsContext);assert(html.includes('Unavailable'));assert(!html.includes(' used'));}

for(const part of ['Resource Monitor','Workers · last 24 hours','42 Requests','12 Studio requests','Request activity','Free-tier quota reference','D1 query activity','0.04%','Cloudflare dashboard','2.4 ms Account CPU p50','6.8 ms Studio CPU p99','CPU time by observed hour','Configured hardware profile','Configured profile','128 GB','NVIDIA RTX PRO 6000 Blackwell Workstation Edition','96 GB GDDR7','Intel Xeon Platinum 8592+','64 cores / 128 threads','12 TB','UTC observation window: 2026-12-25T06:00:00Z','5 Read queries today','128.0 KiB Inventory storage','0.5 ms','Billing plan and quota limits are not independently verified.'])assert(statsHtml.includes(part),part);
assert(html.includes('data-tab="cloudflare" hidden><b>☁</b> Resource Monitor'));assert(html.includes('data-tab="api" hidden><b>≋</b> API Monitor'));assert(app.includes("location.pathname==='/stats'"));
for(const removed of ['CPU budget used','Active per-request CPU limit not verified','CPU time ÷ verified per-request CPU limit × 100','GPU / VRAM','No GPU telemetry','Hardware availability','CPU utilization / cores','Cloudflare Workers are serverless','local VM telemetry','Not reported by current source'])assert(!statsHtml.includes(removed),removed);assert(statsHtml.includes('CPU execution'));assert(statsHtml.includes('D1 storage'));assert(!statsHtml.includes('89%'));assert(statsHtml.includes('performance-layout'));assert(statsHtml.includes('Latest reported resource values'));assert(statsHtml.includes('plot-grid'));assert(statsHtml.includes('class="plot-trace"'));assert(statsHtml.includes('D1 row activity · observed UTC days'));assert(statsHtml.includes('2026-12-25T00:00:00.000Z'));assert(statsHtml.includes('Exact observations'));assert(css.includes('@media(max-width:760px){.performance-layout{grid-template-columns:1fr}'));
const gaps=[{time:'2026-12-25T21:00:00Z',cpuP50Ms:2,cpuP99Ms:5},{time:'2026-12-25T22:00:00Z',cpuP50Ms:null,cpuP99Ms:0},{time:'2026-12-26T00:00:00Z',cpuP50Ms:3,cpuP99Ms:7}];
statsContext.gaps=gaps;const gapPlot=vm.runInContext('cpuHourlyChart(gaps)',statsContext);
const traces=[...gapPlot.matchAll(/class="plot-trace"[^>]*d="([^"]+)"/g)].map(x=>x[1]);assert.equal(traces.length,2);assert.equal((traces[0].match(/M/g)||[]).length,2);assert(!traces[0].includes('L'));assert.equal((traces[1].match(/M/g)||[]).length,2);assert(traces[1].includes('L'));assert(gapPlot.includes('0 ms'));assert(gapPlot.includes('2026-12-26T00:00:00.000Z'));assert(gapPlot.includes('gaps not filled with zero'));
assert(!statsHtml.includes('aria-label="Workers deployed" aria-valuemin'));assert(statsHtml.includes('Workers deployed usage unavailable'));
const missing={status:'ok',checkedAt:'not-a-date',workers:{last24h:{requests:0},hourly:[{time:'2026-12-25T22:00Z',cpuP50Ms:null,cpuP99Ms:null}]},d1:{},limits:{}};
statsContext.missing=missing;vm.runInContext('infra=missing',statsContext);
const missingHtml=vm.runInContext('cloudflare()',statsContext);
assert(missingHtml.includes('Snapshot stale or unverified'));assert(missingHtml.includes('No hourly CPU percentile observations returned.'));assert(missingHtml.includes('— Account CPU p99'));assert(missingHtml.includes('— Inventory storage'));assert(!missingHtml.includes('CPU budget used'));assert(!missingHtml.includes('GPU / VRAM'));assert(missingHtml.includes('Configured hardware profile'));assert(missingHtml.includes('Configured profile'));assert(!missingHtml.includes('not live hardware'));assert(!missingHtml.includes('0% Account CPU'));assert(!missingHtml.includes('aria-valuenow="0"'));
assert(!statsHtml.includes('Composio usage & billing'));assert(statsHtml.includes('Open API Monitor'));const emptyApi=vm.runInContext('apiMonitor()',statsContext);assert(emptyApi.includes('No verified Composio billing observation'));assert(emptyApi.includes('Unavailable Wallet balance (USD)'));for(const part of ['Platform calls','Calls by provider','Calls by tool','Calls by connected account','Provider, tool &amp; account breakdown','Provider, tool & account breakdown'])assert(!emptyApi.includes(part),part);
const billAccount={id:'account-1',observedAt:new Date().toISOString(),toolCallsTotal:733,walletBalanceUsdCents:1265,chargedLast30DaysUsdCents:0,toolCallsPeriod:null,quotaRemaining:null,platform:{plan:'Hobby',monthlyToolCallLimit:9999,last7DaysToolCalls:13},providerBreakdown:null,toolBreakdown:null,connectionBreakdown:null};
const billingFixture={...fixture,composioUsage:{source:'dashboard_observation',observedAt:new Date().toISOString(),stale:false,accounts:[billAccount]}};
statsContext.billingFixture=billingFixture;vm.runInContext('infra=billingFixture',statsContext);
const billingHtml=vm.runInContext('apiMonitor()',statsContext);
for(const part of ['Composio · Account 1','733 Total tool calls','USD 12.65 Wallet balance (USD)','Period not reported','9,999 Monthly tool-call limit','Observation recent','Source: Composio dashboard observation','https://dashboard.composio.dev/'])assert(billingHtml.includes(part),part);assert(!billingHtml.includes('Charged · last 30 days'));assert(!billingHtml.includes('Quota remaining'));assert(billingHtml.includes('Platform plan · separate allowance'));
// Identity is independently projected, rendered only beside its matching account label.
const oldCard=statsContext.card,oldEsc=statsContext.esc;
const escCode=app.split('esc=x=>')[1].split(';\n')[0];statsContext.esc=vm.runInContext('(x=>'+escCode+')',statsContext);
const cardCode=app.match(/const card=(.*);\n/)[1];statsContext.card=vm.runInContext('('+cardCode+')',statsContext);
billingFixture.composioAccountIdentities=[{id:'account-1',email:'verified-account@example.test'},{id:'account-2',email:'unobserved@example.test'}];let identityHtml=vm.runInContext('apiMonitor()',statsContext);assert(identityHtml.includes('Composio · Account 1 · verified-account@example.test'));assert(!identityHtml.includes('unobserved@example.test'));assert(!vm.runInContext('cloudflare()',statsContext).includes('verified-account@example.test'));
billingFixture.composioAccountIdentities=[{id:'account-1',email:'<img onerror=alert(1)>@example.test'}];identityHtml=vm.runInContext('apiMonitor()',statsContext);assert(identityHtml.includes('&lt;img onerror=alert(1)&gt;@example.test'));assert(!identityHtml.includes('<img onerror=alert(1)>'));
billingFixture.composioAccountIdentities=[{id:'account-1',email:'verified-account@example.test'},{id:'account-1',email:'duplicate@example.test'}];assert(!vm.runInContext('apiMonitor()',statsContext).includes('verified-account@example.test'));billingFixture.composioAccountIdentities=[{id:'account-1',email:'verified-account@example.test'}];
statsContext.accessMode='drive';statsContext.data={access:'drive',role:'none',monitorAccess:'none'};assert(!vm.runInContext('apiMonitor()',statsContext).includes('verified-account@example.test'));statsContext.data.role=statsContext.data.monitorAccess='full';assert(vm.runInContext('apiMonitor()',statsContext).includes('Composio · Account 1 · verified-account@example.test'));statsContext.data.role=statsContext.data.monitorAccess='read_only';assert(!vm.runInContext('apiMonitor()',statsContext).includes('verified-account@example.test'));assert(vm.runInContext('apiMonitor()',statsContext).includes('733 Total tool calls'));statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};delete billingFixture.composioAccountIdentities;statsContext.card=oldCard;statsContext.esc=oldEsc;
console.log('PASS: explicitly verified Composio email beside matching account label only, HTML escaped, Full role display only; read-only metrics unchanged.');
assert(!billingHtml.includes('7.33%'));assert(!billingHtml.includes('CPU time by observed hour'));assert(!vm.runInContext('cloudflare()',statsContext).includes('USD 12.65'));assert(!billingHtml.includes('Estimated balance'));assert(!billingHtml.includes('monthly quota used 733'));
billAccount.observedAt=new Date(Date.now()-25*3600000).toISOString();billAccount.toolCallsPeriod='current_billing_period';billAccount.toolCallsTotal=null;billAccount.walletBalanceUsdCents=null;
const staleBilling=vm.runInContext('apiMonitor()',statsContext);assert(staleBilling.includes('Observation stale'));assert(staleBilling.includes('Total tool calls period: Current billing period'));assert(staleBilling.includes('Unavailable Total tool calls'));assert(staleBilling.includes('Unavailable Wallet balance (USD)'));assert(!staleBilling.includes('Charged · last 30 days'));assert(!staleBilling.includes('Quota remaining'));
billAccount.observedAt=new Date().toISOString();billAccount.stale=true;assert(vm.runInContext('apiMonitor()',statsContext).includes('Observation stale'));billAccount.toolCallsPeriod='lifetime';assert(vm.runInContext('apiMonitor()',statsContext).includes('Total tool calls period: Lifetime'));billAccount.toolCallsPeriod='dashboard_total_period_unspecified';assert(vm.runInContext('apiMonitor()',statsContext).includes('Period not reported'));
const accountObservation={observedAt:new Date().toISOString(),toolCallsTotal:11,toolCallsPeriod:'current_billing_period',walletBalanceUsdCents:110,chargedLast30DaysUsdCents:0,providerBreakdown:[{provider:'github',toolCalls:5,period:'last_7_days'}],toolBreakdown:[{provider:'github',tool:'GITHUB_GET_A_TREE',toolCalls:0,period:'last_30_days'}],connectionBreakdown:[{provider:'gmail',connectionAlias:'connection-2',toolCalls:3,period:'last_7_days'}]};
billingFixture.composioUsage.accounts=[{...accountObservation,id:'account-1'},{...accountObservation,id:'account-2',toolCallsTotal:22,walletBalanceUsdCents:220,providerBreakdown:null,toolBreakdown:null,connectionBreakdown:null}];
const separateAccounts=vm.runInContext('apiMonitor()',statsContext);assert(separateAccounts.includes('Composio · Account 1'));assert(separateAccounts.includes('Composio · Account 2'));assert(separateAccounts.includes('11 Total tool calls'));assert(separateAccounts.includes('22 Total tool calls'));assert(!separateAccounts.includes('33 Total tool calls'));assert(separateAccounts.includes('USD 1.10 Wallet balance (USD)'));assert(separateAccounts.includes('USD 2.20 Wallet balance (USD)'));assert(!separateAccounts.includes('USD 3.30'));for(const page of [billingHtml,separateAccounts])for(const removed of ['Platform calls','Calls by provider','Calls by tool','Calls by connected account','Calls by account','Provider, tool & account breakdown','API vs MCP call breakdown','Unavailable · no verified breakdown reported','GITHUB_GET_A_TREE','connection-2'])assert(!page.includes(removed),removed);assert.equal(billingFixture.composioUsage.accounts[0].providerBreakdown[0].toolCalls,5);assert.equal(billingFixture.composioUsage.accounts[0].toolBreakdown[0].toolCalls,0);assert.equal(billingFixture.composioUsage.accounts[0].connectionBreakdown[0].toolCalls,3);billingFixture.composioUsage.accounts[0].connectionBreakdown=[{provider:'gmail',connectionAlias:'private@example.test',toolCalls:9,period:'lifetime'}];assert(!vm.runInContext('apiMonitor()',statsContext).includes('private@example.test'));
billingFixture.composioUsage.accounts[0].toolBreakdown=[{provider:'github',tool:'SECRET@example.test',toolCalls:2,period:'lifetime'}];assert(!vm.runInContext('apiMonitor()',statsContext).includes('SECRET@example.test'));
billingFixture.composioUsage.accounts=[{...accountObservation,id:'secret@example.test'}];const invalidList=vm.runInContext('apiMonitor()',statsContext);assert(!invalidList.includes('secret@example.test'));assert(!invalidList.includes('11 Total tool calls'));assert(invalidList.includes('No verified Composio billing observation'));assert(!invalidList.includes('Calls by account'));
billingFixture.composioUsage.accounts=null;assert(vm.runInContext('apiMonitor()',statsContext).includes('No verified Composio billing observation'));billingFixture.composioUsage.source='unknown';assert(vm.runInContext('apiMonitor()',statsContext).includes('No verified Composio billing observation'));
billingFixture.composioUsage.source='dashboard_observation';billingFixture.composioUsage.accounts=[billAccount];statsContext.accessMode='drive';statsContext.data={access:'drive',role:'none',monitorAccess:'none'};assert(vm.runInContext('apiMonitor()',statsContext).includes('Monitor access is not enabled'));assert(!vm.runInContext('apiMonitor()',statsContext).includes('USD 0.00'));statsContext.data.role=statsContext.data.monitorAccess='read_only';assert(!vm.runInContext('apiMonitor()',statsContext).includes('Charged · last 30 days'));statsContext.data.role=statsContext.data.monitorAccess='full';assert(!vm.runInContext('apiMonitor()',statsContext).includes('Charged · last 30 days'));
statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};console.log('PASS: owner-only observed Composio billing panel with unknown fallback, true zero charges, source and period labels, staleness, separate plan and no quota arithmetic.');
statsContext.accessMode='drive';statsContext.data={access:'drive',role:'none',monitorAccess:'none'};vm.runInContext('infra=fixture',statsContext);const resourceDenied=vm.runInContext('cloudflare()',statsContext);assert(resourceDenied.includes('Monitor access is not enabled'));assert(!resourceDenied.includes('synthetic-worker'));assert(!resourceDenied.includes('CPU time by observed hour'));assert(!resourceDenied.includes('Configured hardware profile'));statsContext.data.role=statsContext.data.monitorAccess='read_only';const readOnlyResource=vm.runInContext('cloudflare()',statsContext);assert(readOnlyResource.includes('CPU time by observed hour'));assert(readOnlyResource.includes('Refresh saved metrics'));assert(!readOnlyResource.includes('Sync provider'));statsContext.data.role=statsContext.data.monitorAccess='full';assert(vm.runInContext('cloudflare()',statsContext).includes('Sync provider'));statsContext.data.roster={accessState:'paused'};assert(!vm.runInContext('cloudflare()',statsContext).includes('CPU time by observed hour'));statsContext.data={role:'full',access:'owner'};assert(!vm.runInContext('cloudflare()',statsContext).includes('CPU time by observed hour'));
statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};vm.runInContext('infra=null',statsContext);const noMetricsWithProfile=vm.runInContext('cloudflare()',statsContext);assert(noMetricsWithProfile.includes('Configured hardware profile'));assert(noMetricsWithProfile.includes('Configured profile'));assert(!noMetricsWithProfile.includes('not live hardware'));assert(noMetricsWithProfile.includes('96 GB GDDR7'));assert(!noMetricsWithProfile.includes('CPU time by observed hour'));vm.runInContext('infra=fixture',statsContext);
console.log('PASS: Resource Monitor permissions, measured CPU/traffic/D1, separately labeled static hardware profile, unknown quota and stale observations, legacy authenticated route.');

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
let apiFetches=[];statsContext.tab='api';statsContext.render=()=>renders.push(vm.runInContext('apiMonitor()',statsContext));statsContext.window.studioFetch=async(path,opts)=>{apiFetches.push([path,opts]);return {ok:true,json:async()=>billingFixture}};
await vm.runInContext('refreshInfra(true)',statsContext);assert.equal(apiFetches.length,1);assert.equal(apiFetches[0][0],'/api/cloudflare-stats');assert(messages.at(-1).includes('Saved API observations checked'));assert(renders.at(-1).includes('API Monitor'));
await vm.runInContext('refreshInfra(false)',statsContext);assert.equal(apiFetches.length,1);statsContext.accessMode='drive';statsContext.data={access:'drive',role:'none',monitorAccess:'none'};await vm.runInContext('refreshInfra(true)',statsContext);assert.equal(apiFetches.length,1);statsContext.data.role=statsContext.data.monitorAccess='read_only';await vm.runInContext('refreshInfra(true)',statsContext);assert.equal(apiFetches.length,2);statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};statsContext.tab='cloudflare';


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
// One live-status circle, truthful state text, and no live claims after a stale read.
const pulseElements=Object.fromEntries(['#liveStatus','#liveClock','#liveNext','#syncFreshness'].map(id=>[id,{textContent:'',className:'',classList:{toggle(){}}}]));
const pulse=vm.createContext({appOpen:true,$:id=>pulseElements[id],navigator:{onLine:true},document:{visibilityState:'visible'},loading:false,pollError:false,now:Date.now(),lastPoll:0,nextPoll:Date.now()+60000,data:{workspace:{syncedAt:new Date().toISOString()}},pollDelay:()=>60000});
vm.runInContext(app.slice(app.indexOf('function updatePulse(){'),app.indexOf('function discardDashboard(')),pulse);
function pulseState(label,kind){vm.runInContext('updatePulse()',pulse);assert.equal(pulseElements['#liveStatus'].textContent,label);assert.equal(pulseElements['#liveStatus'].className,'live-dot '+kind);}
pulseState('Connecting','warm');
pulse.lastPoll=Date.now();pulseState('Live','good');
pulse.navigator.onLine=false;pulseState('Offline','warm');
pulse.navigator.onLine=true;pulse.loading=true;pulseState('Checking','warm');
pulse.loading=false;pulse.pollError=true;pulseState('Connection issue','bad');
pulse.pollError=false;pulse.document.visibilityState='hidden';pulseState('Paused','warm');
pulse.document.visibilityState='visible';pulse.lastPoll=Date.now()-121000;pulseState('Stale read','warm');
pulse.lastPoll=Date.now();pulse.data.workspace.syncedAt=new Date(Date.now()-36*60000).toISOString();pulseState('Source stale','warm');
pulse.data.workspace.syncedAt=null;pulseState('Awaiting sync','warm');
pulse.data.workspace.syncedAt=new Date().toISOString();pulseState('Live','good');
console.log('PASS: status dot distinguishes healthy live, offline/paused/loading/stale/unsynced, actual refresh error, and recovered live.');
let reads=0;statsContext.canPoll=()=>false;statsContext.window.studioFetch=async()=>{reads++;return {ok:true,json:async()=>fixture}};
await vm.runInContext('readNative(true)',statsContext);await vm.runInContext('refreshInfra(true,true)',statsContext);assert.equal(reads,0);
statsContext.canPoll=()=>true;await vm.runInContext('readNative(true)',statsContext);assert.equal(reads,1);
await vm.runInContext('readNative()',statsContext);assert.equal(reads,1);
assert(app.includes("window.addEventListener('online',resumeVisible)"));assert(app.includes("if(!canPoll())return;if(!loading"));
console.log('PASS: adaptive visible polling, error backoff, offline/hidden gating, status read throttle and immediate resume.');
let releaseNative;
statsContext.window.studioFetch=()=>new Promise(resolve=>releaseNative=resolve);
const lateNative=vm.runInContext('readNative(true)',statsContext);
statsContext.accessMode='drive';statsContext.data={role:'none',access:'drive'};vm.runInContext('clearProviderTelemetry()',statsContext);
releaseNative({ok:true,json:async()=>({sources:[{source:'private-owner-only'}]})});
await lateNative;assert.equal(vm.runInContext('nativeSources',statsContext),null);
await vm.runInContext('readNative(true)',statsContext);statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};
// Google Drive's authorized Composio policy is not evidence of a live
// connection. Render roster freshness separately and leave other sources unchanged.
statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};statsContext.data={role:'full',roster:{accessState:'fresh',syncedAt:new Date().toISOString()}};
statsContext.pill=(tone,label)=>'<span data-tone="'+tone+'">'+label+'</span>';
const driveManagedFixture={sources:[{source:'github',status:'done',configured:true,message:'GitHub reconciled'},{source:'drive',status:'needs_setup',configured:false,message:'Provider credential setup required'},{source:'cloudflare',status:'done',configured:true,message:'Cloudflare checked'}]};
statsContext.driveManagedFixture=driveManagedFixture;vm.runInContext('nativeSources=driveManagedFixture',statsContext);
let managed=vm.runInContext('nativeStatusCard()',statsContext);
assert(managed.includes('Google Drive</strong><span data-tone="pending">Composio only</span>'));assert(managed.includes('Roster verified at last check'));assert(managed.includes('Managed through Composio'));assert(!managed.includes('Provider credential setup required'));assert(!managed.includes('needs setup'));assert(managed.includes('GitHub reconciled'));assert(managed.includes('Cloudflare checked'));
statsContext.data.roster.accessState='paused';managed=vm.runInContext('nativeStatusCard()',statsContext);assert(managed.includes('Roster stale or access paused'));assert(!managed.includes('Roster verified at last check'));
statsContext.data.roster={accessState:'fresh',syncedAt:new Date(Date.now()-71*60000).toISOString()};assert(vm.runInContext('nativeStatusCard()',statsContext).includes('Roster stale or access paused'));
statsContext.data.roster={accessState:'unknown'};assert(vm.runInContext('nativeStatusCard()',statsContext).includes('Roster not yet verified'));
driveManagedFixture.sources[2]={source:'cloudflare',status:'needs_setup',configured:false};managed=vm.runInContext('nativeStatusCard()',statsContext);assert(managed.includes('Cloudflare</strong><span data-tone="warning">needs setup</span>'));assert(managed.includes('Provider credential setup required'));
driveManagedFixture.sources[1]={source:'drive',status:'done',configured:true,updated:new Date().toISOString(),lastSuccessAt:new Date().toISOString()};managed=vm.runInContext('nativeStatusCard()',statsContext);assert(managed.includes('Optional Composio-backed native read: done'));assert(managed.includes('Roster not yet verified'));assert(managed.includes('Google Drive</strong><span data-tone="pending">Composio only</span>'));
statsContext.setTimeout=()=>1;statsContext.clearTimeout=()=>{};statsContext.refresh=async()=>{};statsContext.render=()=>{};statsContext.tab='live';
statsContext.window.studioFetch=async(path,opts)=>({ok:true,json:async()=>opts.method==='POST'?{jobs:[{source:'github',status:'queued'},{source:'drive',status:'needs_setup'},{source:'cloudflare',status:'queued'}]}:driveManagedFixture});
await vm.runInContext('sourceSync("all")',statsContext);assert(messages.at(-1).includes('Google Drive is managed through Composio'));assert(!messages.at(-1).includes('setup'));
statsContext.pill=(tone,label)=>label;
console.log('PASS: Drive Composio-only policy and truthful authoritative roster freshness, no misleading Drive setup prompt; unchanged GitHub and Cloudflare status.');
const roleRequests=[];statsContext.accessMode='drive';statsContext.tab='cloudflare';statsContext.data={access:'drive',role:'full',monitorAccess:'full'};statsContext.setTimeout=()=>1;statsContext.clearTimeout=()=>{};statsContext.refresh=async()=>{};statsContext.render=()=>{};
statsContext.window.studioFetch=async(path,opts)=>{roleRequests.push([path,opts.method||'GET',opts.body||null]);return {ok:true,json:async()=>path==='/api/native-sync'?(opts.method==='POST'?{jobs:[]}:{sources:[{source:'cloudflare',status:'done'},{source:'drive',status:'done',message:'private-drive-not-authorized'}]}):fixture}};
await vm.runInContext('readNative(true)',statsContext);assert.equal(roleRequests.length,1);assert(vm.runInContext('nativeStatusCard()',statsContext).includes('Sync now'));
await vm.runInContext('sourceSync("cloudflare")',statsContext);assert(roleRequests.some(x=>x[0]==='/api/native-sync'&&x[1]==='POST'&&x[2]==='{"source":"cloudflare"}'));
await vm.runInContext('sourceSync("all")',statsContext);assert(roleRequests.some(x=>x[1]==='POST'&&x[2]==='{"source":"all"}'));const requestsAfterFull=roleRequests.length;statsContext.data.role=statsContext.data.monitorAccess='read_only';await vm.runInContext('readNative(true)',statsContext);await vm.runInContext('sourceSync("cloudflare")',statsContext);assert.equal(roleRequests.length,requestsAfterFull+1);
await vm.runInContext('refreshInfra(true)',statsContext);assert.equal(roleRequests.at(-1)[0],'/api/cloudflare-stats');assert.equal(roleRequests.at(-1)[1],'GET');
statsContext.window.studioFetch=async()=>({ok:false,status:403});await vm.runInContext('refreshInfra(true)',statsContext);assert.equal(vm.runInContext('infra',statsContext),null);assert.equal(vm.runInContext('nativeSources',statsContext),null);
let lateMonitor;statsContext.window.studioFetch=()=>new Promise(r=>lateMonitor=r);const lateMonitorRead=vm.runInContext('refreshInfra(true)',statsContext);statsContext.data.role=statsContext.data.monitorAccess='none';vm.runInContext('clearProviderTelemetry()',statsContext);lateMonitor({ok:true,json:async()=>fixture});await lateMonitorRead;assert.equal(vm.runInContext('infra',statsContext),null);
statsContext.accessMode='owner';statsContext.data={role:'full',access:'owner'};statsContext.data={role:'full',access:'owner'};console.log('PASS: Full all source controls; Read-only saved GET only; None/paused and late denied results clear telemetry.');

{
 let visible=true,calls=[],paint='',allow=true,lateResolve;
 const options=[{provider:'nvidia_nim',label:'NVIDIA NIM (benchmark only)',models:[]},{provider:'openrouter_free',label:'OpenRouter free',models:[]}],usage={calls:null,inputTokens:null,outputTokens:null,costUsdMicros:null,period:null};
 const status=(provider=null,revision=0)=>({engine:'fcc',capability:'text_assistance',executionReady:false,config:{schema:1,enabled:false,provider,model:null,revision},availability:provider===null?'not_configured':'unverified',observedAt:null,usage,options});
 const c=vm.createContext({accessMode:'owner',data:{access:'owner',role:'full'},appOpen:true,tab:'api',canPoll:()=>visible,NATIVE_POLL_MS:60000,INFRA_POLL_MS:300000,esc:String,fmt:String,card:(name,body)=>'<h2>'+name+'</h2>'+body,stat:(v,t)=>String(v)+' '+t,pill:(x,t)=>t,toast(){},confirm:()=>allow,window:{studioFetch:async(url,opts)=>{calls.push({url,method:opts.method||'GET'});return {ok:true,json:async()=>status()}}}});
 Object.assign(c,{AbortController,setTimeout,clearTimeout});vm.runInContext(statsCode,c);
 c.render=()=>{paint=vm.runInContext('apiMonitor()',c);vm.runInContext('ensureGatewayStatus()',c)};
 const load=()=>vm.runInContext('ensureGatewayStatus()',c),act=a=>vm.runInContext('gatewayAction('+JSON.stringify(a)+')',c),choose=v=>vm.runInContext('setGatewayPreference('+JSON.stringify(v)+')',c),clear=()=>vm.runInContext('clearApiEphemeral()',c);
 paint=vm.runInContext('apiMonitor()',c);assert(paint.includes('<h2>AI Gateway</h2>'));assert(paint.includes('Execution disabled'));assert(paint.includes('Not connected'));assert(paint.includes('Unavailable Calls'));assert(paint.includes('Save gateway preference'));assert.match(paint,/data-gateway-action="apply" disabled/);assert(!paint.includes('Check saved AI Gateway'));assert.equal(calls.length,0);
 await load();assert.deepEqual(calls,[{url:'/api/ai-gateway',method:'GET'}]);assert(paint.includes('NVIDIA NIM (benchmark only)'));assert(paint.includes('OpenRouter free'));assert(paint.includes('No verified runner or model'));assert(paint.includes('<label for="gatewayProvider">Provider</label>'));assert(paint.indexOf('Save gateway preference')<paint.indexOf('Unavailable Calls'));assert(!paint.includes('Preferred provider'));assert(!paint.includes('https://localhost'));
 for(let i=0;i<4;i++){c.render();await load();await act('check')}assert.equal(calls.length,1); // no repeated reads in the same visible role epoch
 choose('https://malicious.example');await act('apply');assert.equal(calls.length,1);choose('nvidia_nim');allow=false;await act('apply');assert.equal(calls.length,1);
 allow=true;c.applyFixture=async(path,body)=>{calls.push({path,body:JSON.parse(JSON.stringify(body))});return {ok:true,json:async()=>status('nvidia_nim',1)}};vm.runInContext('securityPost=applyFixture',c);await act('apply');assert.deepEqual(calls.at(-1),{path:'/api/ai-gateway',body:{confirmed:true,expectedRevision:0,enabled:false,provider:'nvidia_nim',model:null}});assert(paint.includes('Preference saved. Execution remains disabled.'));assert(paint.includes('Not connected'));await act('apply');assert.equal(calls.length,2);
 for(const role of ['read_only','none']){
  clear();c.accessMode='drive';c.data={access:'drive',role,actorProfile:'synthetic'};const before=calls.length;await load();paint=vm.runInContext('apiMonitor()',c);choose('openrouter_free');await act('apply');assert.equal(calls.length,before+(role==='read_only'?1:0));assert.equal(paint.includes('<h2>AI Gateway</h2>'),role==='read_only');assert(!paint.includes('Save gateway preference'));assert(!paint.includes('id="gatewayProvider"'))
 }
 clear();c.data={access:'drive',role:'full',actorProfile:'synthetic'};
 c.window.studioFetch=async()=>({ok:true,json:async()=>({...status('openrouter_free',2),usage:{...usage,calls:3,costUsdMicros:1}})});await load();assert(paint.includes('Unavailable Calls'));assert(!paint.includes('USD 0.000001'));
 clear();c.window.studioFetch=async()=>({ok:true,json:async()=>({...status('openrouter_free',2),availability:'verified',observedAt:new Date().toISOString(),usage:{calls:3,inputTokens:0,outputTokens:17,costUsdMicros:1,period:'benchmark_session'}})});await load();assert(paint.includes('3 Calls'));assert(paint.includes('0 Input tokens'));assert(paint.includes('USD 0.000001 Cost (USD)'));assert(paint.includes('Benchmark session'));assert(paint.includes('Not connected')); // a measured observation never enables/claims runner connection
 clear();c.window.studioFetch=async()=>({ok:true,json:async()=>({...status(),options:[{provider:'https://evil.example',models:['secret']},options[1]]})});await load();assert(paint.includes('Gateway unavailable'));assert(!paint.includes('evil.example'));assert.equal(vm.runInContext('gatewayAttempted',c),true);assert.equal(vm.runInContext('gatewayStatus',c),null);
 let failures=0;clear();c.window.studioFetch=async()=>{failures++;return {ok:false,status:503}};await load();await load();c.render();assert.equal(failures,1);assert(paint.includes('Reopen API Monitor to retry'));
 clear();c.tab='dashboard';await load();assert.equal(failures,1);c.tab='api';
 c.window.studioFetch=()=>new Promise(resolve=>lateResolve=resolve);const late=load();assert(lateResolve);visible=false;vm.runInContext('pauseInfraIdentity()',c);lateResolve({ok:true,json:async()=>status('nvidia_nim',3)});await late;assert(!paint.includes('Preference saved'));assert.equal(vm.runInContext('gatewayStatus',c),null);assert.match(paint,/data-gateway-action="apply" disabled/);
 visible=true;c.window.studioFetch=async()=>({ok:true,json:async()=>status('nvidia_nim',3)});await load();assert(paint.includes('Not connected'));assert.match(paint,/value="nvidia_nim" selected/);
 assert(app.includes("'/api/ai-gateway'"));assert(app.includes("if(b.dataset.gatewayAction==='apply')"));assert(app.includes("e.target.id==='gatewayProvider'"));assert(app.includes("if(tab==='api')ensureGatewayStatus()"));assert(!app.includes('Check saved AI Gateway'));assert(vm.runInContext("stepUpPaths.has('/api/ai-gateway')",c));
 console.log('PASS: compact AI Gateway top provider/save controls, truthful Not connected, one saved GET per visible authorized epoch, Full confirmation/CAS, Read-only view, None denied, no automatic provider calls or late/invalid state.');
}

// Run the emitted visibility/online handlers and the same monitor reader.
// An unsuccessful recheck must never keep private identities visible while
// the saved numerical observation remains useful.
{
 const email='verified-cache@example.test',driveEmail='drive-cache@example.test',snapshot={...billingFixture,composioUsage:{...billingFixture.composioUsage,accounts:[{...billAccount,toolCallsTotal:733,walletBalanceUsdCents:1265}]},composioAccountIdentities:[{id:'account-1',email}],driveProviderObservations:{...pairedDrive,accounts:[{...pairedDrive.accounts[0],email:driveEmail}]}};
 let visible=true,online=true,paint='',events={},calls=0,resolveOld,resolveFresh;
 const c=vm.createContext({accessMode:'drive',data:{access:'drive',role:'full',monitorAccess:'full'},appOpen:true,tab:'api',
  canPoll:()=>visible&&online,NATIVE_POLL_MS:60000,INFRA_POLL_MS:300000,esc:x=>String(x),fmt:x=>x,card:(name,body)=>'<h2>'+name+'</h2>'+body,stat:(v,t)=>String(v)+' '+t,pill:(x,t)=>t,toast(){},updatePulse(){},refresh(){},relevantOwnerMaintenance(){},
  document:{addEventListener:(name,fn)=>events[name]=fn},window:{addEventListener:(name,fn)=>events[name]=fn,studioFetch:async()=>{calls++;return {ok:true,json:async()=>snapshot}}}});
 Object.assign(c,{AbortController,setTimeout,clearTimeout});vm.runInContext(statsCode,c);c.render=()=>{paint=vm.runInContext('apiMonitor()',c)};
 const start=app.indexOf('function resumeVisible(){'),end=app.indexOf('\n',start);
 vm.runInContext(app.slice(start,end),c);
 const eventStart=app.indexOf("document.addEventListener('visibilitychange',()=>{if(canPoll())resumeVisible()");
 vm.runInContext(app.slice(eventStart,app.indexOf('\n',eventStart)),c);
 const read=()=>vm.runInContext('refreshInfra(true)',c),cached=()=>vm.runInContext('infra',c);
 const isRedacted=()=>{assert(!paint.includes(email));assert(!paint.includes(driveEmail));assert(paint.includes('733 Total tool calls'));assert(!Object.hasOwn(cached(),'composioAccountIdentities'));assert(cached().driveProviderObservations.accounts.every(a=>!Object.hasOwn(a,'email')));assert.equal(cached().driveProviderObservations.accounts[0].usageBytes,120)};
 await read();assert(paint.includes(email));assert(paint.includes(driveEmail));assert.equal(calls,1);
 c.window.studioFetch=async()=>({ok:false,status:500});await read();isRedacted();
 c.window.studioFetch=async()=>({ok:true,json:async()=>snapshot});await read();assert(paint.includes(email));assert(paint.includes(driveEmail));
 c.window.studioFetch=async()=>{throw Error('network failure')};await read();isRedacted();
 c.window.studioFetch=async()=>({ok:true,json:async()=>snapshot});await read();assert(paint.includes(email));assert(paint.includes(driveEmail));
 online=false;events.offline();isRedacted();
 await read();isRedacted();
 online=true;c.window.studioFetch=()=>new Promise(r=>resolveOld=r);events.online();isRedacted();assert(resolveOld);
 visible=false;events.visibilitychange();isRedacted();
 visible=true;c.window.studioFetch=()=>new Promise(r=>resolveFresh=r);events.visibilitychange();isRedacted();assert(resolveFresh);
 resolveOld({ok:true,json:async()=>snapshot});await new Promise(r=>setImmediate(r));isRedacted();
 resolveFresh({ok:true,json:async()=>snapshot});await new Promise(r=>setImmediate(r));assert(paint.includes(email));assert(paint.includes(driveEmail));
 visible=false;events.visibilitychange();isRedacted();c.data.role=c.data.monitorAccess='read_only';
 visible=true;c.window.studioFetch=async()=>({ok:true,json:async()=>snapshot});events.visibilitychange();await new Promise(r=>setImmediate(r));isRedacted();assert(paint.includes('120 B Storage usage'));assert(paint.includes('Drive account 1'));
 c.accessMode='owner';c.data={role:'full',access:'owner'};await read();assert(paint.includes(email));assert(paint.includes(driveEmail));
 c.window.studioFetch=()=>new Promise(r=>resolveOld=r);const inFlight=read();isRedacted();
 online=false;events.offline();resolveOld({ok:true,json:async()=>snapshot});await inFlight;isRedacted();
 assert.equal(snapshot.composioAccountIdentities[0].email,email); // never mutate input fixtures
}
console.log('PASS: identity redaction preserves numerical metrics through pending/error/offline/hidden rechecks, ignores late reads, and restores only fresh Full/owner results.');
{
 let visible=true,calls=0,paint='',finish;
 const c=vm.createContext({accessMode:'owner',data:{access:'owner',role:'full'},appOpen:true,tab:'api',canPoll:()=>visible,NATIVE_POLL_MS:60000,INFRA_POLL_MS:300000,esc:x=>String(x).replaceAll('<','&lt;'),fmt:x=>x,card:(name,body)=>'<h2>'+name+'</h2>'+body,stat:(v,t)=>String(v)+' '+t,pill:(x,t)=>t,toast(){},window:{studioFetch:async(url,opts)=>{calls++;assert.equal(url,'/api/discord/verify');assert.equal(opts.method,'POST');assert.equal(opts.body,'{"confirmed":true}');assert.equal(opts.cache,'no-store');return {ok:true,json:async()=>({ok:true,bot:true,id:'123456789012345678',username:'<synthetic_bot>'})}}}});
 Object.assign(c,{AbortController,setTimeout,clearTimeout});vm.runInContext(statsCode,c);c.render=()=>{paint=vm.runInContext('apiMonitor()',c)};c.render();
 assert(paint.includes('<h2>Discord</h2>'));assert(!paint.includes('<h2>Discord bot identity</h2>'));assert(paint.includes('Verify Discord bot'));assert.equal(calls,0);
 for(const role of ['read_only','none']){
  c.accessMode='drive';c.data={access:'drive',role:role,monitorAccess:role};c.render();assert(!paint.includes('Verify Discord bot'));await vm.runInContext('verifyDiscordBot()',c)
 }
 assert.equal(calls,0);c.data={role:'full',access:'drive',actorProfile:'fixture'};await vm.runInContext('verifyDiscordBot()',c);assert(paint.includes('&lt;synthetic_bot>'));assert.equal(calls,1);c.accessMode='owner';c.data={role:'full',access:'owner'};await vm.runInContext('verifyDiscordBot()',c);assert(paint.includes('&lt;synthetic_bot>'));assert.equal(calls,2);
 visible=false;vm.runInContext('pauseInfraIdentity()',c);assert(!paint.includes('synthetic_bot'));assert(!paint.includes('123456789012345678'));visible=true;
 c.window.studioFetch=()=>new Promise(r=>finish=r);const pending=vm.runInContext('verifyDiscordBot()',c);assert(finish);visible=false;vm.runInContext('pauseInfraIdentity()',c);finish({ok:true,json:async()=>({ok:true,bot:true,id:'123456789012345678',username:'late_bot'})});await pending;assert(!paint.includes('late_bot'));
 visible=true;c.window.studioFetch=async()=>({ok:false,json:async()=>({ok:false,health:'cooldown'})});await vm.runInContext('verifyDiscordBot()',c);assert(paint.includes('Wait at least one minute'));
 console.log('PASS: Discord Verify control Full only, no automatic request, safe result and late/private redaction.')
}
{
 let visible=true,calls=[],paint='',resolveLate;
 const cfg={generation:2,linked:true,guildId:'123456789012345679',channelId:'123456789012345680',enabled:false,categories:[],cooldownUntil:null,counts:{},last30Days:{accepted:0,pending:0,sending:0,uncertain:0,failed:0,cancelled:0}};
 const code='AAAAAAAAAAAAAAAAAAAAAA';
 const c=vm.createContext({accessMode:'owner',data:{access:'owner',role:'full'},appOpen:true,tab:'api',canPoll:()=>visible,NATIVE_POLL_MS:60000,INFRA_POLL_MS:300000,esc:String,fmt:String,card:(name,body)=>'<h2>'+name+'</h2>'+body,stat:(v,t)=>String(v)+' '+t,pill:(x,t)=>t,toast(){},confirm:()=>true,window:{studioFetch:async(url,options)=>{
   calls.push({url,body:options.body?JSON.parse(options.body):null});
   const value=url.endsWith('/code')?{code,expiresAt:new Date(Date.now()+300000).toISOString()}:url.endsWith('/test')?{ok:true,status:'queued'}:{ready:true,registrationReady:true,registration:'registered',registrationRetryAt:null,config:url.endsWith('/delete')?{...cfg,linked:false,guildId:null,channelId:null,generation:3}:cfg};
   return {ok:true,json:async()=>value}
 }}});
 Object.assign(c,{AbortController,setTimeout,clearTimeout});vm.runInContext(statsCode,c);c.render=()=>{paint=vm.runInContext('apiMonitor()',c)};
 const act=a=>vm.runInContext('discordNotificationAction('+JSON.stringify(a)+')',c);
 const initial={ready:false,registrationReady:true,registration:'not_checked',registrationRetryAt:null,config:cfg};const registered={...initial,ready:true,registration:'registered'};
 c.initial=initial;c.registered=registered;
 vm.runInContext('discordNotice=initial',c);c.render();assert(paint.includes('Register /setup command'));assert(paint.includes('Privacy notice'));assert(paint.includes('https://console.pidailey.workers.dev/discord-privacy.html'));assert.match(paint,/data-discord-action="code" disabled/);
 const beforeRegister=c.window.studioFetch;c.window.studioFetch=async(url,opts)=>{calls.push({url,body:opts.body?JSON.parse(opts.body):null});return {ok:true,json:async()=>registered}};c.confirm=()=>false;await act('register');assert.equal(calls.length,0);c.confirm=()=>true;await act('register');assert.deepEqual(calls,[{url:'/api/discord/notifications/register',body:{confirmed:true}}]);assert(paint.includes('Command verified. Generate a setup code next.'));assert.match(paint,/data-discord-action="register" disabled/);assert(!paint.match(/data-discord-action="code" disabled/));await act('register');assert.equal(calls.length,1);
 for(const status of ['conflict','uncertain','blocked','registering','registered']){c.status={...initial,registration:status};vm.runInContext('discordNotice=status',c);await act('register');assert.equal(calls.length,1,status)}
 c.status={...initial,registration:'rate_limited',registrationRetryAt:new Date(Date.now()+60000).toISOString()};vm.runInContext('discordNotice=status',c);await act('register');assert.equal(calls.length,1);
 c.status={...initial,registration:'rate_limited',registrationRetryAt:new Date(Date.now()-1000).toISOString()};vm.runInContext('discordNotice=status',c);await act('register');assert.equal(calls.length,2);
 c.accessMode='drive';c.data={role:'read_only',access:'drive',actorProfile:'fixture'};vm.runInContext('discordNotice=initial',c);c.render();assert(!paint.includes('Register /setup command'));await act('register');assert.equal(calls.length,2);
 c.accessMode='owner';c.data={role:'full',access:'owner'};vm.runInContext('clearDiscordIdentity()',c);calls.length=0;c.window.studioFetch=beforeRegister;
 assert(app.includes("'/api/discord/notifications/register'"));
 console.log('PASS: explicit Full-only fixed /setup registration, safe command status/retry gate, privacy link, no implicit code or notification.');

 c.render();assert(paint.includes('Check notification setup'));assert.equal(calls.length,0);
 for(const role of ['none']){c.accessMode='drive';c.data={access:'drive',role:role,monitorAccess:role};c.render();assert(!paint.includes('Check notification setup'));await act('check')}
 assert.equal(calls.length,0);c.data={role:'read_only',access:'drive',actorProfile:'fixture'};const originalFetch=c.window.studioFetch;c.window.studioFetch=async(url,opts)=>{calls.push({url,body:opts.body||null});return {ok:true,json:async()=>({ready:true,registrationReady:true,registration:'registered',registrationRetryAt:null,config:{...cfg,guildId:null,channelId:null}})}};await act('check');assert(paint.includes('Linked channel'));assert(!paint.includes(cfg.channelId));const roCalls=calls.length;for(const a of ['code','apply','test','delete'])await act(a);assert.equal(calls.length,roCalls);calls.length=0;c.window.studioFetch=originalFetch;c.accessMode='owner';c.data={role:'full',access:'owner'};await act('check');assert(paint.includes('Linked channel'));assert.equal(calls[0].url,'/api/discord/notifications');assert.equal(calls[0].body,null);
 await act('code');assert(paint.includes(code));assert.deepEqual(calls.at(-1).body,{confirmed:true});assert(paint.includes('/setup'));
 visible=false;vm.runInContext('pauseInfraIdentity()',c);assert(!paint.includes(code));assert(!paint.includes(cfg.channelId));visible=true;
 await act('check');vm.runInContext("discordDraftCategories=['stage_completed'];discordDraftEnabled=true",c);await act('apply');assert.deepEqual(calls.at(-1),{url:'/api/discord/notifications/config',body:{confirmed:true,expectedGeneration:2,enabled:true,categories:['stage_completed']}});
 await act('test');assert(paint.includes('Test queued'));assert.deepEqual(calls.at(-1).body,{confirmed:true,expectedGeneration:2});
 await act('delete');assert(paint.includes('Stored notification setup deleted'));assert(!paint.includes(cfg.channelId));
 c.window.studioFetch=()=>new Promise(r=>resolveLate=r);const pending=act('check');assert(resolveLate);visible=false;vm.runInContext('pauseInfraIdentity()',c);resolveLate({ok:true,json:async()=>({ready:true,registrationReady:true,registration:'registered',registrationRetryAt:null,config:cfg})});await pending;assert(!paint.includes(cfg.channelId));
 assert(app.includes('if(b.dataset.discordAction)'));assert(app.includes('data-discord-action'));assert(app.includes('data-discord-category'));
 console.log('PASS: actual generated Discord notification controls Full/Read-only, explicit setup/code/category/test/delete, no polling, ephemeral state and late-response rejection.')
}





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
const intakeFirst=statusFor({version:4,format:'short',creative:{mode:'reference'},steps:Object.fromEntries(ids.map(k=>[k,{state:'pending'}]))});
assert.equal(intakeFirst.next.id,'05-reference');
assert.deepEqual(intakeFirst.steps.find(s=>s.id==='01-research').deps,['05-reference']);
assert.equal(intakeFirst.steps.find(s=>s.id==='05-reference').gate,null);
const legacy={...modern,version:3,steps:{...modern.steps,'05-reference':{state:'pending'}}};
assert.deepEqual(statusFor(legacy).steps.find(s=>s.id==='05-reference').deps,['04-critic']);
assert.equal(statusFor(legacy).steps.find(s=>s.id==='05-reference').gate,'storyline');
console.log('PASS: v4 optional parallel branch, real dependency readiness, skipped terminal states and legacy v3 gate discipline.');

const toolsCode=app.slice(app.indexOf('const WORKFLOW_VIEW_TABS='),app.indexOf('function render(){'));
const techCode=app.slice(app.indexOf('function monitorRole()'),app.indexOf('function monitorNativeAccess()'));
const techFixture="let monitorPermissions=null;"+techCode;
const dctx=vm.createContext({URL,data:{role:'full',profiles:[{id:'profile-a',label:'Primary'}],workspace:{runs:[{...modern,view:statusFor(modern)}]}},profile:'profile-a',accessMode:'owner',activeRun:()=>null,esc:x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),card:(t,v)=>'<h2>'+t+'</h2>'+v,stat:(v,t)=>String(v)+' '+t,pill:(v,t)=>t||v,fmt:x=>x||'Not synced',link:()=>'',usageCard:(x,u,l)=>x+' '+u+'/'+l,statusLabel:x=>x.state,canPoll:()=>true,toast(){},render(){},clearProviderTelemetry(){},console,window:{studioFetch(){throw Error('Unexpected write from local drafts')}},Date});
dctx.qa=()=>'<p>Read-only QA</p>';vm.runInContext(techFixture+toolsCode,dctx);
assert(vm.runInContext('validGraph(graphDependencies(null))',dctx));
assert(!vm.runInContext('validGraph({"01-research":["02-hooks"],"02-hooks":["01-research"]})',dctx));
assert(!vm.runInContext('validGraph({"01-research":["unknown"]})',dctx));
assert.equal(vm.runInContext('graphDependencies(null)["01-research"][0]',dctx),'05-reference');
assert.equal(vm.runInContext('normalizeDraft("templates",{name:"A",format:"short",brief:"B",reference:"https://youtu.be/abcdefghijk"}).reference',dctx),'https://youtu.be/abcdefghijk');
assert.equal(vm.runInContext('normalizeDraft("templates",{name:"A",format:"clip",brief:"B",reference:"https://youtu.be/abcdefghijk"})',dctx),null);
assert.equal(vm.runInContext('normalizeDraft("templates",{name:"A",format:"short",brief:"B",reference:"https://youtube.com/"})',dctx),null);
assert.equal(vm.runInContext('normalizeDraft("assets",{name:"A",kind:"Footage",rights:"Owner authorized",source:"javascript:alert(1)"})',dctx),null);
assert.equal(vm.runInContext('normalizeDraft("ideas",{title:"A",why:"B",hook:4,fit:3,confidence:2}).score',dctx),9);
assert.equal(vm.runInContext('normalizeDraft("ideas",{title:"A",why:"B",hook:6,fit:3,confidence:2})',dctx),null);
vm.runInContext('desk().ideas.push({title:"<script>private</script>",why:"original",hook:4,fit:3,confidence:2,score:9})',dctx);
assert(vm.runInContext('persistedDesk(desk()).ideas.length',dctx)===1);
dctx.profile='profile-b';assert.equal(vm.runInContext('desk().ideas.length',dctx),0);
dctx.profile='profile-a';assert.equal(vm.runInContext('desk().ideas.length',dctx),1);
dctx.accessMode='drive';dctx.data.role='none';dctx.data.access='drive';assert.equal(vm.runInContext('desk()',dctx),null);
assert(vm.runInContext('review()',dctx).includes('Video review · read-only'));
assert.equal(vm.runInContext('securityControls()',dctx),'');
assert.equal(vm.runInContext('checkpointControls()',dctx),'');
let blockedReads=0;dctx.window.studioFetch=()=>{blockedReads++};await vm.runInContext('readOwnerMaintenance(true)',dctx);assert.equal(blockedReads,0);
dctx.accessMode='owner';dctx.data.role='full';dctx.data.access='owner';dctx.tab='users';assert(vm.runInContext('agents()',dctx).includes('Verified assignments'));
assert(vm.runInContext('review()',dctx).includes('local video'));
vm.runInContext('relay={security:{ownerSessions:1,driveSessions:[{profile:"profile-a",count:2}]},checkpoints:[{id:"checkpoint-fixture",created:"2026-12-26T10:43:09Z",runCount:1}],mailDelivery:{privateRecipient:"not-rendered@example.test"},providerRegistry:{privateTool:"not-rendered-tool"},queue:{deadLetter:[{error:"not-rendered-error"}]}}',dctx);
const securityView=vm.runInContext('securityControls()',dctx);
assert(securityView.includes('Authenticated sessions'));assert(securityView.includes('Revoke master-key sessions'));assert(securityView.includes('Revoke profile sessions'));assert(securityView.includes('Drive key rotation'));assert(securityView.includes('Rotation service not yet verified'));
assert(!securityView.includes('Private recovery checkpoints'));assert(!securityView.includes('Project email delivery'));assert(!securityView.includes('not-rendered@example.test'));assert(!securityView.includes('not-rendered-tool'));assert(!securityView.includes('not-rendered-error'));
dctx.tab='recovery';const checkpointView=vm.runInContext('checkpointControls()',dctx);assert(checkpointView.includes('Export private checkpoint'));assert(checkpointView.includes('checkpoint-fixture'));assert(!checkpointView.includes('Revoke master-key sessions'));assert(!checkpointView.includes('not-rendered-error'));
dctx.accessMode='drive';dctx.data.role='none';dctx.data.access='drive';assert.equal(vm.runInContext('securityControls()+checkpointControls()',dctx),'');dctx.accessMode='owner';dctx.data.role='full';dctx.data.access='owner';
for(const id of ['agents','review'])assert(html.includes('data-tab="'+id+'" hidden'));
assert(!html.includes('data-tab="reliability"'));assert(!app.includes('function reliability(){'));assert(!app.includes('data-relay-retry='));assert(!html.includes('data-tab="planner"'));assert(!app.includes('function planner(){'));assert(!app.includes('data-desk-action'));
console.log('PASS: owner session and key maintenance preserved in Users; checkpoint export in Recovery; standalone Reliability pane removed.');
// Technical access is intentionally separate from the user's own Drive files.
dctx.tab='users';dctx.accessMode='drive';dctx.data.role='none';dctx.data.access='drive';dctx.data={access:'drive',role:'full',monitorAccess:'full',roster:{accessState:'fresh'},profiles:[{id:'profile-own',label:'Own account'},{id:'profile-a',label:'Fixture A'},{id:'profile-b',label:'Revoked fixture'}]};
vm.runInContext('monitorPermissions=[{profile:"profile-a",label:"Fixture A",mode:"read_only"}];relay={security:{ownerSessions:1,driveSessions:[{profile:"profile-a",count:2}]},sessionInfo:{observedAt:1700000000,total:1,sessions:[{scope:"drive",profile:"profile-a",id:"12345678-0000-0000-0000-000000000000",device:"Phone",browser:"Safari",os:"iOS",current:true,loginAt:null,lastSeen:1700000000,expires:1700086400,location:{city:"<fixture>",region:null,country:"IN",approximate:true}}]}};rotationStatus={accounts:[{profile:"profile-a",label:"Fixture A",status:"registered"},{profile:"profile-b",label:"Revoked fixture",status:"revoked"}],jobs:[]};rotationAt=Date.now();relayAt=rotationAt;relayError="";rotationError="";',dctx);
// Reduced fixture has role card helper but the real account-permission selector is tested below.
dctx.monitorPermissionControl=()=>'';dctx.monitorPermissionsLoading=false;dctx.monitorPermissionsError='';
let techView=vm.runInContext('securityControls()',dctx);assert(techView.includes('Master-key sessions'));assert(techView.includes('Phone · Safari · iOS'));assert(techView.includes('Approximate location: &lt;fixture&gt;, IN'));assert(techView.includes('Login Unknown'));assert(techView.includes('This device'));assert(techView.includes('Revoked fixture'));assert(techView.includes('Revoke profile sessions'));assert(techView.includes('Revoke master-key sessions'));assert(vm.runInContext('checkpointControls()',dctx).includes('Private recovery checkpoints'));assert.equal(dctx.data.profiles.length,3);
dctx.data.role=dctx.data.monitorAccess='read_only';techView=vm.runInContext('securityControls()',dctx);assert(techView.includes('Read-only technical access'));assert(techView.includes('Phone · Safari · iOS'));assert(!techView.includes('Revoke master-key sessions'));assert(!techView.includes('Revoke profile sessions'));assert.match(techView,/data-key-action="generate" data-key-profile="profile-b" disabled/);
dctx.data.role=dctx.data.monitorAccess='none';assert.equal(vm.runInContext('securityControls()',dctx),'');dctx.accessMode='owner';dctx.data.role='full';dctx.data.access='owner';
console.log('PASS: technical device session display, Full/read-only/None policy, owner recovery protected and workflow account isolation.');

assert(html.includes('media-src blob:'));const assetVersion=html.match(/key\.js\?v=([a-f0-9]{16})/)[1];assert(keyCode.includes('app.js?v='+assetVersion));assert(keyCode.includes('studio.css?v='+assetVersion));
assert(keyCode.includes('drive-key'));assert(keyCode.includes('security'));assert(keyCode.includes('reliability'));
console.log('PASS: validated local proposals, safe URL and judgment scoring, cycle rejection, escaped content, account isolation, owner-only provider reads, draft review and release navigation.');

// Users/Recovery maintenance reads only when visible and due; retain last
// actual verified timestamps on failure and block stale rotation controls.
const rctx=vm.createContext({URL,data:{role:'full',profiles:[{id:'profile-a',label:'Primary'}],workspace:{runs:[]}},profile:'profile-a',accessMode:'owner',activeRun:()=>null,esc:dctx.esc,card:dctx.card,stat:dctx.stat,pill:dctx.pill,fmt:dctx.fmt,link:dctx.link,usageCard:dctx.usageCard,statusLabel:dctx.statusLabel,canPoll:()=>true,toast(){},render(){},clearProviderTelemetry(){},console,window:{studioFetch(){throw Error('unexpected request')}},Date});
vm.runInContext(techFixture+toolsCode,rctx);
let clock=Date.now(),relayReads=[],relayVisible=true,relayFailure=false,rotationFailure=false;
class RelayDate extends Date{static now(){return clock}}
rctx.Date=RelayDate;rctx.tab='users';rctx.canPoll=()=>relayVisible;rctx.render=()=>{};
const relayFixture={queue:{pending:1,processing:0},sources:[{source:'github',status:'pending',cooldownUntil:'2099-01-01T00:00:00Z'}]};
rctx.window.studioFetch=async(url,opts)=>{relayReads.push(url);assert.equal(opts.cache,'no-store');if(url.includes('rotations'))return {ok:!rotationFailure,status:503,json:async()=>({jobs:[],accounts:[{profile:'profile-a',status:'registered',revision:'fixture',rotating:false}]})};return {ok:!relayFailure,status:503,json:async()=>relayFixture}};
await vm.runInContext('relevantOwnerMaintenance()',rctx);
assert.deepEqual(relayReads,['/api/reliability','/api/drive-key/rotations']);
assert.equal(vm.runInContext('relayAt',rctx),clock);assert.equal(vm.runInContext('rotationAt',rctx),clock);
assert.equal(vm.runInContext('maintenanceDelay()',rctx),300000); // provider work alone does not trigger maintenance polling
vm.runInContext('relay.queue.recent=[{status:"pending",source:"coordinator"}]',rctx);assert.equal(vm.runInContext('maintenanceDelay()',rctx),300000);
vm.runInContext('rotationStatus.jobs=[{status:"pending"}]',rctx);assert.equal(vm.runInContext('maintenanceDelay()',rctx),120000);vm.runInContext('rotationStatus.jobs=[]',rctx);
assert(vm.runInContext('rotationCurrent()',rctx));
let lifecycleHtml=vm.runInContext('securityControls()',rctx);
assert(lifecycleHtml.includes('Revoke Key'));assert(lifecycleHtml.includes('Generate Key'));
assert.match(lifecycleHtml,/data-key-action="revoke" data-key-profile="profile-a"\s*>Revoke Key/);
assert.match(lifecycleHtml,/data-key-action="generate" data-key-profile="profile-a" disabled/);
vm.runInContext("rotationStatus.accounts[0].status='revoked'",rctx);
lifecycleHtml=vm.runInContext('securityControls()',rctx);
assert.match(lifecycleHtml,/data-key-action="revoke" data-key-profile="profile-a" disabled/);
assert.match(lifecycleHtml,/data-key-action="generate" data-key-profile="profile-a"\s*>Generate Key/);
vm.runInContext("rotationStatus.accounts[0].status='generate_pending'",rctx);
assert.equal(vm.runInContext('maintenanceDelay()',rctx),120000);
vm.runInContext("rotationStatus.accounts[0].status='registered'",rctx);
clock+=299999;await vm.runInContext('relevantOwnerMaintenance()',rctx);assert.equal(relayReads.length,2);
clock++;await vm.runInContext('relevantOwnerMaintenance()',rctx);assert.equal(relayReads.length,4);
const confirmedAt=vm.runInContext('relayAt',rctx);
relayFailure=true;clock+=300000;await vm.runInContext('relevantOwnerMaintenance()',rctx);
assert.equal(relayReads.length,5);assert.equal(vm.runInContext('relayAt',rctx),confirmedAt);
assert.equal(vm.runInContext('relayAttemptAt',rctx),clock);assert.equal(vm.runInContext('maintenanceDelay()',rctx),120000);
assert(!vm.runInContext('rotationCurrent()',rctx));assert(vm.runInContext('securityControls()',rctx).includes('Last confirmed snapshot shown'));
relayFailure=false;rotationFailure=true;clock+=120000;await vm.runInContext('relevantOwnerMaintenance()',rctx);
assert.equal(relayReads.length,7);assert.equal(vm.runInContext('relayAt',rctx),clock);
assert.equal(vm.runInContext('rotationAt',rctx),confirmedAt);
assert(vm.runInContext('securityControls()',rctx).includes('Key replacement controls disabled until verified'));
assert(!vm.runInContext('rotationCurrent()',rctx));
rotationFailure=false;clock+=120000;await vm.runInContext('relevantOwnerMaintenance()',rctx);
assert.equal(relayReads.length,9);assert(vm.runInContext('rotationCurrent()',rctx));
rctx.tab='recovery';clock+=600000;await vm.runInContext('relevantOwnerMaintenance()',rctx);assert.equal(relayReads.length,10);assert.equal(relayReads.at(-1),'/api/reliability');assert(!vm.runInContext('rotationCurrent()',rctx));
rctx.tab='dashboard';clock+=600000;await vm.runInContext('readOwnerMaintenance(true)',rctx);assert.equal(relayReads.length,10);
rctx.tab='users';relayVisible=false;await vm.runInContext('readOwnerMaintenance(true)',rctx);assert.equal(relayReads.length,10);
assert(vm.runInContext('securityControls()',rctx).includes('Refresh paused'));
relayVisible=true;
let releaseRelay;
rctx.window.studioFetch=()=>new Promise(resolve=>releaseRelay=resolve);
const lateRelay=vm.runInContext('readOwnerMaintenance(true)',rctx);
rctx.accessMode='drive';rctx.data.role='none';vm.runInContext('clearPrivateDesk()',rctx);
releaseRelay({ok:true,json:async()=>relayFixture});await lateRelay;
assert.equal(vm.runInContext('relay',rctx),null);assert.equal(vm.runInContext('rotationStatus',rctx),null);
assert.equal(vm.runInContext('relayAt',rctx),0);assert.equal(vm.runInContext('rotationAt',rctx),0);
rctx.accessMode='owner';rctx.data.role='full';rctx.Date=Date;
console.log('PASS: Users/Recovery-only saved maintenance polling, no provider-health tab, truthful freshness, independent rotation status, owner-epoch late response rejection.');


// Explicit owner-only persistence: no autosave, safe revision compare, local changes retained.
const writes=[],notices=[];Object.assign(dctx,{tab:'planner',TextEncoder,confirm:()=>true,toast:x=>notices.push(x)});
dctx.window.studioFetch=async(url,options)=>{writes.push([url,options?.method||'GET',options?.body?JSON.parse(options.body):null]);if(url.includes('?profile='))return {ok:true,json:async()=>({profile:dctx.profile,revision:0,drafts:null})};return {ok:true,json:async()=>({profile:dctx.profile,revision:1})}};
dctx.confirm=()=>false;assert.equal(await vm.runInContext('savedDesk("save")',dctx),false);assert.equal(writes.length,0);dctx.confirm=()=>true;
assert.equal(await vm.runInContext('savedDesk("save")',dctx),true);
assert.equal(writes.length,2);assert(writes[0][0].endsWith('profile=profile-a'));assert.equal(writes[1][2].expectedRevision,0);assert.equal(writes[1][2].profile,'profile-a');assert.equal(writes[1][2].confirmed,true);
assert.equal(vm.runInContext('draftRevisions.get(profile)',dctx),1);assert(writes[1][2].drafts.fields&&Object.keys(writes[1][2].drafts.fields).length===0);assert.equal(writes[1][2].drafts.ideas.length,1);
dctx.window.studioFetch=async(url,options)=>({ok:false,status:409});
assert.equal(await vm.runInContext('savedDesk("save")',dctx),false);assert(notices.at(-1).includes('local draft is unchanged'));assert.equal(vm.runInContext('desk().ideas.length',dctx),1);
dctx.window.studioFetch=async()=>({ok:true,json:async()=>({profile:'profile-b',revision:2})});
assert.equal(await vm.runInContext('savedDesk("save")',dctx),false);assert(notices.at(-1).includes('profile mismatch'));assert.equal(vm.runInContext('draftRevisions.get(profile)',dctx),1);
dctx.window.studioFetch=async()=>({ok:true,json:async()=>({profile:'profile-a',revision:9})});
assert.equal(await vm.runInContext('savedDesk("save")',dctx),false);assert(notices.at(-1).includes('revision not verified'));
dctx.window.studioFetch=async()=>({ok:false,status:503});assert.equal(await vm.runInContext('savedDesk("save")',dctx),false);assert(notices.at(-1).includes('Local drafts kept'));
let finishDraft;dctx.window.studioFetch=()=>new Promise(r=>finishDraft=r);const pendingDraft=vm.runInContext('savedDesk("save")',dctx);dctx.profile='profile-b';finishDraft({ok:true,json:async()=>({profile:'profile-a',revision:2})});assert.equal(await pendingDraft,false);dctx.profile='profile-a';assert.equal(vm.runInContext('draftRevisions.get(profile)',dctx),1);
dctx.accessMode='drive';dctx.data.role='none';dctx.data.access='drive';let denied=0;dctx.window.studioFetch=async()=>{denied++};assert.equal(await vm.runInContext('savedDesk("save")',dctx),false);assert.equal(denied,0);
dctx.accessMode='owner';dctx.data.role='full';dctx.data.access='owner';dctx.window.studioFetch=async()=>({ok:true,json:async()=>({profile:'profile-a',revision:2,drafts:{ideas:[{title:'Restored',why:'Evidence',hook:2,fit:3,confidence:4}]}})});
assert.equal(await vm.runInContext('savedDesk("load")',dctx),true);assert.equal(vm.runInContext('desk().ideas[0].title',dctx),'Restored');assert.equal(vm.runInContext('desk().ideas[0].score',dctx),9);assert.equal(vm.runInContext('draftRevisions.get(profile)',dctx),2);
const {mountStyles}=await import('../worker/style-library.js');
async function styleSaveFixture(result){
 const all=[],noOp=()=>{},draw=new Proxy({createLinearGradient:()=>({addColorStop:noOp})},{get:(target,k)=>target[k]||noOp});
 class Element{
  constructor(tag){this.tag=tag;this.textContent='';this.children=[];this.style={};this.value='';all.push(this)}
  setAttribute(){} append(...children){this.children.push(...children)} replaceChildren(...children){this.children=children}
  getContext(){return draw}
 }
 const root=new Element('root'),style='style-1234567812345678',motion='motion-1234567812345678',catalog={defaults:{style,motion},entries:{[style]:{palette:['#112233','#FFFFFF']},[motion]:{}}},model={versions:[],favorite:''};
 const ctx=vm.createContext({root,catalog,model,document:{createElement:tag=>new Element(tag)},Option:function(label,value){this.label=label;this.value=value},matchMedia:()=>({matches:true}),requestAnimationFrame:noOp,save:async()=>{if(result instanceof Error)throw result;return result}});
 vm.runInContext('('+mountStyles.toString()+')(root,catalog,model,{save})',ctx);
 const saveButton=all.find(x=>x.tag==='button'&&x.textContent==='Save privately');assert(saveButton);await saveButton.onclick();
 return root.children.at(-1).textContent;
}
assert.equal(await styleSaveFixture(true),'Saved privately.');
assert.equal(await styleSaveFixture(false),'Not saved. Local draft retained.');
assert.equal(await styleSaveFixture(undefined),'Not saved. Local draft retained.');
assert.equal(await styleSaveFixture(Error('Revision conflict')),'Revision conflict');
assert(app.includes("if(technicalWrite()&&tab==='review'&&$('#styleLibrary'))mountStyles"));
console.log('PASS: shared style Save privately reports success only on verified true; cancel, conflict, wrong profile/revision, transport failure, or stale actor cannot claim success.');
assert(keyCode.includes('planner-drafts'));assert(!html.includes('data-tab="planner"'));
console.log('PASS: owner-only explicit profile-isolated save/load, verified CAS revision, unvalidated fields excluded, stale save conflict preserves local work and invalid access performs no write.');

// An authoritative stale-roster pause or real revocation clears already
// rendered private dashboard data, but a temporary pause keeps session
// and allows automatic visible polling to resume on next valid snapshot.
const savedGetCode=app.slice(app.indexOf('async function savedGet('),app.indexOf('let nativeSources=null'));
const accessCode=app.slice(app.indexOf('function discardDashboard('),app.indexOf('function switchProfile('));
const els={},navigations=[],alerts=[];
const el=k=>els[k]??=( {textContent:'private label',innerHTML:'private content',classList:{add(){},toggle(){}},disabled:false} );
let accessResponse={ok:false,status:503,json:async()=>({code:'drive_roster_stale'})},clearCount=0,renderCount=0;
const ac=vm.createContext({data:{account:'profile-fixture',workspace:{runs:[{run:'old-private'}]},events:[]},profile:'profile-fixture',runIndex:0,selectedNode:'old-node',lastPoll:42,accessMode:'drive',tab:'users',assignmentRunId:'',assignmentStepId:'',assignmentAgent:'',draftRefreshPending:false,studioLocked:false,appOpen:true,consoleRouteEpoch:0,pollError:false,loading:false,nextPoll:0,Date,window:{studioFetch:async()=>accessResponse},location:{pathname:'/',search:'',replace:x=>navigations.push(x)},document:{querySelectorAll:()=>[]},localStorage:{setItem(){}},$:el,esc:String,clearPrivateDesk:()=>clearCount++,updatePulse(){},canPoll:()=>true,pollDelay:()=>120000,activeRun(){return null},toast:m=>alerts.push(m),ensurePushConfig(){},draftUserEditing:()=>false,render:()=>renderCount++});
Object.assign(ac,{AbortController,setTimeout,clearTimeout});vm.runInContext(techCode+savedGetCode+accessCode,ac);await vm.runInContext('refresh()',ac);
assert.equal(ac.data,null);assert.equal(ac.accessMode,'drive');assert.equal(ac.studioLocked,false);assert.equal(clearCount,1);assert.equal(navigations.length,0);
assert(els['#body'].innerHTML.includes('Access resumes automatically'));assert(!els['#body'].innerHTML.includes('private content'));assert.equal(els['#profiles'].textContent,'');
accessResponse={ok:true,json:async()=>({account:'profile-fixture',actorProfile:'profile-fixture',access:'drive',role:'none',workspace:{runs:[]},events:[]})};await vm.runInContext('refresh()',ac);assert.equal(ac.data.access,'drive');assert.equal(renderCount,1);
let clearedMonitor=0;ac.clearPrivateDesk=()=>clearedMonitor++;
for(const mode of ['full','read_only','none']){ac.tab='api';accessResponse={ok:true,json:async()=>({account:'profile-fixture',actorProfile:'profile-fixture',access:'drive',role:mode,monitorAccess:mode,workspace:{runs:[]},events:[]})};await vm.runInContext('refresh()',ac);assert.equal(ac.tab,mode==='none'?'dashboard':'api')}
assert.equal(clearedMonitor,3);ac.tab='cloudflare';accessResponse={ok:true,json:async()=>({account:'profile-fixture',actorProfile:'profile-fixture',access:'drive',role:'full',monitorAccess:'full',workspace:{runs:[]},events:[]})};await vm.runInContext('refresh()',ac);assert.equal(ac.tab,'cloudflare');
// Same-role identity switch invalidates prior data and caches; a denied or
// failed dashboard read cannot leave the previous Full view actionable.
const beforeSwitch=clearedMonitor;accessResponse={ok:true,json:async()=>({account:'other-fixture',actorProfile:'other-fixture',access:'drive',role:'full',workspace:{runs:[]},events:[]})};await vm.runInContext('refresh()',ac);assert(clearedMonitor>beforeSwitch);assert.equal(ac.data.actorProfile,'other-fixture');await new Promise(r=>setImmediate(r));
accessResponse={ok:false,status:500};await vm.runInContext('refresh()',ac);assert.equal(ac.data,null);assert(els['#body'].innerHTML.includes('Access check unavailable'));
let lateDashboard;ac.window.studioFetch=()=>new Promise(r=>lateDashboard=r);ac.canPoll=()=>true;const hiddenRead=vm.runInContext('refresh()',ac);ac.canPoll=()=>false;lateDashboard({ok:true,json:async()=>({account:'other-fixture',actorProfile:'other-fixture',access:'drive',role:'full',workspace:{runs:[]},events:[]})});await hiddenRead;assert.equal(ac.data,null);ac.canPoll=()=>true;ac.window.studioFetch=async()=>accessResponse;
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
const usersCode=app.slice(app.indexOf('let accountSyncBusy=false'),app.indexOf('// Owner-only saved draft and review compatibility logic'));
const accountRequests=[],accountToasts=[];let accountReads=0;
const uctx=vm.createContext({data:{role:'full',roster:{accessState:'fresh',syncedAt:'2026-12-26T10:00:00Z'},profiles:[{id:'googledrive_a',label:'Primary',email:'a@example.test',accessKeyRegistered:true},{id:'googledrive_b',label:'Secondary',accessKeyRegistered:false}],requests:[],drive:{files:[]}},profile:'googledrive_a',tab:'users',accessMode:'owner',telemetryEpoch:0,canPoll:()=>true,render(){},toast:x=>accountToasts.push(x),refresh:async()=>{accountReads++},esc:dctx.esc,card:dctx.card,pill:dctx.pill,fmt:dctx.fmt,link:()=>'',window:{studioFetch:async(path,opts)=>{accountRequests.push([path,JSON.parse(opts.body)]);return {ok:true,json:async()=>({ok:true,id:'account-fixture',message:'Account sync queued'})}}}});
vm.runInContext(techCode+usersCode,uctx);
let userView=vm.runInContext('users()',uctx);assert(userView.includes('Request account sync'));assert(userView.includes('Roster verified'));assert(userView.includes('Key registered'));assert(userView.includes('Registration pending'));
await vm.runInContext('requestAccountSync()',uctx);
assert.equal(accountRequests.length,1);assert.equal(accountRequests[0][0],'/api/request');assert.deepEqual(accountRequests[0][1],{kind:'refresh',value:'accounts',profile:'workspace',confirmed:true});
vm.runInContext("data.requests=[{kind:'refresh',value:'accounts',status:'pending',created:'2026-12-26T10:02:00Z'}];data.roster.accessState='paused'",uctx);
assert(vm.runInContext('users()',uctx).includes('Drive access paused'));assert(vm.runInContext('users()',uctx).includes('Account sync queued'));
await vm.runInContext('requestAccountSync()',uctx);assert.equal(accountRequests.length,1);
const permCode=app.slice(app.indexOf('let monitorPermissions=null'),app.indexOf('function users(){'));const permRequests=[],permToasts=[];let permMode='full';const permRevision='a'.repeat(64);const permCtx=vm.createContext({accessMode:'owner',tab:'users',data:{role:'full',profiles:[{id:'synthetic-profile',label:'Fixture'}]},canPoll:()=>true,render(){},toast:m=>permToasts.push(m),esc:String,window:{studioFetch:async(path,opts)=>{permRequests.push([path,opts.method||'GET',opts.body||null]);if(opts.method==='POST'){const b=JSON.parse(opts.body);permMode=b.mode;return {ok:true,json:async()=>({ok:true,profile:b.profile,mode:b.mode})}}return {ok:true,json:async()=>({permissions:[{profile:'synthetic-profile',mode:permMode,revision:permRevision,updated:null}]})}}}});
const stepCode=app.slice(app.indexOf('const stepUpPaths='),app.indexOf('// Identity is private;'));permCtx.confirm=()=>true;permCtx.telemetryEpoch=0;permCtx.rotationStatus=null;vm.runInContext(techCode+stepCode+permCode,permCtx);await vm.runInContext('refreshMonitorPermissions()',permCtx);const permissionControl=vm.runInContext('monitorPermissionControl("synthetic-profile")',permCtx);assert(permissionControl.includes('Full access'));assert(permissionControl.includes('Read-only'));assert(permissionControl.includes('None'));assert(permissionControl.includes('Apply'));assert(permissionControl.includes('disabled'));
vm.runInContext('pendingMonitorModes.set("synthetic-profile","read_only")',permCtx);assert.equal(permRequests.length,1);await vm.runInContext('applyMonitorPermission("synthetic-profile")',permCtx);assert.equal(permRequests[1][0],'/api/monitor-permissions');assert.deepEqual(JSON.parse(permRequests[1][2]),{profile:'synthetic-profile',mode:'read_only',revision:permRevision,confirmed:true});assert(permToasts.includes('Technical access updated.'));assert(vm.runInContext('monitorPermissionControl("synthetic-profile")',permCtx).includes('Technical access: <strong>Read-only'));
// Conflict must never reuse stale CAS without explicit re-Apply.
permCtx.window.studioFetch=async(path,opts)=>{permRequests.push([path,opts.method||'GET',opts.body||null]);return opts.method==='POST'?{ok:false,status:409}:{ok:true,json:async()=>({permissions:[{profile:'synthetic-profile',mode:'full',revision:'b'.repeat(64)}]})}};
vm.runInContext('pendingMonitorModes.set("synthetic-profile","none")',permCtx);await vm.runInContext('applyMonitorPermission("synthetic-profile")',permCtx);assert(permToasts.some(x=>x.includes('Apply again')));assert.equal(permRequests.filter(x=>x[1]==='POST').length,2);assert(vm.runInContext('monitorPermissionControl("synthetic-profile")',permCtx).includes('Technical access: <strong>Full access'));
permCtx.window.studioFetch=async(path,opts)=>{permRequests.push([path,opts.method||'GET',opts.body||null]);return {ok:false,status:503}};await vm.runInContext('applyMonitorPermission("synthetic-profile")',permCtx);assert(!vm.runInContext('monitorPermissionControl("synthetic-profile")',permCtx).includes('Apply'));assert(vm.runInContext('monitorPermissionsError',permCtx).includes('Refresh permissions'));
let latePermissionList;permCtx.window.studioFetch=()=>new Promise(r=>latePermissionList=r);const waitingPermission=vm.runInContext('refreshMonitorPermissions(true)',permCtx);permCtx.accessMode='drive';permCtx.data.role='none';vm.runInContext('clearMonitorPermissions()',permCtx);latePermissionList({ok:true,json:async()=>({permissions:[{profile:'synthetic-profile',mode:'full',revision:'c'.repeat(64)}]})});await waitingPermission;assert.equal(vm.runInContext('monitorPermissions',permCtx),null);
const requestsBeforeDrive=permRequests.length;
permCtx.accessMode='drive';permCtx.data.role='none';await vm.runInContext('refreshMonitorPermissions(true)',permCtx);await vm.runInContext('applyMonitorPermission("synthetic-profile")',permCtx);assert.equal(permRequests.length,requestsBeforeDrive);assert.equal(vm.runInContext('monitorPermissionControl("synthetic-profile")',permCtx),'');
permCtx.data={access:'drive',role:'read_only',monitorAccess:'read_only',roster:{accessState:'fresh'},profiles:[{id:'own-only',label:'Own'}]};permCtx.window.studioFetch=async(path,opts)=>{permRequests.push([path,opts.method||'GET',opts.body||null]);return {ok:true,json:async()=>({permissions:[{profile:'synthetic-profile',label:'Fixture',mode:'full',revision:permRevision,updated:null}]})}};await vm.runInContext('refreshMonitorPermissions(true)',permCtx);assert(!vm.runInContext('monitorPermissionControl("synthetic-profile")',permCtx).includes('Apply'));const before=permRequests.filter(x=>x[1]==='POST').length;await vm.runInContext('applyMonitorPermission("synthetic-profile")',permCtx);assert.equal(permRequests.filter(x=>x[1]==='POST').length,before);permCtx.data.role=permCtx.data.monitorAccess='full';permCtx.data.profiles.push({id:'synthetic-profile',label:'Fixture'});assert(vm.runInContext('monitorPermissionControl("synthetic-profile")',permCtx).includes('Apply'));assert.equal(permCtx.data.profiles[0].id,'own-only');console.log('PASS: technical Full explicit Apply/CAS; Read-only views without writes; None denied, workflow profile stays isolated.');
uctx.accessMode='drive';uctx.data.role='read_only';userView=vm.runInContext('users()',uctx);assert(userView.includes('Refresh saved view'));assert(!userView.includes('Registration pending'));assert(!userView.includes('Request account sync'));
await vm.runInContext('requestAccountSync()',uctx);assert.equal(accountRequests.length,1);assert.equal(accountReads,2);
console.log('PASS: account sync queues authoritative owner request; displays truthful registration and stale status; Drive view read-only.');
// Master recovery generates the replacement key locally, requires explicit
// save confirmation, sends only derived proofs and never sends old/new key.
{
 const recoveryCode=app.slice(app.indexOf('async function recoverMasterKey()'),app.indexOf('async function handleOwnerMaintenance(')),sent=[],downloaded=[],notices=[];
 let yes=true,downloadCount=0,hidden=false;
 const c=vm.createContext({accessMode:'drive',data:{access:'drive',role:'full',actorProfile:'fixture'},telemetryEpoch:1,canPoll:()=>!hidden,crypto:globalThis.crypto,TextEncoder,btoa,Blob,Date,URL:{createObjectURL(b){downloaded.push(b);return 'blob:fixture'},revokeObjectURL(){}},document:{createElement(){return {click(){downloadCount++},remove(){}}},body:{append(){}}},setTimeout(){},confirm:()=>yes,toast:m=>notices.push(m),refresh:async()=>{},readOwnerMaintenance:async()=>{},discardDashboard(){},location:{replace(){}},window:{studioFetch:async()=>({ok:true,json:async()=>({salt:'d'.repeat(64)})})}});
 vm.runInContext(techCode+stepCode+recoveryCode,c);c.post=async(path,body)=>{sent.push([path,JSON.stringify(body)]);return {ok:true,json:async()=>({ok:true})}};vm.runInContext('securityPost=post',c);
 await vm.runInContext('recoverMasterKey()',c);assert.equal(downloadCount,1);assert.equal(sent.length,1);assert.equal(sent[0][0],'/api/security/recover-owner');const raw=await downloaded[0].text(),body=JSON.parse(sent[0][1]);assert.equal(raw.length,43);assert(!sent[0][1].includes(raw));assert.equal(body.newSalt.length,64);assert.equal(body.newProof.length,43);assert.equal(body.confirmed,true);assert(!Object.hasOwn(body,'currentProof'));
 c.data.role='read_only';await vm.runInContext('recoverMasterKey()',c);assert.equal(sent.length,1);
 c.data.role='full';yes=false;await vm.runInContext('recoverMasterKey()',c);assert.equal(sent.length,1);
 c.accessMode='owner';c.data={access:'owner',role:'full'};yes=true;vm.runInContext('localProofDialog=async()=>"synthetic-master-key"',c);await vm.runInContext('recoverMasterKey()',c);assert.equal(sent.length,2);assert.equal(sent[1][0],'/api/security/rotate-owner');assert.equal(JSON.parse(sent[1][1]).currentProof.length,43);assert(!sent[1][1].includes('synthetic-master-key'));assert.equal(downloadCount,2);
 console.log('PASS: synthetic Full/master recovery shares one UI, local replacement key and explicit consent, only new proof/salt sent by delegated Full; old master proof stays required for master credential.')
}

// Synthetic proof only. Final body digest, proof and one-use challenge must
// remain transient, exactly bound to the action, with no dispatch on cancel,
// expiry or role loss.
{
 const body={confirmed:true},path='/api/discord/notifications/register',key='A'.repeat(43),salt='b'.repeat(64),challenge='C'.repeat(43),calls=[];
 const c=vm.createContext({accessMode:'drive',data:{access:'drive',role:'full',actorProfile:'fixture'},canPoll:()=>true,telemetryEpoch:1,crypto:globalThis.crypto,TextEncoder,btoa,Date,window:{studioFetch:async(url,opts)=>{calls.push([url,opts]);if(url.endsWith('/challenge'))return {ok:true,json:async()=>({challenge,salt,expiresAt:new Date(Date.now()+120000).toISOString()})};return {ok:true}}}});
 vm.runInContext(techCode+stepCode,c);c.syntheticKey=key;c.syntheticBody=body;c.syntheticPath=path;
 vm.runInContext('localProofDialog=async()=>syntheticKey',c);
 assert((await vm.runInContext('securityPost(syntheticPath,syntheticBody)',c)).ok);assert.equal(calls.length,2);const raw=JSON.stringify(body),expected=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
 assert.deepEqual(JSON.parse(calls[0][1].body),{action:path,payloadHash:expected});assert.equal(calls[1][0],path);assert.equal(calls[1][1].body,raw);assert.equal(calls[1][1].headers['X-Console-Step-Up'],challenge);assert.equal(calls[1][1].headers['X-Console-Step-Up-Proof'].length,43);assert(!JSON.stringify(calls).includes(key));
 vm.runInContext('localProofDialog=async()=>null',c);await assert.rejects(vm.runInContext('securityPost(syntheticPath,syntheticBody)',c));assert.equal(calls.length,2);
 c.data.role='read_only';await assert.rejects(vm.runInContext('securityPost(syntheticPath,syntheticBody)',c));assert.equal(calls.length,2);
 c.data.role='full';vm.runInContext('localProofDialog=async()=>syntheticKey',c);c.window.studioFetch=async(url,opts)=>{calls.push([url,opts]);c.data.role='none';return {ok:true,json:async()=>({challenge,salt,expiresAt:new Date(Date.now()+120000).toISOString()})}};await assert.rejects(vm.runInContext('securityPost(syntheticPath,syntheticBody)',c));assert.equal(calls.length,3);
 c.data.role='full';c.window.studioFetch=async(url,opts)=>{calls.push([url,opts]);return {ok:true,json:async()=>({challenge,salt,expiresAt:new Date(Date.now()-1).toISOString()})}};await assert.rejects(vm.runInContext('securityPost(syntheticPath,syntheticBody)',c));assert.equal(calls.length,4);
 console.log('PASS: delegated Full fresh proof is action/body-bound, raw key never transmitted, cancelled/expired/downgraded step-up sends no mutation.')
}
{
 const pushCode=app.slice(app.indexOf('function pushActor(){'),app.indexOf('async function disablePush(){')+app.slice(app.indexOf('async function disablePush(){')).indexOf('\n'));
 let resolveSub,resolveConfig,remote=0,unsub=0,toasts=[];
 const sub={endpoint:'https://fixture.invalid/push',unsubscribe:async()=>unsub++};
 const c=vm.createContext({accessMode:'drive',data:{access:'drive',role:'full',actorProfile:'one'},telemetryEpoch:1,canPoll:()=>true,pushReady:Promise.resolve({pushManager:{getSubscription:()=>new Promise(r=>resolveSub=r)}}),pushConfig:null,pushConfigEpoch:0,pushConfigLoading:false,toast:m=>toasts.push(m),window:{studioFetch:async(url,opts)=>{remote++;return {ok:true,json:async()=>({message:'OK'})}}}});
 vm.runInContext(techCode+pushCode,c);const stale=vm.runInContext('testPush()',c);await new Promise(r=>setImmediate(r));c.data.actorProfile='two';resolveSub(sub);await stale;assert.equal(remote,0);
 c.pushReady=Promise.resolve({pushManager:{getSubscription:async()=>sub}});c.window.studioFetch=()=>new Promise(r=>resolveConfig=r);const remove=vm.runInContext('disablePush()',c);await new Promise(r=>setImmediate(r));c.data.role='none';resolveConfig({ok:true,json:async()=>({message:'OK'})});await remove;assert.equal(unsub,0);assert.equal(toasts.length,0);
 c.data.role='full';c.window.studioFetch=()=>new Promise(r=>resolveConfig=r);vm.runInContext('ensurePushConfig()',c);vm.runInContext('clearPushConfig()',c);resolveConfig({ok:true,json:async()=>({available:true,publicKey:'fixture'})});await new Promise(r=>setImmediate(r));assert.equal(c.pushConfig,null);
 console.log('PASS: pending browser push tasks cannot submit as a changed actor or unsubscribe after downgrade; stale config discarded.')
}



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
// Server-only modules compose the exact existing HTTP resources. The browser
// receives the same bundled script/inline style and no additional source URL.
const {page,manifest:moduleManifest,sw:moduleSW}=await import('../worker/studio-page.js');
const {css:moduleCSS}=await import('../worker/studio-style.js');
const {client:moduleClient,lockClient:moduleLock}=await import('../worker/studio-client.js');
const {assetBytes,icon,iconPng,icon512,logoPng}=await import('../worker/studio-assets.js');
assert.equal(hostedModules,page);assert.equal(moduleCSS,css);
for(const [path,value] of [['/app.js',moduleClient+moduleLock],['/manifest.webmanifest',JSON.stringify(moduleManifest)],['/sw.js',moduleSW],['/icon.svg',icon]]){
 assert.equal(await(await studioModuleWorker.fetch(new Request(fixtureOrigin+path),{})).text(),value,path);
}
for(const [path,value] of [['/icon.png',iconPng],['/icon-512.png',icon512],['/logo.png',logoPng]]){
 assert.deepEqual(new Uint8Array(await(await studioModuleWorker.fetch(new Request(fixtureOrigin+path),{})).arrayBuffer()),assetBytes(value),path);
}
for(const path of ['/studio-client.js','/studio-assets.js','/studio-page.js','/studio-style.js'])assert.equal((await studioModuleWorker.fetch(new Request(fixtureOrigin+path),{})).status,401);
console.log('PASS: source modules retain existing route output and add no browser source endpoints.');
// Direct upload consumes the exact repository JSON without relying on raw
// JSON module MIME/import-attribute support in the provider. Generated module
// exists only in a disposable package, with no source or credential writes.
const {writeWorkerPackage,workerModules}=await import('./package-worker.mjs');
const {mkdtempSync,writeFileSync:writeFixture,rmSync}=await import('node:fs');
const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {pathToFileURL}=await import('node:url');
const moduleMap=workerModules();
assert(moduleMap.has('style-library.js')&&moduleMap.has('style-catalog.js'));
assert(moduleMap.get('studio-client.js').includes("import styleCatalog from './style-catalog.js';"));
assert(!moduleMap.get('studio-client.js').includes('../../codevideo/presets/index.json'));
const packageTemp=mkdtempSync(join(tmpdir(),'console-package-fixture-')),upload=join(packageTemp,'modules');
try{
 assert.deepEqual(writeWorkerPackage(upload),[...moduleMap.keys()]);
 assert.throws(()=>writeWorkerPackage(upload));
 writeFixture(join(packageTemp,'package.json'),'{"type":"module"}');
 const {default:packaged}=await import(pathToFileURL(join(upload,'studio.js')).href);
 const {default:packagedGate}=await import(pathToFileURL(join(upload,'index.js')).href);
 const {default:canonicalGate}=await import('../worker/index.js');
 for(const path of ['/','/stats','/app.js','/manifest.webmanifest','/sw.js','/icon.svg','/icon.png','/icon-512.png','/logo.png']){
  const request=()=>new Request(fixtureOrigin+path,{headers:{'oai-authenticated-user-id':'synthetic-owner'}});
  const a=await studioModuleWorker.fetch(request(),{}),b=await packaged.fetch(request(),{});
  assert.equal(a.status,b.status,path);assert.deepEqual([...a.headers],[...b.headers],path);assert.deepEqual(new Uint8Array(await a.arrayBuffer()),new Uint8Array(await b.arrayBuffer()),path);
 }
 for(const path of ['/','/key.js','/api/dashboard']){
  const request=()=>new Request(fixtureOrigin+path);
  const a=await canonicalGate.fetch(request(),{}),b=await packagedGate.fetch(request(),{});
  assert.equal(a.status,b.status,path);assert.deepEqual([...a.headers],[...b.headers],path);assert.deepEqual(new Uint8Array(await a.arrayBuffer()),new Uint8Array(await b.arrayBuffer()),path);
 }
}finally{rmSync(packageTemp,{recursive:true,force:true})}
console.log('PASS: packaged ESM catalog and full existing route responses match source exactly.');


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
 assert(publicTag.startsWith('<a '));assert(publicTag.includes('href="https://pidailey.github.io/birthday/"'));assert(publicTag.includes('target="_blank"'));assert(publicTag.includes('rel="noopener noreferrer"'));assert(publicTag.includes('referrerpolicy="no-referrer"'));
 assert(!publicTag.includes('?')&&!publicTag.includes('#'));
 const bow=launcher.match(/class="gng-bow" src="data:image\/png;base64,([A-Za-z0-9+/=]+)"/)?.[1];assert(bow);assert.equal(createHash('sha256').update(Buffer.from(bow,'base64')).digest('hex'),'7ddef0ebcaa4cc37fae83bdbfee087d29d5c0ecbf3c71cc0c9b8ae5b6df43733');
 assert(!launcher.includes('Public site • opens in a separate tab.'));assert(!launcher.includes('Video workflow, handoffs, Drive assets and analytics.'));assert(!launcher.includes('Private console · Public module'));assert(!launcher.includes('id="lock-console"'));assert(!launcher.includes('class="module-type"'));assert(!launcher.includes('class="module-description"'));assert(!launcher.includes('class="console-footer"'));assert(!launcher.includes('?module=gng-house'));assert(!launcher.includes('<iframe'));assert(!launcher.includes('prefetch'));assert(!launcher.includes('token='));assert(!launcher.includes('Locks Console'));assert(!launcher.includes('sign-out check'));
 assert(markup.includes('aria-label="Back to Console modules"'));
}
assert(!app.includes('studioOpenGngHouse'));assert(!app.includes('pidailey.github.io/birthday/'));assert(!keyCode.includes('studioOpenGngHouse'));assert(!keyCode.includes('window.open('));assert(html.includes('<meta name="referrer" content="no-referrer">'));
const legacyLink=html.match(/<a[^>]*id="legacy-gng-link"[^>]*>/)?.[0];assert(legacyLink);assert(legacyLink.includes('href="https://pidailey.github.io/birthday/"'));assert(legacyLink.includes('target="_blank"'));assert(legacyLink.includes('rel="noopener noreferrer"'));assert(legacyLink.includes('referrerpolicy="no-referrer"'));assert(legacyLink.includes('hidden'));
const hostedCSS=hostedModules.match(/<style>([\s\S]*?)<\/style>/)?.[1];assert.equal(hostedCSS,css);
for(const detail of ['.console-module-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))','.console-module-grid{grid-template-columns:1fr','.console-module-card:focus-visible','.console-module-card{display:flex;min-width:0','background-image:radial-gradient(circle,#303030 1px,transparent 1px)','@media(max-width:340px)','min-height:44px'])assert(css.includes(detail),detail);
// OLED palette: only the live-status circle may use color. Preserve semantic patterns and legible critical text.
const dotRules=[...css.matchAll(/\.live-dot(?:\.(?:good|warm|bad))?:before\{[^}]+\}/g)].map(m=>m[0]);
assert.equal(dotRules.length,4);assert(dotRules[0].includes('background:#facc15;box-shadow:none'));
assert.deepEqual(dotRules.slice(1),['.live-dot.good:before{background:#22c55e}','.live-dot.warm:before{background:#facc15}','.live-dot.bad:before{background:#ef4444}']);
assert(!dotRules.join('').includes('box-shadow:0'));assert(!dotRules.join('').includes('filter:'));
const monochromeCSS=dotRules.reduce((remaining,rule)=>remaining.replace(rule,''),css);
for(const [color] of monochromeCSS.matchAll(/#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{4}\b|#[0-9a-f]{3}\b/gi)){
 const h=color.slice(1),n=h.length<=4?1:2;assert(h.slice(0,n)===h.slice(n,n*2)&&h.slice(0,n)===h.slice(n*2,n*3),color);
}
for(const detail of ['--bg:#000','--panel:#101010','--text:#fff','--muted:#b8b8b8','border-style:dashed','border-style:double','outline:2px solid #fff'])assert(css.includes(detail),detail);
assert(!html.includes('Private workspace · adaptive refresh · GitHub push'));
assert(app.includes('stroke-dasharray'));assert(app.includes('data-dash'));
const relativeLuminance=hex=>{const v=parseInt(hex,16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
const contrast=(a,b)=>(relativeLuminance(a)+.05)/(relativeLuminance(b)+.05);
assert(contrast('ff','10')>=4.5);assert(contrast('b8','18')>=4.5);assert(contrast('f0','08')>=4.5);
console.log('PASS: OLED neutral palette, high contrast text, pattern-distinct status/series and footer removed.');
assert(html.includes('Pidailey Workflow'));assert(!html.includes('id="lock-console"'));assert(html.includes('id="lock-mobile"'));assert(html.includes('id="lock-studio"'));assert(html.includes('id="back-console"'));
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
routeContext.location.search='?app=pidailey&view=api';assert(vm.runInContext('consoleWantsApp()',routeContext));vm.runInContext('showConsoleRoute(consoleWantsApp())',routeContext);assert.equal(routeContext.tab,'api');assert.equal(resumes,3);routeContext.location.search='?view=api';assert(vm.runInContext('consoleWantsApp()',routeContext));
routeContext.history.replaceState=(a,b,url)=>{routeHistory.push(url);routeContext.location.search='?'+url.split('?')[1]};
for(const retired of ['reliability','planner','planning']){routeContext.location.search='?view='+retired;assert(vm.runInContext('consoleWantsApp()',routeContext));vm.runInContext('showConsoleRoute(consoleWantsApp())',routeContext);assert.equal(routeContext.tab,'dashboard');assert.equal(routeHistory.at(-1),'/?app=pidailey')}
routeContext.studioLocked=true;vm.runInContext('showConsoleRoute(false,true)',routeContext);assert.equal(routeContext.appOpen,true);
console.log('PASS: hosted and generated Modules launcher, private native button and public direct link with exact bowtie, responsive/keyboard styling and focus, legacy metrics deep link, private view clearing and preserved local drafts.');
// The actual hosted/generated shell has the same role-gated grouped navigation
// and nonmodal mobile disclosure, not horizontally hidden tab buttons.
for(const markup of [staticModuleTemplate,hostedModules]){
 const shell=markup.slice(markup.indexOf('id="workflow-shell"'));
 assert(shell.includes('id="section-menu"'));assert(shell.includes('aria-expanded="false"'));assert(shell.includes('aria-controls="section-nav"'));assert(shell.includes('id="section-sidebar" data-menu-open="false"'));
 assert(shell.includes('<p class="nav-label">Workflow</p>'));assert(shell.includes('<p class="nav-label">Monitoring</p>'));assert(shell.includes('<p class="nav-label">Settings</p>'));assert.equal((shell.match(/id="refresh" title=/g)||[]).length,1);
 assert(!shell.includes('title="Queue a source sync">Sync</button>'));assert(shell.includes('id="lock-studio"'));assert(shell.includes('id="lock-mobile"'));
 const markupTabs=[...shell.matchAll(/<button data-tab="([^"]+)"([^>]*)>/g)];assert.equal(markupTabs.length,12);assert.equal(new Set(markupTabs.map(x=>x[1])).size,12);assert(!markupTabs.some(x=>['planner','reliability'].includes(x[1])));
 for(const row of markupTabs)if(!['dashboard','live','qa','users'].includes(row[1]))assert(row[2].includes('hidden'),row[1]+' visible before validated session');
}
for(const detail of ['#workflow-shell{--bg:#000','grid-template-columns:216px minmax(0,1fr)','#workflow-shell .nav-group','#workflow-shell .sidebar[data-menu-open="true"] .nav{display:flex}','@media(max-width:860px)','@media(max-width:360px)','#workflow-shell .account select{flex:1 1 130px','min-height:44px','#workflow-shell .infra-table{max-width:100%','overflow-x:auto','font-variant-numeric:tabular-nums','#workflow-shell .primary','#workflow-shell :is(button,a,select,input,textarea,summary):focus-visible'])assert(css.includes(detail),detail);
const navRoleCode=app.slice(app.indexOf('function mobileSections(){'),app.indexOf("document.addEventListener('click',e=>{let b"));
const menuListenerCode=app.slice(app.indexOf("$('#section-menu')?.addEventListener"),app.indexOf("window.addEventListener('popstate'"));
const roleIds=['dashboard','live','handoffs','assignments','recovery','qa','agents','review','analytics','cloudflare','api','users'];
const menuHarness=(width)=>{
 let focused=null;const listeners={},actions={},els={},buttons=roleIds.map(id=>({dataset:{tab:id},hidden:true,attrs:{},classList:{toggle(){}},closest:()=>({}),setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},focus(){focused=id}}));
 const groups=[buttons.slice(0,8),buttons.slice(8,11),buttons.slice(11)].map(arr=>({hidden:false,querySelectorAll:()=>arr}));
 const element=k=>els[k]??=({dataset:{menuOpen:'false'},attrs:{},hidden:false,textContent:'',innerHTML:'',classList:{toggle(){}},setAttribute(name,val){this.attrs[name]=val},focus(){focused=k},addEventListener(n,fn){actions[k+':'+n]=fn},insertAdjacentHTML(position,content){this.innerHTML+=content},contains(x){return buttons.includes(x)||x===els['#section-menu']},querySelector(sel){return sel.includes('aria-current')?buttons.find(x=>x.attrs['aria-current']==='page'&&!x.hidden):buttons.find(x=>!x.hidden)}});
 const doc={activeElement:null,querySelectorAll(sel){if(sel==='.nav-group')return groups;if(sel==='[data-tab]')return buttons;return []},addEventListener(n,fn){listeners[n]=fn}};
 const stub=()=>'',ctx=vm.createContext({window:{matchMedia:q=>({matches:width<=860}),innerWidth:width},document:doc,$:element,appOpen:true,studioLocked:false,tab:'api',accessMode:'owner',data:{workspace:{runs:[]},profiles:[],access:'owner',role:'full'},profile:'fixture',STUDIO_NAMES:{agents:'Agent control center',review:'Video review'},esc:String,fmt:String,monitorNativeAccess(){return ctx.data?.role!=='none'},current:stub,live:stub,handoffs:stub,assignments:stub,recovery:stub,qa:stub,analytics:stub,cloudflare:stub,apiMonitor:stub,users:stub,agents:stub,review:stub,securityControls:()=>'<p>owner-security-fixture</p>',checkpointControls:()=>'<p>owner-checkpoint-fixture</p>',nativeStatusCard:stub,clearDiscordIdentity(){},clearApiEphemeral(){},ensureGatewayStatus(){},refreshInfra(){},refreshMonitorPermissions(){},relevantOwnerMaintenance(){},requestAnimationFrame(){},drawGraph(){}});
 // No review video exists in this fixture.
 ctx.$=k=>k==='#reviewPlayer'?null:element(k);vm.runInContext(techCode+navRoleCode,ctx);vm.runInContext(menuListenerCode,ctx);
 return {ctx,buttons,groups,els,element,actions,listeners,focus:()=>focused}
};
for(const width of [320,375,390,1440]){
 const h=menuHarness(width),by=id=>h.buttons.find(x=>x.dataset.tab===id);
 for(const mode of ['owner','full','read_only','none']){
  h.ctx.accessMode=mode==='owner'?'owner':'drive';h.ctx.data={workspace:{runs:[]},profiles:[],access:h.ctx.accessMode,role:mode==='owner'?'full':mode,monitorAccess:mode};h.ctx.tab='api';
  vm.runInContext('render()',h.ctx);assert.equal(by('api').hidden,mode==='none');assert.equal(by('cloudflare').hidden,mode==='none');assert.equal(by('agents').hidden,false);assert.equal(by('users').hidden,mode==='none');assert.equal(h.groups[1].hidden,mode==='none');
  assert.equal(h.element('#refresh').hidden,mode!=='none');assert.equal(h.element('#heading').textContent,mode==='none'?'Pipeline':'API Monitor');
 }
 h.ctx.accessMode='owner';h.ctx.data={workspace:{runs:[]},profiles:[],access:'owner',role:'full'};h.ctx.tab='api';vm.runInContext('render()',h.ctx);
 h.actions['#section-menu:click']();assert.equal(h.element('#section-menu').attrs['aria-expanded'],width<=860?'true':'false');
 if(width<=860){assert.equal(h.focus(),'api');assert.equal(h.element('#section-sidebar').dataset.menuOpen,'true');let prevented=false;h.listeners.keydown({key:'Escape',preventDefault(){prevented=true}});assert(prevented);assert.equal(h.element('#section-menu').attrs['aria-expanded'],'false');assert.equal(h.focus(),'#section-menu');h.actions['#section-menu:click']();h.listeners.click({target:{}});assert.equal(h.element('#section-menu').attrs['aria-expanded'],'false');h.actions['#section-menu:click']();vm.runInContext("setSectionMenu(false,'heading')",h.ctx);assert.equal(h.focus(),'#heading')}
 else assert.equal(h.element('#section-sidebar').dataset.menuOpen,'false');
 h.ctx.tab='dashboard';vm.runInContext('render()',h.ctx);assert.equal(h.element('#refresh').hidden,false);assert.equal(h.element('#refresh').textContent,'Sync now');
 h.ctx.tab='users';vm.runInContext('render()',h.ctx);assert(h.element('#body').innerHTML.includes('owner-security-fixture'));assert(!h.element('#body').innerHTML.includes('owner-checkpoint-fixture'));
 h.ctx.tab='recovery';vm.runInContext('render()',h.ctx);assert(h.element('#body').innerHTML.includes('owner-checkpoint-fixture'));assert(!h.element('#body').innerHTML.includes('owner-security-fixture'));
 for(const retired of ['reliability','planner']){h.ctx.tab=retired;vm.runInContext('render()',h.ctx);assert.equal(h.ctx.tab,'dashboard');assert.equal(h.element('#heading').textContent,'Pipeline')}
 h.ctx.accessMode='drive';h.ctx.data.role='none';h.ctx.tab='users';vm.runInContext('render()',h.ctx);assert(!h.element('#body').innerHTML.includes('owner-security-fixture'));
}
console.log('PASS: grouped role-filtered control-panel navigation; 320/375/390 disclosure and focus, Escape/outside close and desktop state, single workflow refresh and monitor-specific controls.');

// Closing the application must stop even an already-started dashboard response
// from restoring private data or causing a second background fetch.
let releaseAppDashboard;ac.studioLocked=false;ac.appOpen=true;ac.consoleRouteEpoch=7;ac.profile='profile-fixture';ac.loading=false;ac.data=null;ac.canPoll=()=>ac.appOpen;
const previousRenders=renderCount;ac.window.studioFetch=()=>new Promise(resolve=>releaseAppDashboard=resolve);
const closingApp=vm.runInContext('refresh()',ac);ac.appOpen=false;ac.consoleRouteEpoch++;
releaseAppDashboard({ok:true,json:async()=>({account:'profile-fixture',actorProfile:'profile-fixture',access:'drive',role:'none',workspace:{runs:[{run:'private-late'}]},events:[]})});await closingApp;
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
// Direct Worker first-party restore: only one credential-free request and
// one safe navigation; no local/session storage, raw key, or refresh grant.
const resumeCode=workerKeyCode.slice(workerKeyCode.indexOf('async function resumeRememberedCookie(){'),workerKeyCode.indexOf("if(invite){go.textContent="));
async function cookieResumeFixture({search='',pathname='/',status=204,origin='https://console.pidailey.workers.dev',online=true,invite='',timeout=false,networkError=false}={}){
 const requests=[],navigations=[],historyWrites=[],msg={textContent:''};
 const c=vm.createContext({location:{origin,search,pathname,replace:x=>navigations.push(x)},history:{replaceState:(a,b,x)=>historyWrites.push(x)},navigator:{onLine:online},invite,URLSearchParams,AbortController,authBusy:false,syncAuthControls(){},msg,endAuth(){c.authBusy=false},setTimeout:fn=>{if(timeout)queueMicrotask(fn);return 1},clearTimeout(){},fetch:async(path,options)=>{requests.push({path,options});if(networkError)throw TypeError('offline');if(timeout){await Promise.resolve();assert(options.signal.aborted)}return {status}}});
 vm.runInContext(resumeCode,c);await vm.runInContext('resumeRememberedCookie()',c);return {requests,navigations,historyWrites,msg,busy:c.authBusy};
}
const resumedCookie=await cookieResumeFixture({search:'?app=pidailey&view=cloudflare&token=private-fixture'});
assert.deepEqual(resumedCookie.navigations,['/?app=pidailey&view=cloudflare&_resume=1']);assert.equal(resumedCookie.requests.length,1);
const req= resumedCookie.requests[0];assert.equal(req.path,'/auth/session');assert.equal(req.options.method,'POST');assert.equal(req.options.credentials,'same-origin');assert.equal(req.options.cache,'no-store');assert.equal(req.options.body,undefined);assert.equal(req.options.headers,undefined);
assert.deepEqual((await cookieResumeFixture({search:'?app=evil&view=https://evil.test&return=//evil.test'})).navigations,['/?_resume=1']);
assert.deepEqual((await cookieResumeFixture({pathname:'/stats',search:'?view=api'})).navigations,['/?view=cloudflare&_resume=1']);
assert.deepEqual((await cookieResumeFixture({search:'?app=pidailey&view=api'})).navigations,['/?app=pidailey&view=api&_resume=1']);
for(const opts of [{status:401},{status:503},{timeout:true},{networkError:true}]){const f=await cookieResumeFixture(opts);assert.equal(f.requests.length,1);assert.equal(f.navigations.length,0);assert.equal(f.busy,false);}
for(const opts of [{online:false},{invite:'synthetic-invite'},{origin:'https://evil.test'}]){const f=await cookieResumeFixture(opts);assert.equal(f.requests.length,0);assert.equal(f.navigations.length,0);}
const guarded=await cookieResumeFixture({search:'?app=pidailey&view=api&_resume=1'});assert.equal(guarded.requests.length,0);assert.deepEqual(guarded.historyWrites,['/?app=pidailey&view=api']);
const lockSource=moduleLock;
for(const lockResult of ['success','error','offline']){
 const hooks={},elements=Object.fromEntries(['body','profiles','runSelect','lock-studio','lock-mobile'].map(id=>[id,{textContent:'',addEventListener(n,fn){hooks[id]=fn}}])),navigations=[];
 const ctx=vm.createContext({document:{getElementById:id=>elements[id]},location:{replace:x=>navigations.push(x)},studioLocked:false,accessMode:'owner',data:{private:true},clearPrivateDesk(){},fetch:async()=>{if(lockResult==='offline')throw TypeError('offline');return {ok:lockResult==='success'}}});
 vm.runInContext(lockSource,ctx);await hooks['lock-mobile']({preventDefault(){}});assert.equal(ctx.studioLocked,true);assert.equal(ctx.data,null);
 if(lockResult==='success')assert.deepEqual(navigations,['/']);else{assert.equal(navigations.length,0);assert(elements.body.textContent.includes('Lock not confirmed'))}
}
console.log('PASS: direct remembered cookie restore, whitelisted routes only, request timeout/failure/manual fallback, bounded retry marker, and failed explicit Lock cannot reload/reopen.');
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

assert(!app.includes('Login security notices'));

// A cached direct Worker link may still reach the old ?module route.
 // It is an explicit link-only landing page: no restoration, logout,
 // provider call or token change occurs until the user navigates normally.
function legacyModuleHarness(){
 const local=memory({[STORAGE]:token}),tabStorage=memory({[STORAGE]:'q'.repeat(43)}),requests=[],navigations=[],elements={},storageReads=[];let shown=false;
 for(const [name,store] of [['local',local],['session',tabStorage]]){const get=store.getItem;store.getItem=function(key){storageReads.push([name,key]);return get.call(this,key)}}
 const element=id=>elements[id]??=({hidden:false,required:false,value:'',disabled:false,textContent:'',events:{},setAttribute(){},addEventListener(n,fn){(this.events[n]??=[]).push(fn)},focus(){},remove(){},content:{cloneNode(){return {}}}});
 const window={localStorage:local,sessionStorage:tabStorage,addEventListener(){}};window.self=window;window.top=window;
 const ctx=vm.createContext({window,localStorage:local,sessionStorage:tabStorage,Headers,TextEncoder,URLSearchParams,Date,navigator:{onLine:true},setTimeout:()=>1,clearTimeout(){},document:{visibilityState:'visible',getElementById:element,addEventListener(){},createElement:()=>({}),head:{append(){}},body:{replaceChildren(){shown=true},append(){}}},location:{pathname:'/',search:'?module=gng-house',replace:url=>navigations.push(url)},fetch:async(url,options)=>{requests.push(url);throw Error('Unexpected bridge network')},console});
 vm.runInContext(keyCode,ctx);
 return {local,tabStorage,requests,navigations,element,storageReads,shown:()=>shown};
}
const legacyModule=legacyModuleHarness();await wait();assert.equal(legacyModule.requests.length,0);assert.equal(legacyModule.navigations.length,0);assert(!legacyModule.shown());assert.equal(legacyModule.storageReads.length,0);
assert.equal(legacyModule.local.getItem(STORAGE),token);assert.equal(legacyModule.tabStorage.getItem(STORAGE),'q'.repeat(43));assert.equal(legacyModule.element('restore-heading').textContent,'Open the gng house');assert.equal(legacyModule.element('legacy-gng-link').hidden,false);assert.equal(legacyModule.element('gate').hidden,true);assert.equal(legacyModule.element('restore-manual').hidden,true);
console.log('PASS: legacy public module route shows explicit direct link without restoring, revoking, or transferring Console authorization.');


// Actual emitted saved GET lifecycle: simulate a transport that ignores abort,
// then a response whose JSON body never settles. No real timers or network.
function deadlineClock(context){
 const timers=new Map();let next=0,scheduled=0;
 context.setTimeout=(fn,ms)=>{assert.equal(ms,15000);scheduled++;const id=++next;timers.set(id,fn);return id};
 context.clearTimeout=id=>timers.delete(id);
 return {fire(){assert.equal(timers.size,1);const [id,fn]=timers.entries().next().value;timers.delete(id);fn()},empty(){assert.equal(timers.size,0)},count:()=>scheduled};
}
{
 const clock=deadlineClock(ac),snapshot={account:'other-fixture',actorProfile:'other-fixture',access:'drive',role:'full',workspace:{runs:[]},events:[]};
 let count=0,signal,late;
 const reset=()=>{ac.data=snapshot;ac.accessMode='drive';ac.profile=snapshot.account;ac.studioLocked=false;ac.appOpen=true;ac.canPoll=()=>true;ac.tab='api';ac.loading=false;ac.consoleRouteEpoch++;els['#body'].innerHTML='private content'};
 const assertHidden=()=>{assert.equal(ac.data,null);assert.equal(ac.loading,false);assert.equal(els['#refresh'].disabled,false);assert(els['#body'].innerHTML.includes('Access check unavailable'));assert(!els['#body'].innerHTML.includes('private content'));assert.equal(ac.pollError,true);clock.empty()};
 reset();ac.window.studioFetch=(path,opts)=>{count++;assert(path.startsWith('/api/dashboard?'));signal=opts.signal;return new Promise(r=>late=r)};
 let pending=vm.runInContext('refresh()',ac);assert.equal(ac.loading,true);clock.fire();await pending;assert(signal.aborted);assertHidden();
 late({ok:true,json:async()=>snapshot});await new Promise(r=>setImmediate(r));assertHidden();assert.equal(count,1);
 reset();ac.window.studioFetch=async(path,opts)=>{count++;signal=opts.signal;return {ok:true,json:()=>new Promise(r=>late=r)}};
 pending=vm.runInContext('refresh()',ac);await new Promise(r=>setImmediate(r));clock.fire();await pending;assert(signal.aborted);assertHidden();late(snapshot);await new Promise(r=>setImmediate(r));assertHidden();assert.equal(count,2);
 ac.window.studioFetch=async()=>{count++;return {ok:true,json:async()=>snapshot}};await vm.runInContext('refresh()',ac);assert.equal(ac.data.role,'full');assert.equal(ac.loading,false);assert.equal(count,3);clock.empty();assert.equal(clock.count(),3);
}
{
 const c=statsContext,clock=deadlineClock(c),email='deadline-private@example.test';
 const snapshot={...billingFixture,composioAccountIdentities:[{id:'account-1',email}]};
 c.deadlineSnapshot=snapshot;c.accessMode='owner';c.data={role:'full',access:'owner'};c.tab='api';c.canPoll=()=>true;c.render=()=>{};c.toast=()=>{};
 vm.runInContext('infra=deadlineSnapshot;infraLoading=false;nativeLoading=false',c);
 let count=0,signal,late;c.window.studioFetch=(path,opts)=>{count++;assert.equal(path,'/api/cloudflare-stats');signal=opts.signal;return new Promise(r=>late=r)};
 let pending=vm.runInContext('refreshInfra(true)',c);assert.equal(vm.runInContext('infraLoading',c),true);clock.fire();await pending;assert(signal.aborted);assert.equal(vm.runInContext('infraLoading',c),false);assert(!JSON.stringify(vm.runInContext('infra',c)).includes(email));assert.match(vm.runInContext('infraError',c),/timed out/);clock.empty();
 late({ok:true,json:async()=>snapshot});await new Promise(r=>setImmediate(r));assert(!JSON.stringify(vm.runInContext('infra',c)).includes(email));assert.equal(count,1);
 c.window.studioFetch=async(path,opts)=>{count++;signal=opts.signal;return {ok:true,json:()=>new Promise(r=>late=r)}};
 pending=vm.runInContext('refreshInfra(true)',c);await new Promise(r=>setImmediate(r));clock.fire();await pending;assert(signal.aborted);assert.equal(vm.runInContext('infraLoading',c),false);late(snapshot);await new Promise(r=>setImmediate(r));assert(!JSON.stringify(vm.runInContext('infra',c)).includes(email));assert.equal(count,2);clock.empty();
 c.window.studioFetch=async(path,opts)=>{count++;assert.equal(path,'/api/native-sync');signal=opts.signal;return {ok:true,json:()=>new Promise(r=>late=r)}};
 pending=vm.runInContext('readNative(true)',c);await new Promise(r=>setImmediate(r));clock.fire();assert.equal(await pending,null);assert(signal.aborted);assert.equal(vm.runInContext('nativeLoading',c),false);late({sources:[{source:'late-fixture'}]});await new Promise(r=>setImmediate(r));assert(!JSON.stringify(vm.runInContext('nativeSources',c)).includes('late-fixture'));assert.equal(count,3);clock.empty();
 c.window.studioFetch=async(path)=>{count++;assert.equal(path,'/api/cloudflare-stats');return {ok:true,json:async()=>snapshot}};await vm.runInContext('refreshInfra(true)',c);assert.equal(vm.runInContext('infraLoading',c),false);assert(JSON.stringify(vm.runInContext('infra',c)).includes(email));assert.equal(count,4);clock.empty();assert.equal(clock.count(),4);
}
console.log('PASS: 15s saved GET deadline covers fetch/body, aborts stalled transport, hides Full dashboard, releases monitor loaders, ignores late responses and preserves explicit recovery; no retries.');
