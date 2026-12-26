// Host-only, fail-closed frontend for the existing Console service.
const HOST='https://console.subhajits.pages.dev';
const GET=new Set(['/','/unlock','/stats','/key.js','/app.js','/icon.svg','/icon.png','/icon-512.png','/logo.png','/manifest.webmanifest','/sw.js','/auth/challenge','/api/dashboard','/api/push/config','/api/cloudflare-stats','/api/native-sync','/api/reliability','/api/reliability/checkpoint','/api/drive-key/rotations','/api/planner-drafts']);
const POST=new Set(['/auth/unlock','/auth/drive-challenge','/auth/drive-unlock','/auth/lock','/api/request','/api/push/subscribe','/api/push/test','/api/push/unsubscribe','/api/native-sync','/api/reliability/retry','/api/security/revoke','/api/security/rotate-owner','/api/drive-key/rotate','/api/planner-drafts']);
const blocked=(status=404)=>new Response('Console unavailable', {status,headers:{'cache-control':'no-store','content-type':'text/plain;charset=UTF-8','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
export default {async fetch(request, env){
 const u=new URL(request.url), method=request.method, origin=request.headers.get('origin');
 if(u.origin!==HOST) return blocked();
 if((origin&&origin!==HOST)||(method==='POST'&&origin!==HOST))return blocked(403);
 if(!(method==='GET'&&GET.has(u.pathname)||method==='POST'&&POST.has(u.pathname)))return blocked();
 if(!env.CONSOLE)return blocked(503);
 const h=new Headers(request.headers);
 for(const key of ['authorization','oai-authenticated-user-id','oai-sites-authorization','cf-access-jwt-assertion','x-forwarded-host','x-forwarded-proto'])h.delete(key);
 try{
  const upstream=await env.CONSOLE.fetch(new Request(request,{headers:h,redirect:'manual'}));
  const out=new Headers(upstream.headers);
  for(const name of ['access-control-allow-origin','access-control-allow-credentials','access-control-allow-methods','access-control-allow-headers'])out.delete(name);
  out.set('cache-control','private, no-store');out.set('referrer-policy','no-referrer');out.set('x-content-type-options','nosniff');
  out.set('x-robots-tag','noindex, nofollow');
  const cookies=typeof upstream.headers.getSetCookie==='function'?upstream.headers.getSetCookie():upstream.headers.getAll('Set-Cookie');
  out.delete('Set-Cookie');
  for(const cookie of cookies){
    if(!/^__Host-pidailey_(?:key|drive)=/.test(cookie)||!/(?:^|;\s*)Secure(?:;|$)/i.test(cookie)||!/(?:^|;\s*)HttpOnly(?:;|$)/i.test(cookie)||!/(?:^|;\s*)Path=\/(?:;|$)/i.test(cookie)||/(?:^|;\s*)Domain=/i.test(cookie))continue;
    out.append('Set-Cookie',cookie.replace(/SameSite=Strict/i,'SameSite=Lax'));
  }
  if(out.has('location')&&!out.get('location').startsWith('/'))return blocked(502);
  if(out.get('location')?.startsWith('//'))return blocked(502);
  return new Response(upstream.body,{status:upstream.status,statusText:upstream.statusText,headers:out});
 }catch{return blocked(503)}
}};
