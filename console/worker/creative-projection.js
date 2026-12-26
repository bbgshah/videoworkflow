// Only public, bounded renderer controls may cross into the shared run view.
// Any new input shape must be deliberately added here and in exact_snapshot.py.
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const own=(v,k)=>Object.hasOwn(v,k);
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
const range=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const fail=()=>{throw Error('Invalid creative run projection')};
const STYLE=/^style-[a-f0-9]{16}$/;
const MOTION=/^motion-[a-f0-9]{16}$/;
const COLOR=/^#[0-9A-F]{6}$/;
const modes=['default','saved','original','reference'];
const full=['mode','presets','captionPreset','palette','caption','beatSeconds','zoom','pan','transitions','composition'];
const transitionKeys=['cut','jump','flash','fade','dissolve','wipe','other'];
const compositionKeys=['luma','contrast','saturation','edgeDensity','edgeX','edgeY'];
const handoffOwners={Audience:['01','02'],Hook:['02'],Emotion:['02'],Voice:['03','07'],Look:['05'],Character:['06'],Environment:['06'],Promise:['10'],Decision:null,Gap:null};
const validID=(v,re)=>typeof v==='string'&&re.exec(v)?.[0]===v;
function projectCreative(v){
 if(!plain(v)||!modes.includes(v.mode))fail();
 if(v.mode==='reference'&&exact(v,['mode']))return {mode:'reference'};
 if(!exact(v,full)||!exact(v.presets,['style','motion'])||!validID(v.presets.style,STYLE)||!validID(v.presets.motion,MOTION)||!(v.captionPreset==='brand'||validID(v.captionPreset,STYLE)))fail();
 if(!Array.isArray(v.palette)||v.palette.length<2||v.palette.length>6||!v.palette.every(x=>validID(x,COLOR)))fail();
 if(v.caption!==null&&(!exact(v.caption,['baseline','letterHeight'])||!range(v.caption.baseline,0,1)||!range(v.caption.letterHeight,0,.11)))fail();
 if(v.captionPreset==='brand'&&v.caption!==null)fail();
 if(!range(v.beatSeconds,.001,7200)||!range(v.zoom,-.12,.12)||!Array.isArray(v.pan)||v.pan.length!==2||!v.pan.every(x=>range(x,-.07,.07)))fail();
 if(!plain(v.transitions)||!Object.entries(v.transitions).every(([k,n])=>transitionKeys.includes(k)&&Number.isSafeInteger(n)&&n>=1))fail();
 if(!plain(v.composition)||!(Object.keys(v.composition).length===0||exact(v.composition,compositionKeys)&&compositionKeys.every(k=>range(v.composition[k],0,1))))fail();
 return {mode:v.mode,presets:{style:v.presets.style,motion:v.presets.motion},captionPreset:v.captionPreset,palette:[...v.palette],caption:v.caption===null?null:{baseline:v.caption.baseline,letterHeight:v.caption.letterHeight},beatSeconds:v.beatSeconds,zoom:v.zoom,pan:[...v.pan],transitions:Object.fromEntries(transitionKeys.filter(k=>own(v.transitions,k)).map(k=>[k,v.transitions[k]])),composition:Object.fromEntries(compositionKeys.filter(k=>own(v.composition,k)).map(k=>[k,v.composition[k]]))};
}
function projectHandoff(value,step){
 if(!plain(value))fail();
 const out={};for(const [k,v] of Object.entries(value)){
  if(!own(handoffOwners,k)||!(handoffOwners[k]===null||handoffOwners[k].includes(step.slice(0,2)))||typeof v!=='string'||!v.trim()||[...v].length>150)fail();
 }
 for(const k of Object.keys(handoffOwners))if(own(value,k))out[k]=value[k];
 return out;
}
export function projectRunCreative(run){
 const has=own(run,'creative')&&run.creative!==undefined;
 const creative=has?projectCreative(run.creative):undefined;
 if(has&&(run.version!==4||!['short','video'].includes(run.format)))fail();
 if(has&&Object.keys(creative).length===1&&['done','skipped'].includes(run.steps?.['05-reference']?.state))fail();
 const out={...run};
 if(has)out.creative=creative;else delete out.creative;
 let steps=run.steps;
 if(plain(steps))for(const [id,step] of Object.entries(steps))if(plain(step)&&own(step,'creative')){
  if(!has)fail();
  if(steps===run.steps)steps={...steps};
  steps[id]={...step,creative:projectHandoff(step.creative,id)};
 }
 if(steps!==run.steps)out.steps=steps;
 return out;
}
