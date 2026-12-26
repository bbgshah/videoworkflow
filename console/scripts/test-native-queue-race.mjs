import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {queueNative} from '../worker/native-sync.js';
import {driveRosterBounds} from '../worker/monitor.js';

const temp=mkdtempSync(join(tmpdir(),'native-queue-race-')),file=join(temp,'fixture.db');
const raw=new DatabaseSync(file),other=new DatabaseSync(file);
const now=()=>new Date().toISOString();
raw.exec(`CREATE TABLE sync_inbox(id TEXT PRIMARY KEY,payload TEXT,status TEXT,created TEXT,updated TEXT,next_attempt TEXT,failure_kind TEXT);
CREATE TABLE owner_sessions(id TEXT PRIMARY KEY,expires INTEGER);
CREATE TABLE drive_access_sessions(id TEXT PRIMARY KEY,profile TEXT,email TEXT,key_created TEXT,expires INTEGER);
CREATE TABLE drive_access_keys(profile TEXT PRIMARY KEY,email TEXT,created TEXT);
CREATE TABLE drive_profiles(id TEXT PRIMARY KEY,email TEXT,active INTEGER);
CREATE TABLE monitor_permissions(profile TEXT PRIMARY KEY,email TEXT,mode TEXT,updated TEXT);
CREATE TABLE workspace(id TEXT PRIMARY KEY,updated TEXT);`);
const insert=(id,status,next=null,kind=null)=>raw.prepare('INSERT INTO sync_inbox VALUES(?,?,?,?,?,?,?)').run(id,'{}',status,now(),now(),next,kind);
const reset=()=>raw.exec('DELETE FROM sync_inbox');
const count=()=>raw.prepare('SELECT count(*) n FROM sync_inbox').get().n;
const prefix='SELECT id,status FROM sync_inbox WHERE id LIKE ? AND status IN';
function d1(connection,{afterExisting}={}){
 let seen=false;
 return {prepare(sql){const make=(args=[])=>({
  bind(...v){return make(v)},
  async first(){const row=connection.prepare(sql).get(...args)||null;if(!seen&&sql.startsWith(prefix)){seen=true;await afterExisting?.(row)}return row},
  async all(){return {results:connection.prepare(sql).all(...args)}},
  async run(){return {meta:connection.prepare(sql).run(...args)}}
 });return make()}};
}
const env=(DB)=>({DB,CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_READ_TOKEN:'synthetic-test-not-a-real-secret'});
let arrived=0,release;const barrier=new Promise(r=>{release=r});
const afterExisting=async row=>{assert.equal(row,null);if(++arrived===2)release();await barrier};
try{
 const [a,b]=await Promise.all([queueNative(env(d1(raw,{afterExisting})),['github'],'cron-1'),queueNative(env(d1(other,{afterExisting})),['github'],'manual-1')]);
 assert.equal(arrived,2);assert.equal(count(),1);
 assert.deepEqual([a[0].status,b[0].status].sort(),['pending','queued']);
 // An exact terminal slot ID is a duplicate, never a newly accepted job.
 raw.exec("UPDATE sync_inbox SET status='done'");
 const old=raw.prepare('SELECT id FROM sync_inbox').get().id.split(':').slice(2).join(':');
 assert.equal((await queueNative(env(d1(raw)),['github'],old))[0].status,'already_requested');
 reset();
 // A signed webhook discovers backoff after the optimistic lookups.
 const future=new Date(Date.now()+600000).toISOString();
 const late=await queueNative(env(d1(raw,{afterExisting:()=>insert('github:delivery','failed',future,'transient')})),['github'],'late-webhook');
 assert.equal(late[0].status,'deferred_backoff');assert.equal(late[0].nextAttempt,future);assert.equal(count(),1);
 reset();
 // A terminal transient with no timestamp retains the legacy half-hour rule.
 const legacy=await queueNative(env(d1(raw,{afterExisting:()=>insert('native:github:legacy','failed',null,'transient')})),['github'],'legacy-window');
 assert.equal(legacy[0].status,'deferred_backoff');assert.equal(count(),1);
 reset();
 // Separate sources are not conflated; expired cooldown cannot block a new job.
 insert('native:github:expired','failed',new Date(Date.now()-60000).toISOString(),'transient');
 assert.equal((await queueNative(env(d1(raw)),['github'],'fresh'))[0].status,'queued');
 assert.equal((await queueNative(env(d1(raw)),['cloudflare'],'fresh'))[0].status,'queued');
 assert.equal(count(),3);
 reset();
 // Full Drive grant revoked after optimistic lookups: actual INSERT rejects,
 // not a fictitious already_requested success, and no row is produced.
 const t=now(),id='profile-fixture',email='fixture@example.test',session='session-fixture';
 raw.prepare('INSERT INTO drive_profiles VALUES(?,?,1)').run(id,email);
 raw.prepare('INSERT INTO drive_access_keys VALUES(?,?,?)').run(id,email,t);
 raw.prepare('INSERT INTO drive_access_sessions VALUES(?,?,?,?,?)').run(session,id,email,t,Math.floor(Date.now()/1000)+600);
 raw.prepare('INSERT INTO monitor_permissions VALUES(?,?,?,?)').run(id,email,'full',t);
 raw.prepare("INSERT INTO workspace VALUES('drive_roster',?)").run(t);
 const grant={id:session,actor:{scope:'drive',id:session,roleUpdated:t},bounds:driveRosterBounds};
 const denied=await queueNative(env(d1(raw,{afterExisting:()=>raw.prepare("UPDATE monitor_permissions SET mode='read_only' WHERE profile=?").run(id)})),['github'],'revoked',grant);
 assert.equal(denied[0].status,'not_queued');assert.equal(count(),0);
 raw.prepare("UPDATE monitor_permissions SET mode='full' WHERE profile=?").run(id);
 assert.equal((await queueNative(env(d1(raw)),['github'],'allowed',grant))[0].status,'queued');
 assert.equal(count(),1);
 console.log('PASS: concurrent native enqueue, atomic late backoff, terminal idempotency, source isolation, delegated role revocation.');
}finally{other.close();raw.close();rmSync(temp,{recursive:true,force:true})}
