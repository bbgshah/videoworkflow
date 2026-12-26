'use strict';
// Legacy GitHub entry only. Never carry old credentials, query values or
// fragments to the new origin. Remove only the old Console session slot.
(async()=>{
 const current=new URL(location.href), q=current.searchParams;
 const target=new URL(q.get('module')==='gng-house'
   ? 'https://pidailey.github.io/birthday/' : 'https://console.pidailey.workers.dev/');
 if(target.hostname==='console.pidailey.workers.dev'){
   const app=q.getAll('app'),view=q.getAll('view');
   if(app.length===1&&app[0]==='pidailey') target.searchParams.set('app','pidailey');
   if(current.pathname==='/stats'||(view.length===1&&view[0]==='cloudflare')) target.searchParams.set('view','cloudflare');
   else if(view.length===1&&view[0]==='api') target.searchParams.set('view','api');
 }
 const old=new Set(), key='pidailey-pages-session-v1';
 // This HTML must never be used as an authentication frontend on another host.
 if(current.origin!=='https://pidailey.github.io')return;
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
     'https://console.pidailey.workers.dev/auth/lock',
     {method:'POST',mode:'cors',credentials:'omit',cache:'no-store',
      redirect:'error',keepalive:true,headers:{Authorization:'Bearer '+token}}
   )));
   let timer;
   try{await Promise.race([Promise.allSettled(requests),new Promise(resolve=>{timer=setTimeout(resolve,1200)})])}
   finally{clearTimeout(timer)}
 }
 location.replace(target.href);
})().catch(()=>{location.replace('https://console.pidailey.workers.dev/')});
