// Pure signed-interaction verification. The raw interaction token, member
// object and setup code must never be logged or stored. Only minimal claims
// leave the parser. Both public ingress and trusted Console recheck signature.
import {snowflake} from './discord-protocol.js';
export const MAX_INTERACTION_BYTES=16384;
const stampRe=/^[0-9]{10}$/;
const hex=(value,bytes)=>typeof value==='string'&&value.length===bytes*2&&/^[a-fA-F0-9]+$/.test(value)?Uint8Array.from(value.match(/../g),s=>parseInt(s,16)):null;
const encode=new TextEncoder();
const readPerm=v=>typeof v==='string'&&/^(?:0|[1-9][0-9]{0,19})$/.test(v)&&BigInt(v)<=18446744073709551615n?BigInt(v):null;
const ADMIN=8n,MANAGE_GUILD=32n,VIEW_CHANNEL=1024n,SEND_MESSAGES=2048n;
const codeFormat=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{22}$/.test(v);
export function validSetupCode(v){return codeFormat(v)}
export async function verifyInteraction(raw,signature,timestamp,config,now=Date.now()){
 const pub=hex(config?.publicKey,32),sig=hex(signature,64);
 if(!pub||!sig||!snowflake(config?.applicationId)||!stampRe.test(timestamp||'')||Math.abs(now-Number(timestamp)*1000)>300000||
   !(raw instanceof Uint8Array)||raw.byteLength<1||raw.byteLength>MAX_INTERACTION_BYTES)return null;
 try{
  const stamp=encode.encode(timestamp),payload=new Uint8Array(stamp.byteLength+raw.byteLength);
  payload.set(stamp);payload.set(raw,stamp.byteLength);
  const key=await crypto.subtle.importKey('raw',pub,{name:'Ed25519'},false,['verify']);
  if(!await crypto.subtle.verify('Ed25519',key,sig,payload))return null;
  const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
  if(!x||x.application_id!==config.applicationId||x.version!==1)return null;
  if(x.type===1)return {type:'ping'};
  if(x.type!==2||x.data?.name!=='setup'||x.data?.type!==1)return {type:'unsupported'};
  const opts=x.data.options,member=readPerm(x.member?.permissions),bot=readPerm(x.app_permissions);
  // Exact guild installation + ordinary server text channel only. Never
  // trust a user-entered target or infer an ID from name/display text.
  if(x.context!==undefined&&x.context!==0||!snowflake(x.id)||!snowflake(x.guild_id)||x.channel?.type!==0||
     !snowflake(x.channel?.id)||(x.channel_id!==undefined&&x.channel_id!==x.channel.id)||
     (x.channel.guild_id!==undefined&&x.channel.guild_id!==x.guild_id)||
     x.authorizing_integration_owners?.['0']!==x.guild_id||
     member===null||(member&(ADMIN|MANAGE_GUILD))===0n||
     bot===null||(bot&ADMIN)===0n&&(bot&(VIEW_CHANNEL|SEND_MESSAGES))!==(VIEW_CHANNEL|SEND_MESSAGES)||
     !Array.isArray(opts)||opts.length!==1||opts[0]?.name!=='code'||opts[0]?.type!==3||!codeFormat(opts[0]?.value))return {type:'denied'};
  return {type:'setup',interactionId:x.id,guildId:x.guild_id,channelId:x.channel.id,code:opts[0].value};
 }catch{return null}
}
export async function readBoundedInteraction(request){
 const declared=request.headers.get('content-length');
 if(declared!==null&&(!/^[0-9]+$/.test(declared)||Number(declared)>MAX_INTERACTION_BYTES))return null;
 if(!request.body)return null;
 const reader=request.body.getReader(),chunks=[];let size=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;if((size+=value.byteLength)>MAX_INTERACTION_BYTES)return null;chunks.push(value)}
  const out=new Uint8Array(size);let off=0;for(const c of chunks){out.set(c,off);off+=c.byteLength}return out
 }catch{return null}finally{try{await reader.cancel()}catch{}}
}
export function interactionResponse(type){
 const text={bound:'Notification channel linked. Open your private Console to review and enable categories.',denied:'Setup was not accepted. Use a fresh owner-generated setup code in an authorized server text channel.',unsupported:'This command is not supported.',unavailable:'Setup is temporarily unavailable. Check your private Console before trying again.'};
 return type==='ping'?{type:1}:{type:4,data:{content:text[type]||text.unavailable,flags:64,allowed_mentions:{parse:[]}}};
}
