import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from './index.js';

// The two shortcuts remain self-contained single-file deployment artifacts,
// but must retain exactly the same redirect and privacy policy.
const resource = readFileSync(new URL('../resource/index.js', import.meta.url), 'utf8');
assert.equal(readFileSync(new URL('./index.js', import.meta.url), 'utf8'),
  resource.replace('https://resource.pidailey.workers.dev', 'https://api.pidailey.workers.dev')
    .replace('view=cloudflare#', 'view=api#').replace('Resource Monitor unavailable', 'API Monitor unavailable'));

const host = 'https://api.pidailey.workers.dev';
const target = 'https://console.pidailey.workers.dev/?app=pidailey&view=api#';
const bindings = new Proxy({}, {get(){throw Error('No binding permitted')}});
const original = globalThis.fetch;
globalThis.fetch = () => {throw Error('No upstream fetch permitted')};
async function request(url, method, expected) {
  const response = await worker.fetch(new Request(url, {method, headers:{
    authorization:'Bearer synthetic',cookie:'test=synthetic',referer:'https://source.example/?private=1'
  }}), bindings);
  assert.equal(response.status, expected, method+' '+url);
  assert.equal(response.headers.get('location'), expected===302?target:null);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(response.headers.get('allow'), expected===405?'GET, HEAD':null);
  if (expected===302 || method==='HEAD') assert.equal(await response.text(), '');
}
try {
  for (const path of ['/', '/index.html','/?app=evil&view=secret&token=PRIVATE&next=https://evil.example#PRIVATE','/index.html?q=PRIVATE#PRIVATE']) {
    for (const method of ['GET','HEAD']) await request(host+path,method,302);
  }
  for (const url of [
    'https://12345678-api.pidailey.workers.dev/', 'https://api.subhajits.workers.dev/',
    'https://resource.pidailey.workers.dev/', 'https://pidailey.pages.dev/', 'https://console.pidailey.workers.dev/',
    'https://api.pidailey.pages.dev/', 'https://api.pidailey.workers.dev.evil.example/',
    'http://api.pidailey.workers.dev/', 'https://api.pidailey.workers.dev:444/'
  ]) for (const method of ['GET','HEAD']) await request(url,method,404);
  for (const path of ['/api','/api/dashboard','/api/cloudflare-stats','/auth/challenge','/auth/unlock','/index.js','/key.js','/stats','/index.html/','/%69ndex.html','/%2F']) {
    for (const method of ['GET','HEAD','POST']) await request(host+path,method,404);
  }
  for (const method of ['POST','PUT','PATCH','DELETE','OPTIONS']) {
    for (const path of ['/','/index.html']) await request(host+path,method,405);
  }
  assert.ok(target.endsWith('#')); // RFC 9110: explicit empty fragment, NOT omitted.
  assert.deepEqual([...new URL(target).searchParams], [['app','pidailey'],['view','api']]);
  console.log('PASS API Monitor: exact resource policy parity, redirect-only host/path/method isolation, empty fragment, no referrer or upstream');
} finally {globalThis.fetch = original}
