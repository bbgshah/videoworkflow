import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker,{encryptPush,vapidAuthorization,sendWebPush,pushUrl,b64u,from64,publicVapid} from '../worker/studio.js';
// RFC 8291 Appendix A public interoperability test vector.
const ua="BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
const as="BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
const ap=from64(as),priv="yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
const keyPair={publicKey:await crypto.subtle.importKey("raw",ap,{name:"ECDH",namedCurve:"P-256"},true,[]),privateKey:await crypto.subtle.importKey("jwk",{kty:"EC",crv:"P-256",x:b64u(ap.slice(1,33)),y:b64u(ap.slice(33)),d:priv},{name:"ECDH",namedCurve:"P-256"},false,["deriveBits"])};
const salt=from64("DGv6ra1nlYgDCS1FRnbzlw"),payload=from64("V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24");
const encrypted=await encryptPush(ua,"BTBZMqHH6r4Tts7J_aSIgg",payload,{salt,keyPair});
assert.equal(encrypted.length,86+payload.length+17);
assert.equal(b64u(encrypted.slice(86)),"8pfeW0KbunFT06SuDKoJH9Ql87S1QUrdirN6GcG7sFz1y1sqLgVi1VhjVkHsUoEsbI_0LpXMuGvnzQ");
assert.equal(b64u(encrypted.slice(0,86)),"DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8");
const vapid=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]),jwk=await crypto.subtle.exportKey("jwk",vapid.privateKey),endpoint="https://web.push.apple.com/test-subscription-not-real";
const authorization=await vapidAuthorization(jwk,endpoint),token=authorization.match(/t=([^,]+)/)[1],spl=token.split('.');
assert.equal(JSON.parse(new TextDecoder().decode(from64(spl[1]))).aud,"https://web.push.apple.com");
assert.equal(await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},vapid.publicKey,from64(spl[2]),new TextEncoder().encode(spl.slice(0,2).join('.'))),true);
assert(authorization.includes(publicVapid(jwk)));
for(const u of ["http://web.push.apple.com/x","https://web.push.apple.com.attacker.test/x","https://127.0.0.1/secret","https://web.push.apple.com:12345/test"])assert.throws(()=>pushUrl(u));
const sub={endpoint,p256dh:ua,auth:"BTBZMqHH6r4Tts7J_aSIgg"};
let seen;const mock=async(url,opts)=>{seen={url,opts};return new Response(null,{status:201})};
const res=await sendWebPush(jwk,sub,{title:"Test",body:"Test notification",tag:"test"},mock);assert.equal(res.ok,true);assert.equal(seen.url,endpoint);assert.equal(seen.opts.headers["Content-Encoding"],"aes128gcm");assert.equal(seen.opts.redirect,"error");
// Local D1 stand-in tests auth, subscribe/disable, no push without consent, queue dedupe, and real encryption with mocked transport.
const raw=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../migrations/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
const DB={prepare(sql){const prep=raw.prepare(sql);const bind=(...a)=>({first:async()=>prep.get(...a),all:async()=>({results:prep.all(...a)}),run:async()=>({meta:prep.run(...a)})});return{bind,...bind()}},batch:async items=>{raw.exec('BEGIN');try{for(const i of items)await i.run();raw.exec('COMMIT')}catch(e){raw.exec('ROLLBACK');throw e}}};
const base="https://pidailey-studio.test",env={DB,VAPID_PRIVATE_JWK:JSON.stringify(jwk),VAPID_SUBJECT:base};
const call=async(path,method="GET",body,actor="owner",origin=base)=>worker.fetch(new Request(base+path,{method,headers:{...(actor?{"oai-authenticated-user-id":actor}:{}),...(method==="POST"?{origin}:{} )},body:body===undefined?undefined:JSON.stringify(body)}),env);
assert.equal((await call("/api/push/config","GET",undefined,null)).status,401);
assert.equal((await(await call("/api/push/config")).json()).publicKey,publicVapid(jwk));
assert.equal((await call("/api/push/subscribe","POST",{endpoint:"https://evil.test/",keys:{p256dh:ua,auth:sub.auth}})).status,400);
assert.equal((await call("/api/push/subscribe","POST",{endpoint,keys:{p256dh:ua,auth:sub.auth}},"owner","https://attacker.test")).status,403);
const run=rev=>({run:"test",topic:"test",format:"short",revision:rev,steps:{"01-research":{state:rev>1?"done":"pending"},"02-hooks":{state:"pending"}},approvals:{}});
let first=await(await call("/api/sync","POST",{runs:[run(1)]},null)).json();assert.equal(first.push.subscribed,0);
assert.equal((await call("/api/push/subscribe","POST",{endpoint,keys:{p256dh:ua,auth:sub.auth}})).status,200);
assert.equal(raw.prepare("SELECT COUNT(*) n FROM push_subscriptions").get().n,1);
let sent=0;const prev=globalThis.fetch;globalThis.fetch=async(url,opts)=>{sent++;return mock(url,opts)};
try{
 let second=await(await call("/api/sync","POST",{runs:[run(2)]},null)).json();assert.equal(second.push.accepted,1);assert.equal(sent,1);assert.equal(second.push.acceptedEvents.length,1);
 let repeat=await(await call("/api/sync","POST",{runs:[run(2)]},null)).json();assert.equal(repeat.push.accepted,0);assert.equal(sent,1);
 assert.equal((await call("/api/push/test","POST",{endpoint},"other")).status,409);
 assert.equal((await call("/api/push/test","POST",{endpoint})).status,200);assert.equal(sent,2);
 assert.equal((await call("/api/push/test","POST",{endpoint})).status,429);
 assert.equal((await call("/api/push/unsubscribe","POST",{endpoint})).status,200);
 assert.equal(raw.prepare("SELECT COUNT(*) n FROM push_subscriptions").get().n,0);
}finally{globalThis.fetch=prev}
const sw=await(await call("/sw.js")).text();new Function(sw);assert(sw.includes("showNotification"));
console.log("PASS: RFC 8291 exact encryption vector, ES256 VAPID signature, endpoint safety, consent/isolation, one background push per handoff, retry dedupe, test rate limit and unsubscribe.");
