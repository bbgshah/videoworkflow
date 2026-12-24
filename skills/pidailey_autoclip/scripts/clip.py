"""Local editor for Pidailey AutoClip. Times in plans are source seconds."""
from pathlib import Path
import argparse, json, subprocess as sp, tempfile, re, math, os, shutil
import numpy as np
import cv2
cv2.setNumThreads(2)

def call(*args, **kw):
    return sp.run(list(map(str,args)),check=True,**kw)

def stream(*args):
    return call(*args,stdout=sp.PIPE).stdout

def dump(p,data):
    Path(p).write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf8')

def probe(path):
    d=json.loads(stream('ffprobe','-v','error','-show_streams','-show_format','-of','json',Path(path).resolve()))
    v=next(x for x in d['streams'] if x['codec_type']=='video' and not x.get('disposition',{}).get('attached_pic'))
    w,h=v['width'],v['height']
    if any(int(i.get('rotation',0))%180 for i in v.get('side_data_list',[])):w,h=h,w
    return dict(width=w,height=h,seconds=float(d['format']['duration']),audio=any(x['codec_type']=='audio' for x in d['streams']))

def detector():
    d=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
    if d.empty():raise RuntimeError('Face detector unavailable')
    return d

def doctor():
    from faster_whisper import WhisperModel
    detector()
    for item in ('ffmpeg','ffprobe','yt-dlp'):print(item,shutil.which(item))
    assert ' ass ' in stream('ffmpeg','-hide_banner','-filters').decode()
    assert 'libx264' in stream('ffmpeg','-hide_banner','-encoders').decode()
    print('OpenCV',cv2.__version__,'Local English model cached:',any(Path(os.environ['HF_HUB_CACHE']).glob('models--Systran--faster-whisper-small.en/snapshots/*/model.bin')))

def candidates(words,lo,hi):
    # Seed editor review with self-contained sentence groups. Keep chronology within clips.
    if not words:return []
    cuts=[0]+[i for i in range(1,len(words)) if words[i]['s']-words[i-1]['e']>.65 or re.search(r'[.!?…]$',words[i-1]['w'])]+[len(words)]
    pool=[]
    for z,i in enumerate(cuts[:-1]):
        for j in cuts[z+1:]:
            dur=words[j-1]['e']-words[i]['s']
            if dur>hi:break
            if dur<lo:continue
            text=' '.join(x['w'] for x in words[i:j])
            score=2*bool(re.search(r'\d|\?|\b(why|how|first|never|imagine|watch|actually)\b',text[:110],re.I))
            score+=min(3,len(set(re.findall(r'\b\w{5,}\b',text.lower())))/5)
            score+=bool(re.search(r'[.!?]$',text))-abs(dur-(lo+hi)*.5)/max(hi-lo,1)
            score-=sum(max(0,words[k]['s']-words[k-1]['e']-.7) for k in range(i+1,j))
            pool.append((score,i,j))
    picks=[]
    for _,i,j in sorted(pool,reverse=True):
        if any(i<y and j>x for x,y in picks):continue
        picks.append((i,j))
        if len(picks)==10:break
    if not picks:
        j=next((k for k,x in enumerate(words) if x['e']-words[0]['s']>hi),len(words))
        picks=[(0,max(1,j))]
    return [dict(start=round(max(0,words[i]['s']-.1),3),end=round(words[j-1]['e']+.12,3),
                 text=' '.join(x['w'] for x in words[i:j])) for i,j in picks]

def analyze(a):
    src=a.source.resolve(strict=True)
    meta=probe(src)
    stop=a.end if a.end is not None else meta['seconds']
    if not (0<=a.start<stop<=meta['seconds']+.02 and 0<a.minimum<=a.maximum):raise ValueError('Invalid range')
    out=a.job.resolve()
    if out.exists():raise FileExistsError(out)
    words=[]
    if meta['audio'] and not a.visual:
        from faster_whisper import WhisperModel
        modelname=a.model or ('small.en' if a.language=='en' else 'small')
        try:model=WhisperModel(modelname,device='cpu',compute_type='int8',cpu_threads=4,local_files_only=True)
        except (OSError,ValueError):
            model=WhisperModel(modelname,device='cpu',compute_type='int8',cpu_threads=4)
        with tempfile.TemporaryDirectory() as tmp:
            audio=Path(tmp)/'speech.wav'
            call('ffmpeg','-nostdin','-v','error','-ss',a.start,'-i',src,'-t',stop-a.start,'-vn','-ar',16000,'-ac',1,'-f','s16le',audio)
            segs,_=model.transcribe(np.fromfile(audio,dtype='<i2').astype(np.float32)/32768.0,language=None if a.language=='auto' else a.language,word_timestamps=True,
                   vad_filter=True,beam_size=3,condition_on_previous_text=False,initial_prompt=a.hint)
            out.mkdir(parents=True,exist_ok=False)
            with (out/'transcript.txt').open('w',encoding='utf8') as f:
                for s in segs:
                    f.write(f'[{s.start+a.start:.2f}-{s.end+a.start:.2f}] {s.text.strip()}\n')
                    for w in s.words or []:
                        if w.word.strip():words.append(dict(s=round(w.start+a.start,3),e=round(w.end+a.start,3),w=w.word.strip()))
    else:out.mkdir(parents=True,exist_ok=False)
    dump(out/'source.json',dict(coverage=[a.start,stop],path=str(src),size=src.stat().st_size,mtime=src.stat().st_mtime_ns,**meta))
    dump(out/'words.json',words)
    plans=candidates(words,a.minimum,a.maximum)
    if not plans:plans=[dict(start=a.start,end=min(stop,a.start+a.maximum),text='Review visuals manually')]
    for x in plans:x.update(start=max(a.start,x['start']),end=min(stop,x['end']))
    dump(out/'candidates.json',plans)
    print(meta,'Words:',len(words),'Candidates:',len(plans),out)

def choose_frame(src,start,length,meta,mode,tmp,index):
    # One analysis pass at 6 Hz. Favor persistent faces and lower-face activity.
    w,h=meta['width'],meta['height']
    crop=f'crop={int(min(w,h*9/16)//2)*2}:{int(min(h,w*16/9)//2)*2}'
    if mode=='fit':return None,'fit'
    if mode=='center' or abs(w/h-9/16)<.02:return crop,'center'
    if isinstance(mode,(float,int)) and 0<=mode<=1:
        return crop+f':x=clip(iw*{float(mode)}-ow/2\\,0\\,iw-ow)','fixed'
    if mode not in ('track','auto'):raise ValueError(f'Unknown framing {mode}')
    if w/h<9/16:return None,'fit'
    W=640;H=round(W*h/w/2)*2
    process=sp.Popen(['ffmpeg','-nostdin','-v','error','-ss',str(start),'-i',str(src),'-t',str(length),'-an','-vf',
         f'fps=6,scale={W}:{H},format=gray','-f','rawvideo','-'],stdout=sp.PIPE)
    det=detector()
    track=[]; last=None; prior=[]; multi=0; missing=0; hits=0
    try:
        while True:
            data=process.stdout.read(W*H)
            if len(data)!=W*H:break
            im=np.frombuffer(data,np.uint8).reshape(H,W)
            faces=det.detectMultiScale(cv2.equalizeHist(im),1.12,5,minSize=(26,26))
            options=[];now=[]
            for x,y,b,c in faces:
                cx=(x+b*.5)/W
                roi=cv2.resize(im[y:y+c,x:x+b],(42,42)).astype(float)
                motion=0
                if prior:
                    dist,ref=min(((abs(px-cx),frame) for px,frame in prior),key=lambda q:q[0])
                    if dist<.10:
                        delta=np.abs(ref-roi)
                        motion=np.clip((delta[26:37,10:32].mean()-delta[10:22].mean())/16,0,1)
                score=b/W+.26*motion+(.095 if last is not None and abs(cx-last)<.09 else 0)
                options.append((score,cx,b/W))
                now.append((cx,roi))
            prior=now
            if options:
                hits+=1;missing=0
                if len(options)>1:multi+=1
                last=max(options)[1]
            else:missing+=1
            track.append(last if missing<=6 else None)
    finally:
        process.stdout.close()
        if process.wait():raise RuntimeError('Face pass failed')
    if not hits or (mode=='auto' and (hits<len(track)*.42 or multi>hits*.36)):
        return None,'fit'
    # Smooth jitter, interpolate between samples, keep edge crops inside source.
    xs=np.arange(len(track));mask=np.array([v is not None for v in track])
    pos=np.interp(xs,xs[mask],[v for v in track if v is not None])
    pos=np.array([np.median(pos[max(0,i-1):i+2]) for i in xs])
    for i in range(1,len(pos)):
        delta=pos[i]-pos[i-1]
        if abs(delta)<.014:pos[i]=pos[i-1]
        elif abs(delta)<.32:pos[i]=pos[i-1]+.55*delta
    cw=2*int(h*9/32)
    fn=f'follow{index}.txt'
    name=f'crop@follow{index}'
    with (tmp/fn).open('w') as f:
        prev=None
        for n in range(math.ceil(length*30)):
            x=int(np.clip(np.interp(n/5,xs,pos)*w-cw/2,0,w-cw)//2)*2
            if x!=prev:f.write(f'{max(0,n/30-.001):.5f} {name} x {x};\n')
            prev=x
    return 'sendcmd=f='+fn+','+crop.replace('crop=',name+'='),'track'

def safe(text):
    return re.sub(r'[{}\\\r\n]',' ',text).strip()

def stamp(v):
    t=max(0,round(v*100))
    return f'{t//360000}:{t//6000%60:02d}:{t//100%60:02d}.{t%100:02d}'

def captions(file,words,dur,plan):
    header="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Words,DejaVu Sans,89,&H00FFFFFF,&H00FFFFFF,&H00140F0E,&H80000000,-1,0,0,0,100,100,0,0,1,7,4,5,0,0,0,1
Style: Hook,DejaVu Sans,70,&H0045D4FF,&H00FFFFFF,&H00140F0E,&H99000000,-1,0,0,0,100,100,0,0,1,6,4,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    def event(style,start,end,x,y,text):
        nonlocal header
        if end>start:
            header+=f'Dialogue: 0,{stamp(start)},{stamp(end)},{style},,0,0,0,,{{\\pos({x},{y})}}{text}\n'
    def fit(t,sz):
        units=sum(.45 if i in " I1.,!:'" else 1.08 if i in 'MW@%' or ord(i)>512 else .82 for i in t)
        return min(sz,int(840/max(units,1)))
    hook=safe(plan.get('hook','')).upper()
    if hook:
        if fit(hook,70)<39:raise ValueError('Shorten the headline')
        event('Hook',0,min(dur,2.6),505,230,r'{\fs%d}'%fit(hook,70)+hook)
    y=int(plan.get('caption_y',1360))
    if not 350<=y<=1520:raise ValueError('Caption y outside safe zone')
    mode=plan.get('captions','active')
    if mode not in ('active','static','off'):raise ValueError('Unknown captions mode')
    i=0
    while i<len(words) and mode!='off':
        group=[words[i]];i+=1
        while i<len(words) and len(group)<3 and words[i]['s']-group[-1]['e']<.36 and not re.search(r'[.!?,…]$',group[-1]['w']):
            if len(' '.join(v['w'] for v in group+[words[i]]))>16:break
            group.append(words[i]);i+=1
        tokens=[safe(w['w']).upper() for w in group]
        size=fit(' '.join(tokens),89)
        a=max(0,group[0]['s']-.02);b=min(dur,words[i]['s']-.02 if i<len(words) else dur,group[-1]['e']+.14)
        for j,w in enumerate(group):
            if mode=='static' and j:break
            k=j if mode=='active' else max(range(len(tokens)),key=lambda idx:len(tokens[idx]))
            text=' '.join((r'{\c&H0045D4FF&}'+v+r'{\c&H00FFFFFF&}') if h==k else v for h,v in enumerate(tokens))
            event('Words',max(a,w['s']-.02),b if mode=='static' or j+1==len(group) else group[j+1]['s']-.02,
                  507,y,r'{\fs%d}'%size+text)
    file.write_text(header,encoding='utf8')

def intervals(item,words,length):
    src=item.get('ranges') or [[item['start'],item['end']]]
    out=[]
    for a,b in src:
        if not 0<=a<b<=length+.01:raise ValueError(f'Bad interval {a} to {b}')
        inside=[w for w in words if a<=w['s']<b]
        p=a
        if item.get('tighten'):
            for l,r in zip(inside,inside[1:]):
                if r['s']-l['e']>1.1 and l['e']+.21>p:
                    out.append((p,l['e']+.21));p=r['s']-.15
        out.append((p,b))
    if len(out)>24 or sum(b-a for a,b in out)>180.01:raise ValueError('Keep each Short within 24 ranges and 180 seconds')
    return out

def render(a):
    job=a.job.resolve()
    meta=json.loads((job/'source.json').read_text())
    src=Path(meta['path'])
    if src.stat().st_size!=meta['size'] or src.stat().st_mtime_ns!=meta['mtime']:raise ValueError('Reanalyze changed source')
    words=json.loads((job/'words.json').read_text())
    plans=json.loads((a.plan or job/'plan.json').read_text())
    if not isinstance(plans,list) or not 1<=len(plans)<=10:raise ValueError('Plan must contain 1–10 clips')
    out=(a.out or job/('drafts' if a.draft else 'exports')).resolve()
    out.mkdir(parents=True,exist_ok=False)
    width,height=(432,768) if a.draft else (1080,1920)
    for no,item in enumerate(plans,1):
        base=f'Pidailey-{no:02}'
        ranges=intervals(item,words,meta['seconds'])
        lo,hi=meta.get('coverage',[0,meta['seconds']])
        if any(x<lo-.001 or y>hi+.001 for x,y in ranges):
            raise ValueError('Source interval outside analyzed section. Reanalyze with all selected intervals.')
        with tempfile.TemporaryDirectory(dir=out) as work:
            tmp=Path(work)
            cmd=['ffmpeg','-v','error','-nostdin','-filter_complex_threads','3']
            graph=[];links='';dur=0;timed=[];used=[]
            for k,(start,end) in enumerate(ranges):
                length=end-start
                cmd+=['-ss',start,'-t',length,'-i',src]
                frame,selected=choose_frame(src,start,length,meta,item.get('frame','auto'),tmp,k)
                used.append(selected)
                prefix=f'[{k}:v:0]setpts=PTS-STARTPTS,fps=30,'
                if frame is None:
                    graph+=[prefix+f'split[bg{k}][fg{k}]',
                       f'[bg{k}]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=12:2,eq=brightness=-0.22,scale={width}:{height},setsar=1[blur{k}]',
                       f'[fg{k}]scale={width}:{height}:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1[sharp{k}]']
                    path=f'[blur{k}][sharp{k}]overlay=(W-w)/2:(H-h)/2:shortest=1'
                else:path=prefix+frame+f',scale={width}:{height}'
                graph.append(path+f',format=yuv420p,setsar=1[v{k}]')
                if meta['audio']:
                    sound=f'[{k}:a:0]asetpts=PTS-STARTPTS,aresample=48000,apad,atrim=duration={length}'
                else:sound=f'anullsrc=r=48000:cl=stereo:d={length}'
                graph.append(sound+f',afade=t=in:d=0.007,afade=t=out:st={max(0,length-.012)}:d=0.012[a{k}]')
                links+=f'[v{k}][a{k}]'
                timed.extend(dict(s=dur+max(0,w['s']-start),e=dur+min(length,w['e']-start),w=w['w'])
                             for w in words if start<=(w['s']+w['e'])/2<end)
                dur+=length
            if not timed and item.get('captions','active')!='off':
                raise ValueError('No words for this clip. Check words.json or use captions off for a silent clip.')
            captions(tmp/'text.ass',timed,dur,item)
            graph+=[links+f'concat=n={len(ranges)}:v=1:a=1[vid][aud]','[vid]ass=text.ass[final]']
            brand=item.get('brand','on')
            if brand not in ('on','off'):raise ValueError('brand must be on or off')
            if brand=='on':
                logo=Path(__file__).resolve().parent.parent/'assets'/'Pidailey-logo.png'
                if not logo.is_file():raise FileNotFoundError(logo)
                s=width/1080
                shutil.copy(logo,tmp/'logo.png')
                cmd+=['-i','logo.png']
                graph[-1]='[vid]ass=text.ass[subbed]'
                graph.append(f'[{len(ranges)}:v]format=rgba,scale={round(65*s)}:-1,colorchannelmixer=aa=0.85[logo]')
                graph.append(f'[subbed][logo]overlay=W-w-{round(100*s)}:{round(125*s)}:format=auto:eof_action=repeat[final]')
            cmd+=['-filter_complex',';'.join(graph),'-map','[final]','-map','[aud]','-c:v','libx264','-r','30','-threads','4',
                  '-crf','22' if a.draft else '18','-preset','veryfast','-c:a','aac','-b:a','160k','-movflags','+faststart','clip.mp4']
            call(*cmd,cwd=tmp)
            info=probe(tmp/'clip.mp4')
            if not info['audio'] or (info['width'],info['height'])!=(width,height) or abs(info['seconds']-dur)>.25:
                raise RuntimeError('Export failed stream checks')
            (tmp/'clip.mp4').rename(out/(base+'.mp4'))
            dump(out/(base+'.json'),dict(title=item.get('title',''),description=item.get('description',''),tags=item.get('tags',[]),
                     credit=item.get('credit',''),ranges=ranges,framing=used,**info))
            print(base,used,info,flush=True)
def fetch(a):
    from urllib.parse import urlsplit,parse_qs
    u=urlsplit(a.url)
    host=u.hostname
    if u.scheme!='https' or host not in ('www.youtube.com','youtube.com','m.youtube.com','youtu.be'):
        raise ValueError('Use an individual HTTPS YouTube link')
    if u.path=='/watch':
        ident=parse_qs(u.query).get('v',[''])[0]
    elif host=='youtu.be' or u.path.startswith(('/live/','/shorts/')):
        ident=u.path.rstrip('/').split('/')[-1]
    else:ident=''
    if not re.fullmatch('[A-Za-z0-9_-]{11}',ident):raise ValueError('Missing video ID')
    folder=a.folder.resolve()
    folder.mkdir(parents=True,exist_ok=False)
    call('yt-dlp','--ignore-config','--no-playlist','--no-overwrites','--no-progress','--retries','2',
        '--match-filters','!is_live','-f','bv*[height<=1080]+ba/b[height<=1080]/b',
        '--merge-output-format','mp4','-o','source.%(ext)s','--','https://www.youtube.com/watch?v='+ident,cwd=folder)
    files=list(folder.glob('source.*'))
    if len(files)!=1:raise RuntimeError('No complete individual recording')
    print(files[0],probe(files[0]))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    sub=p.add_subparsers(dest='command',required=True)
    sub.add_parser('doctor')
    fetcher=sub.add_parser('fetch')
    fetcher.add_argument('url')
    fetcher.add_argument('folder',type=Path)
    a=sub.add_parser('analyze')
    a.add_argument('source',type=Path)
    a.add_argument('job',type=Path)
    for key,d in [('start',0),('end',None),('minimum',15),('maximum',50)]:a.add_argument('--'+key,type=float,default=d)
    a.add_argument('--language',default='en')
    a.add_argument('--hint')
    a.add_argument('--model')
    a.add_argument('--visual',action='store_true')
    r=sub.add_parser('render')
    r.add_argument('job',type=Path)
    r.add_argument('--plan',type=Path)
    r.add_argument('--out',type=Path)
    r.add_argument('--draft',action='store_true')
    args=p.parse_args()
    if args.command=='doctor':doctor()
    elif args.command=='fetch':fetch(args)
    elif args.command=='analyze':analyze(args)
    else:render(args)
