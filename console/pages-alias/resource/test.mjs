import assert from 'node:assert/strict';
import worker from './index.js';

const host = 'https://resource.pidailey.workers.dev';
const target = 'https://console.pidailey.workers.dev/?app=pidailey&view=cloudflare#';
const get = (path, options = {}) => worker.fetch(new Request(host + path, options));
const noBindings = new Proxy({}, { get() { throw Error('Unexpected binding access'); } });
const originalFetch = globalThis.fetch;
globalThis.fetch = () => { throw Error('No upstream request permitted'); };
function checkHeaders(response) {
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
}
try {
  for (const method of ['GET', 'HEAD']) {
    for (const path of ['/', '/index.html', '/?app=evil&view=private&token=SECRET&next=https://evil.example#FRAGMENT', '/index.html?private=VALUE#source-secret']) {
      const response = await worker.fetch(new Request(host + path, {
        method,
        headers: {authorization:'Bearer synthetic',cookie:'private=synthetic',referer:'https://other.example/?secret=1'}
      }), noBindings);
      assert.equal(response.status, 302);
      assert.equal(response.headers.get('location'), target);
      assert.deepEqual([...new URL(response.headers.get('location')).searchParams], [['app','pidailey'],['view','cloudflare']]);
      assert.ok(response.headers.get('location').endsWith('#')); // expressly empty, NOT omitted
      assert.equal(new URL(response.headers.get('location')).hash, '');
      assert.equal(await response.text(), '');
      checkHeaders(response);
    }
  }
  for (const url of [
    'https://abcdef12-resource.pidailey.workers.dev/', 'https://pidailey.pages.dev/', 'https://console.pidailey.workers.dev/',
    'https://other.pidailey.workers.dev/', 'http://resource.pidailey.workers.dev/',
    'https://resource.pidailey.workers.dev.evil.example/', 'https://resource.pidailey.workers.dev:444/',
    'https://resource.subhajits.workers.dev/', 'https://resource.pidailey.pages.dev/'
  ]) {
    const response = await worker.fetch(new Request(url), noBindings);
    assert.equal(response.status, 404, url);
    assert.equal(response.headers.get('location'), null);
    checkHeaders(response);
  }
  for (const path of ['/api/dashboard','/auth/unlock','/auth/challenge','/stats','/_worker.js','/index.js','/key.js','/test.mjs','/index.html/','/index.htm','/manifest.webmanifest','/sw.js','/%69ndex.html','/%2F']) {
    for (const method of ['GET','HEAD','POST']) {
      const response = await get(path, {method});
      assert.equal(response.status, 404, method + ' ' + path);
      assert.equal(response.headers.get('location'), null);
      if (method === 'HEAD') assert.equal(await response.text(), '');
      checkHeaders(response);
    }
  }
  for (const method of ['POST','PUT','PATCH','DELETE','OPTIONS']) {
    for (const path of ['/', '/index.html']) {
      const response = await get(path, {method});
      assert.equal(response.status, 405);
      assert.equal(response.headers.get('allow'), 'GET, HEAD');
      assert.equal(response.headers.get('location'), null);
      checkHeaders(response);
    }
  }
  console.log('PASS resource Worker: fixed empty-fragment redirect, no referrer, host/path/method isolation and no upstream/bindings');
} finally {
  globalThis.fetch = originalFetch;
}
