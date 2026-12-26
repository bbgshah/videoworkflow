import {registerHooks} from 'node:module';
// Test-only simulation of the named Cloudflare RPC base; never imported by Worker code.
registerHooks({resolve(specifier,context,next){
 if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export class WorkerEntrypoint%7Bconstructor(ctx,env)%7Bthis.env=env%7D%7D',shortCircuit:true};
 return next(specifier,context)
}});
