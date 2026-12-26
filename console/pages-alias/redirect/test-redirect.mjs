import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync(new URL('./key.js',import.meta.url),'utf8');
const legacyKey='pidailey-pages-session-v1', sample='x'.repeat(43), other='y'.repeat(43);
async function run(url, localValue, sessionValue, options={}){
  const calls=[],navigations=[],removed=[],timers=[];
  const storage=(name,v)=>({getItem:k=>{assert.equal(k,legacyKey);return v},removeItem:k=>{removed.push([name,k]);assert.equal(k,legacyKey)}});
  const ctx={URL,location:{href:url,replace:x=>navigations.push(x)},window:{localStorage:storage('local',localValue),sessionStorage:storage('session',sessionValue)},fetch:(...args)=>{calls.push(args);return options.hang?new Promise(()=>{}):options.reject?Promise.reject(Error('offline')):Promise.resolve({ok:true})},setTimeout:(cb,n)=>{timers.push(n);return setTimeout(cb,options.hang?1:n)},clearTimeout};
  await vm.runInNewContext(code,ctx);
  return {calls,navigations,removed,timers};
}
let r=await run('https://bbgshah.github.io/?app=pidailey&view=cloudflare&token=SECRET#private',sample,sample);
assert.deepEqual(r.navigations,['https://console.subhajits.pages.dev/?app=pidailey&view=cloudflare']);
assert.equal(r.calls.length,1);assert.equal(r.calls[0][0],'https://pidailey-studio.subhajits.workers.dev/auth/lock');
assert.equal(r.calls[0][1].headers.Authorization,'Bearer '+sample);assert.equal(r.calls[0][1].credentials,'omit');assert.equal(r.calls[0][1].method,'POST');
assert.equal(r.removed.length,2);
r=await run('https://bbgshah.github.io/?module=gng-house&ref=SECRET',sample,other,{reject:true});
assert.deepEqual(r.navigations,['https://bbgshah.github.io/birthday/']);assert.equal(r.calls.length,2);
r=await run('https://bbgshah.github.io/?app=evil&next=https://evil.example#x','bad',null);
assert.deepEqual(r.navigations,['https://console.subhajits.pages.dev/']);assert.equal(r.calls.length,0);assert.equal(r.timers.length,0);
r=await run('https://bbgshah.github.io/?view=cloudflare',sample,null,{hang:true});
assert.deepEqual(r.navigations,['https://console.subhajits.pages.dev/?view=cloudflare']);assert.equal(r.timers[0],1200);
r=await run('https://example.org/',sample,other);assert.equal(r.calls.length,0);assert.equal(r.removed.length,0);assert.equal(r.navigations.length,0);
console.log('PASS fixed redirect, deep links, origin isolation, scoped legacy session retirement and bounded network failure');
