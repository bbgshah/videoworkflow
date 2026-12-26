import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {discordPrivacy} from '../worker/discord-privacy.js';
const url='https://console.pidailey.workers.dev/discord-privacy.html';
const get=discordPrivacy(new Request(url));
assert.equal(get.status,200);
assert.equal(get.headers.get('content-type'),'text/html; charset=utf-8');
assert.equal(get.headers.get('cache-control'),'no-store');
assert.equal(get.headers.get('referrer-policy'),'no-referrer');
assert.equal(get.headers.get('x-content-type-options'),'nosniff');
assert.equal(get.headers.get('x-frame-options'),'DENY');
assert.equal(get.headers.get('content-security-policy'),"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
assert.equal(get.headers.get('set-cookie'),null);
const bytes=Buffer.from(await get.arrayBuffer());
assert.equal(bytes.length,7262);
assert.equal(createHash('sha256').update(bytes).digest('hex'),'46bf3fdc9a67a7d3485744fcfaef825bb030aa7f3c7f6c6ca1d583118884666f');
const html=bytes.toString('utf8');
assert.match(html,/mailto:youtube.pidailey@gmail.com/);
assert.doesNotMatch(html,/<script\b|<form\b|<iframe\b|https?:\/\//i);
const head=discordPrivacy(new Request(url,{method:'HEAD'}));
assert.equal(head.status,200);assert.equal(await head.text(),'');
assert.equal(head.headers.get('content-security-policy'),get.headers.get('content-security-policy'));
for(const method of ['POST','PUT','DELETE','OPTIONS','PATCH']){
 const r=discordPrivacy(new Request(url,{method}));assert.equal(r.status,405);
 assert.equal(r.headers.get('allow'),'GET, HEAD');assert.equal(await r.text(),'');
}
for(const wrong of ['https://console.pidailey.workers.dev/','https://console.pidailey.workers.dev/discord-privacy.html/','https://preview.console.pidailey.workers.dev/discord-privacy.html','https://elsewhere.example/discord-privacy.html','http://console.pidailey.workers.dev/discord-privacy.html']){
 const r=discordPrivacy(new Request(wrong));assert.equal(r.status,404);assert.equal(await r.text(),'');
}
// Input parameters and credentials never affect the fixed data or response headers.
const probe=discordPrivacy(new Request(url+'?probe=do-not-reflect',{headers:{cookie:'synthetic=do-not-reflect',authorization:'Bearer synthetic-do-not-reflect'}}));
assert.deepEqual(Buffer.from(await probe.arrayBuffer()),bytes);
assert.equal(probe.headers.get('set-cookie'),null);
assert(![...probe.headers].flat().join(' ').includes('do-not-reflect'));
console.log('PASS exact static Discord privacy notice, no live provider calls.');
