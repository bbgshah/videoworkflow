import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {driveRosterBounds} from '../worker/monitor.js';
import {recordSessionInfo,listSessionInfo,pruneSessionInfo,sessionClient} from '../worker/session-info.js';
const raw=new DatabaseSync(':memory:');raw.exec('PRAGMA foreign_keys=ON');
const migrations=new URL('../migrations/',import.meta.url);
const base=process.env.SESSION_TEST_BASE?new URL(process.env.SESSION_TEST_BASE):migrations;
for(const url of base.href===migrations.href?[base]:[base,migrations])for(const f of readdirSync(url).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL(f,url),'utf8'));
const DB={prepare(sql){const p=raw.prepare(sql);return {bind(...a){return {first:async()=>p.get(...a),all:async()=>({results:p.all(...a)}),run:async()=>({meta:p.run(...a)})}}}}};
const at=1700000000,owner='1'.repeat(64),legacy='2'.repeat(64),drive='3'.repeat(64),expired='4'.repeat(64),missing='5'.repeat(64),profile='fixture-drive';
raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(owner,at+9000);raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(legacy,at+9000);raw.prepare('INSERT INTO owner_sessions(id,expires) VALUES(?,?)').run(expired,at+90);
const schema=raw.prepare('PRAGMA table_info(drive_profiles)').all();
const columns=schema.map(r=>r.name);const fixture={id:profile,label:'Fixture',email:'fixture@example.test',active:1,created:'2024-01-01T00:00:00Z',updated:'2024-01-01T00:00:00Z',connected:1,payload:'{}'};
const vals=columns.map(c=>fixture[c]??null);raw.prepare('INSERT INTO drive_profiles('+columns.join(',')+') VALUES('+columns.map(()=>'?').join(',')+')').run(...vals);
raw.prepare('INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(?,?,?,?,?,?)').run(profile,fixture.email,'fixture-verifier','fixture-folder','fixture-file','generation');raw.prepare('INSERT INTO drive_access_sessions(id,profile,email,key_created,expires) VALUES(?,?,?,?,?)').run(drive,profile,fixture.email,'generation',at+9000);
const request=(ua,cf={})=>Object.assign(new Request('https://console.example.test/',{headers:{'user-agent':ua,'cf-ipcity':'Header spoof','cf-connecting-ip':'192.0.2.1'}}),{cf});
const phone=request('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',{city:'Example City',region:'Example Region',country:'IN',latitude:'1.222',longitude:'2.333'});
assert.deepEqual(sessionClient(phone),{browser:'Safari',os:'iOS',device:'Phone',city:'Example City',region:'Example Region',country:'IN'});
assert.equal(sessionClient(request('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Edg/131.0')).browser,'Edge');
assert.equal(sessionClient(request('Mozilla/5.0 Android 14 Mobile Firefox/131.0')).device,'Phone');assert.equal(sessionClient(request('secret full agent')).city,null);
assert.equal(sessionClient(request('secret',{city:'<script>',country:'XXX'})).city,null);
await recordSessionInfo(DB,phone,'owner',owner,{login:true,now:at});await recordSessionInfo(DB,phone,'drive',drive,{login:true,now:at});await recordSessionInfo(DB,phone,'owner',expired,{login:false,now:at});
await recordSessionInfo(DB,phone,'owner',missing,{login:true,now:at});assert.equal(raw.prepare('SELECT COUNT(*) n FROM session_info').get().n,3);
let view=await listSessionInfo(DB,{scope:"owner",id:owner},at);assert.equal(view.total,4);const current=view.sessions.find(x=>x.current),unobserved=view.sessions.find(x=>!x.id);assert(current&&unobserved);assert.equal(unobserved.loginAt,null);assert.equal(unobserved.location,null);assert.equal(current.loginAt,at);assert.equal(current.id.length,36);assert.equal(view.sessions.find(x=>x.scope==='drive').profile,profile);
for(const secret of [owner,legacy,drive,expired,missing,fixture.email,'192.0.2.1','1.222','2.333','Mozilla','fixture-verifier','Header spoof'])assert(!JSON.stringify(view).includes(secret),'response leaked '+secret);
assert.equal(await listSessionInfo(DB,{scope:"drive",id:drive},at),null);
raw.prepare("INSERT INTO workspace(id,payload,updated) VALUES('drive_roster','{}',?)").run(new Date(at*1000).toISOString());
for(const role of ['full','read_only','none']){raw.prepare("INSERT INTO monitor_permissions(profile,email,mode,updated) VALUES(?,?,?,?) ON CONFLICT(profile) DO UPDATE SET mode=excluded.mode").run(profile,fixture.email,role,new Date(at*1000).toISOString());const v=await listSessionInfo(DB,{scope:'drive',id:drive},at);if(role==='none')assert.equal(v,null);else{assert.equal(v.total,4);assert.equal(v.sessions.find(x=>x.current).scope,'drive');assert(!JSON.stringify(v).includes(owner));}}
// The session inventory must use exactly the same inclusive roster bounds
// as the independent technical authorization checks, including future skew.
const [lower,upper]=driveRosterBounds(at*1000);
assert.equal(lower,new Date((at-4200)*1000).toISOString());
assert.equal(upper,new Date((at+5)*1000).toISOString());
const setRoster=raw.prepare("UPDATE workspace SET updated=? WHERE id='drive_roster'");
const before=new Date(Date.parse(lower)-1000).toISOString(),after=new Date(Date.parse(upper)+1000).toISOString();
for(const role of ['full','read_only']){
 raw.prepare("UPDATE monitor_permissions SET mode=? WHERE profile=?").run(role,profile);
 for(const [stamp,allowed] of [[before,false],[lower,true],[upper,true],[after,false]]){
  setRoster.run(stamp);
  const v=await listSessionInfo(DB,{scope:'drive',id:drive},at);
  assert.equal(!!v,allowed,role+' '+stamp);
  if(v)assert.equal(v.sessions.find(x=>x.current).scope,'drive');
  assert(await listSessionInfo(DB,{scope:'owner',id:owner},at),'Owner inventory remains independent of Drive roster freshness');
 }
}
setRoster.run(new Date(at*1000).toISOString());
raw.prepare("UPDATE monitor_permissions SET mode='full' WHERE profile=?").run(profile);assert.equal(await listSessionInfo(DB,{scope:'drive',id:drive},at+4201),null);assert.equal(await listSessionInfo(DB,{scope:"owner",id:missing},at),null);
await recordSessionInfo(DB,request('Mozilla/5.0 Windows NT 10.0 Chrome/131.0'), 'owner',owner,{now:at+10});assert.equal((await listSessionInfo(DB,{scope:"owner",id:owner},at+10)).sessions.find(x=>x.current).lastSeen,at);
await recordSessionInfo(DB,request('Mozilla/5.0 Windows NT 10.0 Chrome/131.0'), 'owner',owner,{now:at+301});view=await listSessionInfo(DB,{scope:"owner",id:owner},at+301);assert.equal(view.sessions.find(x=>x.current).lastSeen,at+301);assert.equal(view.sessions.find(x=>x.current).loginAt,at);assert.equal(view.sessions.find(x=>x.current).id,current.id);assert.equal(view.sessions.find(x=>x.current).location,null);
await pruneSessionInfo(DB,at+301);assert.equal(raw.prepare('SELECT COUNT(*) n FROM session_info').get().n,2);
raw.prepare('DELETE FROM drive_access_sessions WHERE id=?').run(drive);assert.equal(raw.prepare('SELECT COUNT(*) n FROM session_info').get().n,1);assert.equal((await listSessionInfo(DB,{scope:"owner",id:owner},at+301)).sessions.some(x=>x.scope==='drive'),false);
raw.prepare('DELETE FROM owner_sessions WHERE id=?').run(owner);assert.equal(raw.prepare('SELECT COUNT(*) n FROM session_info').get().n,0);assert.equal(await listSessionInfo(DB,{scope:"owner",id:owner},at+301),null);
console.log('Session info: authenticated-only, coarse fields, throttle, unknown history, no credential leak, expiration and deletion passed');
