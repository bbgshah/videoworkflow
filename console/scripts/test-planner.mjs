import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {plannerDraftApi} from '../worker/planner-drafts.js';
const d=new DatabaseSync(':memory:');
d.exec("CREATE TABLE drive_profiles(id TEXT PRIMARY KEY,active INTEGER); INSERT INTO drive_profiles VALUES('googledrive_a',1),('googledrive_b',1),('googledrive_c',0)");
d.exec(readFileSync(new URL('../migrations/0009_planner_drafts.sql',import.meta.url),'utf8'));
const DB={prepare(sql){const p=d.prepare(sql);return {bind(...args){return {first:async()=>p.get(...args),run:async()=>({meta:p.run(...args)})}}}}};
const call=(method,body,profile)=>plannerDraftApi(new Request('https://test.invalid/api/planner-drafts'+(profile?'?profile='+profile:''),{method,headers:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),{DB},'/api/planner-drafts');
let r=await call('GET',undefined,'googledrive_a');assert.deepEqual(await r.json(),{profile:'googledrive_a',revision:0,drafts:null,updated:null});
const body={profile:'googledrive_a',expectedRevision:0,confirmed:true,drafts:{ideas:[{title:'original idea'}],blueprint:null}};
r=await call('POST',body);assert.equal(r.status,200);assert.equal((await r.json()).revision,1);
assert.equal((await call('GET',undefined,'googledrive_b')).status,200);assert.equal((await(await call('GET',undefined,'googledrive_b')).json()).drafts,null);
assert.equal((await call('POST',body)).status,409);
assert.equal((await call('POST',{...body,expectedRevision:1,confirmed:false})).status,400);
assert.equal((await call('POST',{...body,expectedRevision:1,drafts:{unknown:[]}})).status,400);
assert.equal((await call('POST',{...body,expectedRevision:1,drafts:{assets:[{source:'blob:temporary'}]}})).status,400);
assert.equal((await call('POST',{...body,expectedRevision:1,drafts:{ideas:[{title:'new idea'}]}})).status,200);
assert.equal((await call('GET',undefined,'googledrive_c')).status,409);
assert.equal((await call('GET',undefined,'workspace')).status,200);
const look={id:'one',family:'one',name:'private',archived:false,version:1,controls:{presets:{style:'style-1234567812345678',motion:'motion-1234567812345678'},captionPreset:'brand',palette:['#112233','#FFFFFF']}};
const versioned={...body,profile:'workspace',drafts:{library:{versions:[look],favorite:'one'},fields:{},reviewFields:{}}};
assert.equal((await call('POST',versioned)).status,200);
assert.equal((await call('POST',versioned)).status,409);
for(const [key,mutate] of [
 ['library extra',d=>d.library.source='https://example.test/'],
 ['version extra',d=>d.library.versions[0].media='https://example.test/video'],
 ['controls extra',d=>d.library.versions[0].controls.reference='https://example.test/'],
 ['preset extra',d=>d.library.versions[0].controls.presets.other='style-1234567812345678'],
 ['coerced preset',d=>d.library.versions[0].controls.presets.style=['style-1234567812345678']],
 ['coerced caption',d=>d.library.versions[0].controls.captionPreset=['brand']],
 ['missing family',d=>delete d.library.versions[0].family],
 ['missing favorite',d=>delete d.library.favorite],
 ['review field data',d=>d.reviewFields.extra='private local field']
]){const drafts=structuredClone(versioned.drafts);mutate(drafts);assert.equal((await call('POST',{...versioned,expectedRevision:1,drafts})).status,400,key);}
const unchangedLibrary=await(await call('GET',undefined,'workspace')).json();assert.equal(unchangedLibrary.revision,1);assert.deepEqual(unchangedLibrary.drafts,versioned.drafts);
look.archived=true;
assert.equal((await call('POST',{...versioned,expectedRevision:1})).status,400);
console.log('PASS: owner planner draft CAS, scope isolation, explicit consent, bounded inputs and stale write rejection.');
