// Only authenticated server-known sessions may be recorded. The owner UI sees
// random display aliases; never raw tokens, token-derived hashes, IP, full UA,
// precise coordinates, or any client-provided geolocation/fingerprinting.
const SEEN_INTERVAL=300, MAX_MEMO=512, MAX_ROWS=200;
const memo=new Map();
const epoch=()=>Math.floor(Date.now()/1000);
const validId=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
const label=v=>typeof v==='string'&&v.trim().length<=80&&!/[\p{Cc}\p{Cf}<>]/u.test(v)?v.trim()||null:null;
const DRIVE_ACTIVE="JOIN drive_access_keys k ON k.profile=s.profile AND k.email=s.email AND k.created=s.key_created JOIN drive_profiles p ON p.id=s.profile AND p.active=1 AND lower(p.email)=s.email";
export function sessionClient(req){
 const ua=(req.headers.get('user-agent')||'').slice(0,512);
 let browser=null,os=null,device=null;
 if(/EdgA?\/|EdgiOS\//i.test(ua))browser='Edge';
 else if(/OPR\/|Opera|OPT\//i.test(ua))browser='Opera';
 else if(/SamsungBrowser\//i.test(ua))browser='Samsung Internet';
 else if(/Firefox\/|FxiOS\//i.test(ua))browser='Firefox';
 else if(/Chrome\/|CriOS\//i.test(ua))browser='Chrome';
 else if(/Safari\//i.test(ua)&&/Version\//i.test(ua))browser='Safari';
 else if(/\b(?:ChatGPT|OpenAI)\//i.test(ua))browser='App browser';
 if(/iPad/i.test(ua)){os='iPadOS';device='Tablet';}
 else if(/iPhone|iPod/i.test(ua)){os='iOS';device='Phone';}
 else if(/Android/i.test(ua)){os='Android';device=/Mobile/i.test(ua)?'Phone':'Tablet';}
 else if(/CrOS/i.test(ua)){os='ChromeOS';device='Computer';}
 else if(/Windows NT/i.test(ua)){os='Windows';device='Computer';}
 else if(/Macintosh|Mac OS X/i.test(ua)){os='macOS';device='Computer';}
 else if(/Linux/i.test(ua)){os='Linux';device=/Mobile/i.test(ua)?'Phone':'Computer';}
 // Only the edge runtime's approximate metadata, not spoofable HTTP headers.
 const cf=req.cf||{},country=typeof cf.country==='string'&&/^[A-Z]{2}$/.test(cf.country)&&cf.country!=='XX'?cf.country:null;
 return {browser,os,device,city:label(cf.city),region:label(cf.region),country};
}
function remember(k,t){memo.delete(k);memo.set(k,t);while(memo.size>MAX_MEMO)memo.delete(memo.keys().next().value);}
export async function recordSessionInfo(db,req,scope,id,{login=false,now=epoch()}={}){
 if(!validId(id)||!['owner','drive'].includes(scope)||!Number.isSafeInteger(now))return false;
 const key=scope+':'+id;
 // This is merely a bounded write throttle, never an authorization cache.
 // Every caller MUST independently validate the session before invoking it.
 if(!login&&memo.has(key)&&now>=memo.get(key)&&now-memo.get(key)<SEEN_INTERVAL)return true;
 const c=sessionClient(req),owner=scope==='owner',fk=owner?'owner_id':'drive_id';
 const active=owner?'owner_sessions s':`drive_access_sessions s ${DRIVE_ACTIVE}`;
 const sql=`INSERT INTO session_info(display_id,${fk},login_at,first_seen,last_seen,browser,os,device,city,region,country)
 SELECT ?,s.id,?,?,?,?,?,?,?,?,? FROM ${active} WHERE s.id=? AND s.expires>?
 ON CONFLICT(${fk}) DO UPDATE SET last_seen=excluded.last_seen,
 browser=COALESCE(excluded.browser,session_info.browser),os=COALESCE(excluded.os,session_info.os),device=COALESCE(excluded.device,session_info.device),
 city=excluded.city,region=excluded.region,country=excluded.country
 WHERE excluded.last_seen>=session_info.last_seen+?`;
 await db.prepare(sql).bind(crypto.randomUUID(),login?now:null,now,now,c.browser,c.os,c.device,c.city,c.region,c.country,id,now,SEEN_INTERVAL).run();
 remember(key,now);return true;
}
export async function pruneSessionInfo(db,now=epoch()){
 if(!Number.isSafeInteger(now))return;
 // Cascades remove revoked/logged-out sessions immediately. This periodic
 // sweep also removes expired rows even if an expired session has not yet
 // been cleaned from its auth table, and stale Drive registrations.
 await db.prepare(`DELETE FROM session_info WHERE (owner_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM owner_sessions s WHERE s.id=session_info.owner_id AND s.expires>?)) OR (drive_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM drive_access_sessions s ${DRIVE_ACTIVE} WHERE s.id=session_info.drive_id AND s.expires>?))`).bind(now,now).run();
}
export async function listSessionInfo(db,actor,now=epoch()){
 if(!actor||!['owner','drive'].includes(actor.scope)||!validId(actor.id)||!Number.isSafeInteger(now))return null;
 const owner=actor.scope==='owner',bounds=[new Date(now*1000-70*60000).toISOString(),new Date(now*1000+5000).toISOString()];
 const guard=owner?'SELECT 1 FROM owner_sessions WHERE id=? AND expires>?':`SELECT 1 FROM drive_access_sessions s ${DRIVE_ACTIVE} JOIN monitor_permissions m ON m.profile=s.profile AND m.email=s.email AND m.mode IN ('full','read_only') JOIN workspace w ON w.id='drive_roster' AND julianday(w.updated) BETWEEN julianday(?) AND julianday(?) WHERE s.id=? AND s.expires>? AND (SELECT COUNT(*) FROM drive_profiles q WHERE q.active=1 AND lower(q.email)=s.email)=1`;
 // Read only currently valid sessions. SQL technical role guard remains in this
 // statement as well as at the canonical route, preventing a stale caller
 // from obtaining the inventory between auth and query.
 const sql=`WITH authorized AS (${guard}), active AS (
 SELECT 'owner' scope,NULL profile,s.id internal_id,s.expires,i.display_id,i.login_at,i.first_seen,i.last_seen,i.browser,i.os,i.device,i.city,i.region,i.country FROM owner_sessions s LEFT JOIN session_info i ON i.owner_id=s.id WHERE s.expires>?
 UNION ALL SELECT 'drive',s.profile,s.id,s.expires,i.display_id,i.login_at,i.first_seen,i.last_seen,i.browser,i.os,i.device,i.city,i.region,i.country FROM drive_access_sessions s ${DRIVE_ACTIVE} LEFT JOIN session_info i ON i.drive_id=s.id WHERE s.expires>?
 ) SELECT scope,profile,expires,display_id,login_at,first_seen,last_seen,browser,os,device,city,region,country,scope=? AND internal_id=? current,COUNT(*) OVER() total FROM active WHERE EXISTS(SELECT 1 FROM authorized) ORDER BY last_seen DESC,expires DESC,scope,profile,display_id LIMIT ?`;
 const rows=(await db.prepare(sql).bind(...(owner?[]:bounds),actor.id,now,now,now,actor.scope,actor.id,MAX_ROWS).all()).results||[];
 if(!rows.length)return null; // an authorized actor has at least this session
 const sessions=rows.map(r=>({scope:r.scope,profile:r.profile,id:r.display_id,loginAt:r.login_at,firstSeen:r.first_seen,lastSeen:r.last_seen,expires:r.expires,current:Boolean(r.current),browser:r.browser,os:r.os,device:r.device,location:r.city||r.region||r.country?{city:r.city,region:r.region,country:r.country,approximate:true}:null}));
 return {sessions,total:Number(rows[0].total),limit:MAX_ROWS,observedAt:now};
}
