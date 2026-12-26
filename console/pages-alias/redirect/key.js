'use strict';
// Legacy GitHub entry only. Never carry old credentials, query values or
// fragments to the new origin. Remove only the old Console session slot.
(async()=>{
 const current=new URL(location.href), q=current.searchParams;
 const target=new URL(q.get('module')==='gng-house'
   ? 'https://bbgshah.github.io/birthday/' : 'https://console.subhajits.pages.dev/');
 if(target.hostname==='console.subhajits.pages.dev'){
   if(q.get('app')==='pidailey') target.searchParams.set('app','pidailey');
   if(q.get('view')==='cloudflare'||current.pathname==='/stats') target.searchParams.set('view','cloudflare');
 }
 const old=new Set(), key='pidailey-pages-session-v1';
 // This HTML must never be used as an authentication frontend on another host.
 if(current.origin!=='https://bbgshah.github.io')return;
 for(const name of ['localStorage','sessionStorage']){
   try{const s=window[name], v=s.getItem(key);
     if(typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v))old.add(v);
     s.removeItem(key);
   }catch{}
 }
 // Lock only the old browser's exact remembered bearer sessions, not any
 // new host cookie or all devices. A failed lock cannot prevent navigation.
 if(old.size){
   const requests=Array.from(old, token=>Promise.resolve().then(()=>fetch(
     'https://pidailey-studio.subhajits.workers.dev/auth/lock',
     {method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
      redirect:'error',keepalive:true,headers:{Authorization:'Bearer '+token}}
   )));
   let timer;
   try{await Promise.race([Promise.allSettled(requests),new Promise(resolve=>{timer=setTimeout(resolve,1200)})])}
   finally{clearTimeout(timer)}
 }
 location.replace(target.href);
})().catch(()=>{location.replace('https://console.subhajits.pages.dev/')});
