import {WorkerEntrypoint} from 'cloudflare:workers';
import {acceptSignedSetup} from './discord-notifications.js';
// Re-export this named service class from Console index only after the
// reviewed integration. Public Console fetch remains unchanged.
export class DiscordSetup extends WorkerEntrypoint {
 async accept(...args){
  if(args.length!==3||!(args[0] instanceof Uint8Array)||typeof args[1]!=='string'||typeof args[2]!=='string')return 'denied';
  try{return await acceptSignedSetup(this.env.DB,this.env,...args)}catch{return 'unavailable'}
 }
}
