import { createCanvas, loadImage } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const SKILL=new URL('../../',import.meta.url).pathname.replace(/\/$/,''); // skill root
const kit=await import(SKILL+'/scripts/b-code-motion-kit.mjs');
kit.registerBundledFonts(SKILL);
const W=1080,H=1920,FPS=30,DUR=45.0,VOFF=0.25; // voice offset
const clamp=kit.clamp,lerp=kit.lerp;
const eO=x=>1-Math.pow(1-clamp(x),3), eIO=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
const seg=(t,a,b)=>eIO((t-a)/(b-a));
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const rr=(a,b)=>a+rnd()*(b-a);
const [two,ladder,village,logo]=await Promise.all([
 loadImage(new URL('assets/plate-two.webp',import.meta.url).pathname),loadImage(new URL('assets/plate-ladder.webp',import.meta.url).pathname),
 loadImage(new URL('assets/plate-village.webp',import.meta.url).pathname),
 loadImage(SKILL+'/assets/Pidailey-logo.png')]);
const gold=[],pale=[];
for(let i=0;i<12;i++)gold.push(await loadImage(new URL(`assets/sprites/gold-${i}.png`,import.meta.url).pathname));
for(let i=12;i<20;i++)pale.push(await loadImage(new URL(`assets/sprites/pale-${i}.png`,import.meta.url).pathname));
const pick=a=>a[Math.floor(rnd()*a.length)];

function chunk(ctx,img,x,y,w,rot,alpha=1){
 if(alpha<=0.01||w<=2)return;
 const h=w*img.height/img.width;
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.globalAlpha=clamp(alpha);
 ctx.shadowColor='rgba(30,20,8,0.35)';ctx.shadowBlur=8;ctx.shadowOffsetY=3;
 ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
}
// stars twinkle + fireflies (continuous life)
seed=31; const stars=Array.from({length:130},()=>({x:rnd()*W,y:rnd()*1150,r:rr(1,2.6),ph:rnd()*6.28,sp:rr(1.2,3)}));
seed=47; const flies=Array.from({length:26},()=>({x:rnd()*W,y:rr(1050,1750),ph:rnd()*6.28,sp:rr(.25,.6),r:rr(2,4)}));
function atmosphere(ctx,t,A){
 ctx.save();
 for(const s of stars){ctx.globalAlpha=A*(.25+.55*Math.abs(Math.sin(t*s.sp+s.ph)));
  ctx.fillStyle='#FFF6D8';ctx.beginPath();ctx.arc(s.x+Math.sin(t*.05+s.ph)*6,s.y,s.r,0,6.29);ctx.fill();}
 for(const f of flies){const x=f.x+Math.sin(t*f.sp+f.ph)*46,y=f.y+Math.cos(t*f.sp*.8+f.ph)*30;
  ctx.globalAlpha=A*.5*(.4+.6*Math.abs(Math.sin(t*1.4+f.ph)));ctx.fillStyle='#FFD97A';
  ctx.shadowColor='#FFD97A';ctx.shadowBlur=10;
  ctx.beginPath();ctx.arc(x,y,f.r,0,6.29);ctx.fill();}
 ctx.restore();
}
// plate-two has a ~20px cream paper border baked in: crop it out at source.
// Cover-fit zoom guarantees full-bleed 1080x1920 (no side bars) at any pan.
function plateCrop(img){return img===two?26:0;}
function plateGeom(img,zoom,panX,panY){
 const z=Math.max(zoom,1+2*Math.abs(panX)/W,1+2*Math.abs(panY)/H)*1.004;
 const dw=W*z,dh=H*z,c=plateCrop(img);
 return {dw,dh,dx:(W-dw)/2+panX,dy:(H-dh)/2+panY,c,cw:img.width-2*c,ch:img.height-2*c};
}
function drawPlate(ctx,img,zoom,panX,panY){
 const g=plateGeom(img,zoom,panX,panY);
 ctx.drawImage(img,g.c,g.c,g.cw,g.ch,g.dx,g.dy,g.dw,g.dh);
}
// map a point in plate image coordinates to screen under the same camera
function platePoint(img,t,t0,t1,zoom0,zoom1,panX,panY,px,py){
 const p=clamp((t-t0)/(t1-t0)),z=lerp(zoom0,zoom1,eIO(p));
 const g=plateGeom(img,z,panX*eIO(p),panY*eIO(p));
 return {x:g.dx+(px-g.c)/g.cw*g.dw,y:g.dy+(py-g.c)/g.ch*g.dh,r:g.dw/g.cw};
}
function plate(ctx,img,t,t0,t1,A,zoom0=1.03,zoom1=1.1,panX=0,panY=0){
 const p=clamp((t-t0)/(t1-t0)),z=lerp(zoom0,zoom1,eIO(p));
 ctx.save();ctx.globalAlpha=A;
 drawPlate(ctx,img,z,panX*eIO(p),panY*eIO(p));ctx.restore();
}
// Moon discs measured in plate-two image coordinates (1088x1920)
const AMBER_P={x:792.5,y:431.5,r:144.5},PALE_P={x:303,y:428,r:147};
function moonScreen(t,t0,t1,z0,z1,panX,panY,M){
 const c=platePoint(two,t,t0,t1,z0,z1,panX,panY,M.x,M.y);
 return {x:c.x,y:c.y,r:M.r*c.r};
}
// soft glow clipped exactly inside a Moon disc (never leaves its dimensions)
function moonGlow(ctx,m,color,alpha){
 if(alpha<=0.003)return;
 ctx.save();ctx.beginPath();ctx.arc(m.x,m.y,m.r,0,6.29);ctx.clip();
 const g=ctx.createRadialGradient(m.x,m.y,m.r*.25,m.x,m.y,m.r);
 g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
 ctx.globalAlpha=alpha;ctx.fillStyle=g;
 ctx.fillRect(m.x-m.r,m.y-m.r,m.r*2,m.r*2);ctx.restore();
}
// ---- character: pose keyframe interpolation ----
const POSES={
 idle:{le:[-34,-104],lh:[-46,-70],re:[34,-104],rh:[46,-70],tilt:0,gaze:0},
 point:{le:[-34,-96],lh:[-52,-58],re:[44,-168],rh:[76,-232],tilt:-.13,gaze:1},
 shock:{le:[-52,-150],lh:[-86,-196],re:[52,-150],rh:[86,-196],tilt:-.06,gaze:1},
 climbA:{le:[-26,-168],lh:[-34,-224],re:[30,-140],rh:[44,-182],tilt:-.16,gaze:1},
 climbB:{le:[-30,-138],lh:[-42,-178],re:[26,-170],rh:[36,-226],tilt:-.16,gaze:1},
 pull:{le:[-40,-150],lh:[-58,-206],re:[36,-162],rh:[66,-216],tilt:-.2,gaze:1},
 shrug:{le:[-50,-138],lh:[-82,-176],re:[50,-138],rh:[82,-176],tilt:.09,gaze:0},
 hold:{le:[-38,-128],lh:[-16,-104],re:[38,-128],rh:[16,-104],tilt:.05,gaze:0},
};
function poseAt(keys,t){ // keys [[time,'name'],...]
 let a=keys[0],b=keys[keys.length-1];
 for(let i=0;i<keys.length-1;i++)if(t>=keys[i][0]&&t<=keys[i+1][0]){a=keys[i];b=keys[i+1];break;}
 if(t<keys[0][0]){a=b=keys[0];} if(t>keys[keys.length-1][0]){a=b=keys[keys.length-1];}
 const p=a===b?0:eIO((t-a[0])/Math.max(.001,b[0]-a[0]));
 const A=POSES[a[1]],B=POSES[b[1]],L=(u,v)=>lerp(u,v,p);
 return {leftElbow:[L(A.le[0],B.le[0]),L(A.le[1],B.le[1])],leftHand:[L(A.lh[0],B.lh[0]),L(A.lh[1],B.lh[1])],
  rightElbow:[L(A.re[0],B.re[0]),L(A.re[1],B.re[1])],rightHand:[L(A.rh[0],B.rh[0]),L(A.rh[1],B.rh[1])],
  tiltHead:L(A.tilt,B.tilt),gaze:L(A.gaze,B.gaze)};
}
function man(ctx,t,A,{x,footY,scale=1.6,keys,walkAmp=0,walkPhase=0,frown=false,smile=false}){
 const bob=Math.sin(t*2.1)*3.2*(1-walkAmp)+Math.abs(Math.sin(walkPhase))*7*walkAmp;
 const blink=(t%3.7)>3.55;
 ctx.save();ctx.globalAlpha=A;
 kit.drawB2Stickman(ctx,{x,footY:footY-bob,scale,walkAmp,walkPhase,frown,smile,blink,...poseAt(keys,t)});
 ctx.restore();
}
function heading(ctx,txt,x,y,size,color,alpha){kit.drawB2Heading(ctx,txt,x,y,{size,color,alpha,align:'center'});}

// captions single, no background, lower
const CUES=[[0,'Two moons hang over the hill tonight,'],[3.1,'but one of them is fake.'],[5.84,'Which one?'],
[7.16,'Take a single stone from the real Moon'],[9.8,'and slide a perfect copy into its place.'],
[12.56,'Still the Moon?'],[13.7,'Take another. And another.'],
[16.28,'Soon rivers of golden rock are flowing out,'],[19.02,'while pale copies quietly flow in.'],
[21.94,'Ninety percent original.'],[23.28,'Fifty.'],[24.34,'Ten.'],[25.56,'Zero.'],
[26.76,'Nothing ancient is left up there.'],[28.6,'Now gather every stolen stone,'],
[30.66,'and rebuild them into a second Moon.'],[33.4,'So which one is real?'],
[35.02,'The Moon that never left the sky,'],[36.9,'or the Moon made from the original?'],
[38.76,'Most of your own cells are replaced'],[40.22,'across your life, too.'],
[41.46,'So tell me...'],[42.56,'are you still you?']];
function caption(ctx,t){
 let cur=null,start=0;
 for(const [s,txt] of CUES)if(t>=s+VOFF){cur=txt;start=s+VOFF;}
 if(!cur||t>44.6)return;
 const p=clamp((t-start)/0.16);
 ctx.save();ctx.font='700 56px "Chalk","ComicNeueBold",sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.globalAlpha=p;
 const y=1762+(1-p)*16;
 ctx.shadowColor='rgba(15,12,8,0.6)';ctx.shadowBlur=10;ctx.shadowOffsetY=3;
 ctx.lineWidth=9;ctx.lineJoin='round';ctx.strokeStyle='#2B2622';
 ctx.strokeText(cur,W/2,y);ctx.fillStyle='#FFF8E7';ctx.fillText(cur,W/2,y);
 ctx.restore();
}
// chunk entities (painted sprites)
seed=101;
const AMBER={x:782,y:330,r:138},PALE={x:302,y:302,r:150};
function burstSet(cx,cy,r,n,t0,t1){
 const arr=[];
 for(let i=0;i<n;i++){const a=rnd()*6.28,d=r*Math.sqrt(rnd())*.9;
  arr.push({ox:cx+Math.cos(a)*d,oy:cy+Math.sin(a)*d,a,delay:rr(t0,t1),dist:rr(180,520),
   w:rr(46,104),img:pick(gold),rot:rnd()*6.28,spin:rr(-2.4,2.4),grav:rr(40,120),z:rr(.6,1.25)});}
 return arr;
}
const s1Chunks=burstSet(AMBER.x,AMBER.y,AMBER.r,40,4.55,6.4);
seed=202;
const BIG={x:582,y:382,r:415};
const rim=a=>[BIG.x+Math.cos(a)*BIG.r*.96,BIG.y+Math.sin(a)*BIG.r*.96];
const steal={ox:rim(.78)[0],oy:rim(.78)[1],img:pick(gold)};
const s2Chunks=[];
for(let i=0;i<30;i++){const a=rr(.3,1.3),[ox,oy]=rim(a);
 s2Chunks.push({ox,oy,a,delay:i<12?rr(13.75,14.1):rr(14.9,15.9),dist:rr(240,560),w:rr(40,88),
  img:pick(gold),rot:rnd()*6.28,spin:rr(-2.4,2.4),grav:rr(50,130),z:rr(.6,1.2)});}
function drawBurst(ctx,c,t,A){
 const dt=t-c.delay;
 if(dt<-0.45)return;
 if(dt<0){const p=1+dt/0.45; // crack-in-place: shake + grow
  chunk(ctx,c.img,c.ox+Math.sin(t*66+c.rot*8)*3*(1-p),c.oy+Math.cos(t*59+c.rot*6)*3*(1-p),
   c.w*c.z*(.5+.5*p),c.rot,A*(.3+.7*p));return;}
 const burst=eO(dt/1.5)*c.dist,drift=Math.min(dt,2.4);
 const x=c.ox+Math.cos(c.a)*burst-Math.sin(c.a)*drift*22;
 const y=c.oy+Math.sin(c.a)*burst+Math.cos(c.a)*drift*10+c.grav*Math.min(dt*dt,3)*.5;
 const fade=dt>2.6?clamp(1-(dt-2.6)/1.1):1;
 chunk(ctx,c.img,x,y,c.w*c.z,c.rot+c.spin*eO(dt/1.8)*1.6,A*fade);
}
seed=303;
const sGold=Array.from({length:70},(_,i)=>({off:i/58,img:pick(gold),w:rr(44,96),spin:rr(-2.6,2.6),wob:rr(0,6.28),lane:rr(-80,80)}));
const sPale=Array.from({length:50},(_,i)=>({off:i/42,img:pick(pale),w:rr(42,88),spin:rr(-2.6,2.6),wob:rr(0,6.28),lane:rr(-70,70)}));
seed=404;
const rebuild=[];
for(let i=0;i<56;i++){const a=rnd()*6.28,d=AMBER.r*Math.sqrt(rnd())*.92;
 rebuild.push({ox:Math.cos(a)*d,oy:Math.sin(a)*d,
  sx:540+Math.cos(a+rr(-.7,.7))*rr(460,700),sy:980+Math.sin(a)*rr(360,560),
  img:pick(gold),w:rr(38,82),rot:rnd()*6.28,spin:rr(-2.2,2.2),delay:rr(0,.7)});}
seed=505;
const atoms=Array.from({length:90},()=>({a:rnd()*6.28,d:rr(50,330),sp:rr(.22,.7),r:rr(3,9),ph:rnd()*6.28,gold:rnd()>.4}));

const canvas=createCanvas(W,H),ctx=canvas.getContext('2d');
const outDir=new URL('./out',import.meta.url).pathname;
fs.mkdirSync(outDir,{recursive:true});
const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',W+'x'+H,'-framerate','30','-i','-',
 '-i',new URL('voice-fixed.wav',import.meta.url).pathname,
 '-i',SKILL+'/assets/audio/music/bgm-classic-horror-1.mp3',
 '-filter_complex',`[2:a]atrim=0:${DUR},volume=0.07,afade=t=in:d=1.2,afade=t=out:st=${DUR-2.2}:d=2.2[bg];[1:a]adelay=${VOFF*1000}|${VOFF*1000},apad=whole_dur=${DUR},afade=t=out:st=43.45:d=0.25[v];[v][bg]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`,
 '-map','0:v','-map','[a]','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','160k','-t',String(DUR),'-movflags','+faststart',
 outDir+'/two-moons-b2-short-30s.mp4'],{stdio:['pipe','inherit','inherit']});

// scene windows with 0.9s crossfade-zoom transitions
const WIN={s1:[0,7.6],s2:[6.7,16.9],s3:[16.0,29.2],s4:[28.3,39.3],s5:[38.4,45.01]};
const alphaIn=(t,[a,b])=>seg(t,a,a+0.9)*(1-seg(t,b-0.9,b));

function scene1(ctx,t,A){
 plate(ctx,two,t,0,7.6,A,1.02,1.09,-14,6);
 atmosphere(ctx,t,A);
 // gentle warm pulse inside the amber Moon on "fake" 4.48 (smooth, no blink)
 if(t>4.35&&t<5.75){const env=Math.sin(clamp((t-4.35)/1.4)*Math.PI);
  moonGlow(ctx,moonScreen(t,0,7.6,1.02,1.09,-14,6,AMBER_P),'rgba(255,176,64,0.85)',A*.20*env*env);}
 // chunk splitting removed from opening scene per user: Moons stay whole
 if(t>5.84)heading(ctx,'?',542,318,150,'#B4552D',A*seg(t,5.9,6.2)*(.78+.22*Math.sin(t*8)));
 // walk in from left, stop, point, shock at fake, shrug at which one
 const wx=lerp(120,430,eIO(clamp(t/2.6)));
 man(ctx,t,A,{x:wx,footY:1585,scale:2.15,walkAmp:t<2.6?1:0,walkPhase:t*7.2,
  keys:[[0,'idle'],[2.4,'idle'],[3.1,'point'],[4.48,'shock'],[5.84,'shrug'],[7.6,'shrug']],
  frown:t>4.48});
}
function scene2(ctx,t,A){
 plate(ctx,ladder,t,6.7,16.9,A,1.1,1.03,10,-8); // pull back
 atmosphere(ctx,t,A);
 // steal stone: cracks at Take(7.16), tears out on stone(7.68), flies to stickman hand then away
 const st=t-7.16;
 if(st>-0.1&&st<2.6){
   const p=eO(clamp((t-7.68)/1.1));
   const x=lerp(steal.ox,760,p)+Math.sin(p*Math.PI)*60;
   const y=lerp(steal.oy,1010,p*p);
   const shake=st<0.52?Math.sin(t*70)*4:0;
   chunk(ctx,steal.img,x+shake,y,118,0.6+p*2.4,A*(st<0.1?clamp(st*5+0.5):1)*(p>0.92?1-(p-0.92)*8:1));
 }
 // pale copy slides in on slide(9.8), slots at place(11.34)
 if(t>9.55&&t<12.6){
   const p=eIO(clamp((t-9.8)/1.54));
   const x=lerp(1230,steal.ox,p),y=lerp(640,steal.oy,p)-Math.sin(p*Math.PI)*110;
   chunk(ctx,pale[2],x,y,112*(1-p*.12),1.1-p*1.8,A);
   if(p>0.94&&t<12.6){ctx.save();ctx.globalAlpha=A*.55*clamp(1-(t-11.4)/1.1);
    ctx.strokeStyle='#EAF2FA';ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(steal.ox,steal.oy,36+(t-11.34)*110,0,6.29);ctx.stroke();ctx.restore();}
 }
 for(const c of s2Chunks)drawBurst(ctx,c,t,A);
 // climb ladder during take, pull, descend, shrug still moon, point another
 const climb=seg(t,6.9,7.9),down=seg(t,11.6,12.6);
 const cx=lerp(lerp(700,612,climb),640,down),cy=lerp(lerp(1500,1085,climb),1400,down);
 const climbing=(t>6.9&&t<7.9)||(t>11.6&&t<12.6);
 man(ctx,t,A,{x:cx,footY:cy,scale:1.85,walkAmp:climbing?0.85:0,walkPhase:t*8.4,
  keys:[[6.7,'climbA'],[7.3,'climbB'],[7.68,'pull'],[8.9,'pull'],[9.8,'climbA'],[11.34,'idle'],
        [12.56,'shrug'],[13.7,'point'],[14.86,'shock'],[16.9,'point']],
  frown:t>12.56&&t<13.7});
}
function scene3(ctx,t,A){
 plate(ctx,ladder,t,16.0,29.2,A,1.0,1.12,-18,10); // slow push in
 atmosphere(ctx,t,A);
 const src={x:760,y:660};
 if(t>16.28)for(const c of sGold){
   const q=((t-16.28)*0.13+c.off)%1;
   const x=lerp(src.x,-160,eO(q))+c.lane*Math.sin(q*5+c.wob);
   const y=lerp(src.y,1330,q*q)+Math.sin(q*9+c.wob)*36;
   chunk(ctx,c.img,x,y,c.w*(0.65+q*0.75),c.wob+t*c.spin,A*Math.sin(clamp(q)*Math.PI)*.97);
 }
 const inA=seg(t,19.02,19.8);
 if(inA>0)for(const c of sPale){
   const q=((t-19.02)*0.125+c.off)%1;
   const x=lerp(1240,800,eIO(q))+c.lane*Math.sin(q*4+c.wob);
   const y=lerp(1160,700,q)+Math.sin(q*8+c.wob)*30-Math.sin(q*Math.PI)*80;
   chunk(ctx,c.img,x,y,c.w*(1.15-q*0.4),c.wob-t*c.spin,A*inA*Math.sin(clamp(q)*Math.PI)*.95);
 }
 // counter on spoken numbers 21.94/23.28/24.34/25.56
 const keys=[[16.28,100],[21.5,100],[21.94,90],[22.9,90],[23.28,50],[24.0,50],[24.34,10],[25.2,10],[25.56,0],[29.2,0]];
 let pct=100;
 for(let i=0;i<keys.length-1;i++){const [a,v0]=keys[i],[b,v1]=keys[i+1];
  if(t>=a&&t<=b)pct=lerp(v0,v1,eIO((t-a)/(b-a)));}
 const pulse=1+.14*Math.max(0,1-Math.abs(t-21.94)*2.6)+.14*Math.max(0,1-Math.abs(t-23.28)*2.6)
  +.14*Math.max(0,1-Math.abs(t-24.34)*2.6)+.22*Math.max(0,1-Math.abs(t-25.56)*2);
 if(t>20.6){heading(ctx,'ORIGINAL',540,930,54,'#FFF8E7',A*.95*seg(t,20.6,21.2));
  heading(ctx,Math.round(pct)+'%',540,1048,124*pulse,pct<=0.5?'#B4552D':'#F2C230',A*seg(t,20.6,21.2));}
 ctx.save();ctx.globalAlpha=A*(1-pct/100)*0.20;ctx.fillStyle='#7E97AC';
 ctx.beginPath();ctx.arc(BIG.x,BIG.y,BIG.r,0,6.29);ctx.fill();ctx.restore();
 const wx=lerp(250,330,eIO(clamp((t-16)/3)));
 man(ctx,t,A,{x:wx,footY:1590,scale:2.05,walkAmp:t<19?0.7:0,walkPhase:t*7,
  keys:[[16,'point'],[21.94,'shock'],[25.56,'shrug'],[26.76,'idle'],[29.2,'idle']],
  frown:t>23.28});
}
function scene4(ctx,t,A){
 plate(ctx,two,t,28.3,39.3,A,1.1,1.03,12,-6);
 atmosphere(ctx,t,A);
 // rebuild converge on gather(28.6)..second moon(32.34)
 for(const c of rebuild){
   const p=eIO(clamp((t-28.6-c.delay)/3.1));
   if(p<=0)continue;
   const ang=(1-p)*1.2,dx=c.sx-540,dy=c.sy-760;
   const rx=540+dx*Math.cos(ang)-dy*Math.sin(ang),ry=760+dx*Math.sin(ang)+dy*Math.cos(ang);
   const tp=platePoint(two,t,28.3,39.3,1.1,1.03,12,-6,AMBER_P.x+c.ox,AMBER_P.y+c.oy);
   const x=lerp(rx,tp.x,p),y=lerp(ry,tp.y,p);
   const a=p>0.92?clamp(1-(p-0.92)*9):1;
   chunk(ctx,c.img,x,y,c.w*(1-p*.3),c.rot+t*c.spin*(1-p),A*a);
 }
 if(t>32.2&&t<33.6){const env=Math.sin(clamp((t-32.2)/1.4)*Math.PI);
  moonGlow(ctx,moonScreen(t,28.3,39.3,1.1,1.03,12,-6,AMBER_P),'rgba(255,196,64,0.9)',A*.26*env*env);}
 if(t>33.4&&t<35.0)heading(ctx,'?',542,318,146,'#B4552D',A*seg(t,33.45,33.75)*(.78+.22*Math.sin(t*8)));
 const paleS=moonScreen(t,28.3,39.3,1.1,1.03,12,-6,PALE_P);
 const amberS=moonScreen(t,28.3,39.3,1.1,1.03,12,-6,AMBER_P);
 if(t>35.02&&t<36.9)moonGlow(ctx,paleS,'rgba(170,205,240,0.9)',A*(.13+.05*Math.sin(t*3.2)));
 if(t>36.9)moonGlow(ctx,amberS,'rgba(255,196,64,0.9)',A*(.13+.05*Math.sin(t*3.2)));
 heading(ctx,'NEVER LEFT',paleS.x,paleS.y+paleS.r+20,56,'#DCE9F4',A*seg(t,35.1,35.5));
 heading(ctx,'ORIGINAL STONES',amberS.x,amberS.y+amberS.r+20,56,'#FFE9A8',A*seg(t,37.0,37.4));
 man(ctx,t,A,{x:430,footY:1585,scale:2.15,
  keys:[[28.3,'point'],[32.34,'shock'],[33.4,'shrug'],[35.02,'point'],[36.9,'shrug'],[39.3,'shrug']]});
}
function scene5(ctx,t,A){
 plate(ctx,village,t,38.4,45.0,A,1.03,1.12,-10,8);
 atmosphere(ctx,t,A);
 const cx=540,cy=1240;
 if(t>38.76)for(const a of atoms){
   const cyc=((t-38.76)*a.sp+a.ph)%1;
   const d=a.d*(0.3+0.7*Math.sin(cyc*Math.PI));
   const x=cx+Math.cos(a.a+t*.3)*d,y=cy+Math.sin(a.a+t*.3)*d*.85-Math.sin(cyc*Math.PI)*46;
   ctx.save();ctx.globalAlpha=A*.8*Math.sin(cyc*Math.PI);
   ctx.fillStyle=a.gold?'#F2C230':'#9FC6D8';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;
   ctx.beginPath();ctx.arc(x,y,a.r,0,6.29);ctx.fill();ctx.restore();
 }
 const wx=lerp(300,540,eIO(clamp((t-38.6)/2.6)));
 man(ctx,t,A,{x:wx,footY:1560,scale:2.25,walkAmp:t<41.2?0.8:0,walkPhase:t*7,
  keys:[[38.4,'idle'],[40.22,'hold'],[41.46,'shrug'],[42.56,'shrug'],[45,'idle']],
  smile:t>42.56});
 if(t>43.9){ctx.save();ctx.globalAlpha=seg(t,43.9,45)*.5;ctx.fillStyle='#0D1420';
  ctx.fillRect(0,0,W,H);ctx.restore();}
}
const SCENES=[[scene1,WIN.s1],[scene2,WIN.s2],[scene3,WIN.s3],[scene4,WIN.s4],[scene5,WIN.s5]];
for(let f=0;f<DUR*FPS;f++){
 const t=f/FPS;
 ctx.fillStyle='#141C2E';ctx.fillRect(0,0,W,H);
 for(const [fn,win] of SCENES){
   if(t<win[0]-0.01||t>win[1]+0.01)continue;
   const A=(win[0]===0?1:alphaIn(t,win));
   if(A>0.003)fn(ctx,t,A);
 }
 caption(ctx,t);
 ctx.save();ctx.globalAlpha=.95;ctx.shadowColor='rgba(10,14,24,0.45)';ctx.shadowBlur=6;ctx.shadowOffsetY=2;ctx.drawImage(logo,W-86,26,56,63);ctx.restore();
 const buf=Buffer.from(canvas.data());
 if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));
 if(f%300===0)console.log('frame',f);
}
ff.stdin.end();
await new Promise((res,rej)=>ff.on('close',c=>c?rej(new Error('ffmpeg '+c)):res()));
// thumbnail
{
 const c2=createCanvas(W,H),x=c2.getContext('2d');
 drawPlate(x,two,1.06,0,0);
 seed=777;
 const ambT=(()=>{const g=plateGeom(two,1.06,0,0);
  return {x:g.dx+(AMBER_P.x-g.c)/g.cw*g.dw,y:g.dy+(AMBER_P.y-g.c)/g.ch*g.dh};})();
 for(let i=0;i<26;i++){const a=rnd()*6.28,d=rr(170,380);
  chunk(x,pick(gold),ambT.x+Math.cos(a)*d,ambT.y+Math.sin(a)*d*.82,rr(52,104),rnd()*6.28,.97);}
 man(x,4.6,1,{x:430,footY:1585,scale:2.15,keys:[[0,'shock']],frown:true});
 heading(x,'ONE MOON',540,770,122,'#FFF8E7',1);
 heading(x,'IS FAKE',540,898,122,'#F2C230',1);
 x.save();x.globalAlpha=.95;x.shadowColor='rgba(10,14,24,0.45)';x.shadowBlur=6;x.shadowOffsetY=2;x.drawImage(logo,W-86,26,56,63);x.restore();
 fs.writeFileSync(outDir+'/two-moons-b2-thumbnail.png',c2.toBuffer('image/png'));
}
console.log('done');
