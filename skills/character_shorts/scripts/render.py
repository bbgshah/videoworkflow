#!/usr/bin/env python3
"""Character Shorts renderer: pose-timeline JSON -> MP4.
Usage: python3 render.py examples/demo-10s.json [--out out.mp4]
Paths in timeline are relative to skill root (parent of scripts/).
Deps: Pillow, numpy, ffmpeg on PATH.
Timeline schema: see references/storyboard-template.md and examples/demo-10s.json.
Beat fields: start,end,plate,wash{color:[r,g,b],amt},actors[{sprite,cx,base,h,motion}],
icons[{kind,x,y,scale}],zoom{cx,cy,amount,until},caption.
Motions: still,breath,hop,rub,yawn,tilt,grumpy,kick,tap,sway,delight,startle,wave,deadpan,sideeye,paw,puff,loaf
"""
import argparse, json, math, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def P(p): return p if os.path.isabs(p) else os.path.join(ROOT, p)

_sprite_cache = {}
def sprite(path):
    if path not in _sprite_cache:
        _sprite_cache[path] = Image.open(P(path)).convert('RGBA')
    return _sprite_cache[path]

def font(sz):
    for p in [os.path.join(ROOT,'assets/fonts/ArchivoBlack.ttf'),
              '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def motion_params(motion, t, p):
    """Return rot(deg), bob(px, -up), squash for a named secondary motion."""
    s = math.sin
    table = {
        'still':   (0,0,1),
        'deadpan': (0,0,1),
        'loaf':    (0, s(t*2.0)*2, 1),
        'breath':  (s(t*2.2)*1.2, s(t*2.2)*4, 1+s(t*2.2)*0.012),
        'hop':     (-3*s(p*math.pi), -46*s(p*math.pi), 1+0.05*s(p*math.pi)),
        'rub':     (s(t*18)*2.0, 0, 1),
        'yawn':    (-4*p, -10*s(p*math.pi), 1+0.04*s(p*math.pi)),
        'tilt':    (6*s(p*math.pi*2), 0, 1),
        'grumpy':  (s(t*22)*1.0, 2*s(t*22), 0.99),
        'kick':    (-7*s(p*math.pi), -30*s(p*math.pi), 1+0.03*s(p*math.pi)),
        'tap':     (5*s(p*math.pi*3), -14*abs(s(p*math.pi*3)), 1),
        'sway':    (7*s(p*math.pi), -8*s(p*math.pi), 1),
        'delight': (3*s(p*math.pi*2), -18*abs(s(p*math.pi*2)), 1+0.02*s(p*math.pi*2)),
        'startle': (0, -70*s(p*math.pi), 1+0.07*s(p*math.pi)),
        'wave':    (2*s(p*math.pi*2), -10*abs(s(p*math.pi*2)), 1),
        'sideeye': (-2*s(p*math.pi), 0, 1),
        'paw':     (-4*s(p*math.pi), -16*s(p*math.pi), 1),
        'puff':    (0, -36*s(p*math.pi), 1+0.06*s(p*math.pi)),
    }
    return table.get(motion, (0,0,1))

def paste_actor(canvas, spr, cx, base_y, target_h, rot=0, squash=1.0, shadow=True):
    h = int(target_h); w = int(spr.width*h/spr.height)
    if squash != 1:
        s = spr.resize((max(1,int(w*(2-squash)*0.5+w*0.5)), max(1,int(h*squash))), Image.LANCZOS)
    else:
        s = spr.resize((w,h), Image.LANCZOS)
    if rot: s = s.rotate(rot, resample=Image.BICUBIC, expand=True)
    if shadow:
        sh = Image.new('RGBA', canvas.size, (0,0,0,0)); d = ImageDraw.Draw(sh)
        d.ellipse([cx-w*0.36, base_y-18, cx+w*0.36, base_y+18], fill=(60,30,80,70))
        canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    canvas.alpha_composite(s, (int(cx-s.width/2), int(base_y-s.height)))

def draw_icon(canvas, kind, x, y, scale, alpha=255, color=(255,90,160)):
    # Prefer packaged PNG icons; fall back to drawn glyphs.
    icon_path = os.path.join(ROOT, 'assets/icons', f'{kind}.png')
    if os.path.exists(icon_path):
        im = sprite(icon_path); sz = int(180*scale)
        im = im.resize((sz,sz), Image.LANCZOS)
        if alpha < 255:
            a = im.split()[3].point(lambda v: v*alpha//255); im.putalpha(a)
        canvas.alpha_composite(im, (int(x-sz/2), int(y-sz/2))); return
    layer = Image.new('RGBA', canvas.size, (0,0,0,0)); d = ImageDraw.Draw(layer)
    glyphs = {'note':'♪','zzz':'Z','question':'?','exclaim':'!'}
    if kind in glyphs:
        d.text((x,y), glyphs[kind], font=font(int(90*scale)), fill=color+(alpha,),
               stroke_width=3, stroke_fill=(255,255,255,alpha), anchor='mm')
    elif kind == 'heart':
        s = 42*scale
        d.ellipse([x-s,y-s*0.7,x,y+s*0.3], fill=color+(alpha,))
        d.ellipse([x,y-s*0.7,x+s,y+s*0.3], fill=color+(alpha,))
        d.polygon([(x-s*0.92,y),(x+s*0.92,y),(x,y+s*1.15)], fill=color+(alpha,))
    elif kind == 'spark':
        s = 34*scale
        d.polygon([(x,y-s),(x+s*.25,y-s*.25),(x+s,y),(x+s*.25,y+s*.25),(x,y+s),
                   (x-s*.25,y+s*.25),(x-s,y),(x-s*.25,y-s*.25)], fill=(255,210,60,alpha))
    canvas.alpha_composite(layer)

def render(timeline_path, out_path):
    tl = json.load(open(timeline_path))
    W = tl.get('width',1080); H = tl.get('height',1920)
    FPS = tl.get('fps',24); DUR = tl['duration']; N = int(FPS*DUR)
    beats = tl['beats']
    tmp = tempfile.mkdtemp(prefix='charshorts-')
    for i in range(N):
        t = i/FPS
        beat = next((b for b in beats if b['start'] <= t < b['end']), beats[-1])
        p = (t-beat['start'])/max(beat['end']-beat['start'], 1e-6)
        plate = Image.open(P(beat['plate'])).convert('RGB').resize((W,H), Image.LANCZOS)
        wash = beat.get('wash')
        if wash:
            plate = Image.blend(plate, Image.new('RGB',(W,H),tuple(wash['color'])), wash['amt'])
        canvas = plate.convert('RGBA')
        for actor in beat.get('actors',[]):
            rot,bob,sq = motion_params(actor.get('motion','still'), t, p)
            paste_actor(canvas, sprite(actor['sprite']), actor['cx'], actor['base']+bob,
                        actor['h'], rot=rot, squash=sq, shadow=actor.get('shadow',True))
        for ic in beat.get('icons',[]):
            # icons float up + fade across the beat unless static
            ph = p if ic.get('float',True) else 0
            draw_icon(canvas, ic['kind'], ic['x'], ic['y']-180*ph, ic.get('scale',1.0),
                      alpha=int(235*(1-ph*0.7)))
        cap = beat.get('caption')
        if cap:
            d = ImageDraw.Draw(canvas); f = font(tl.get('caption_size',54))
            d.text((W//2, H-300), cap, font=f, fill=(255,255,255,255), anchor='mm',
                   stroke_width=6, stroke_fill=(40,30,60,255))
        zoom = beat.get('zoom')
        if zoom and p < zoom.get('until',0.55):
            amt = 1 + zoom['amount']*math.sin(min(p/zoom.get('until',0.55),1)*math.pi*0.5)
            w,h = int(W/amt), int(H/amt)
            x0 = max(0,min(W-w,int(zoom['cx']-w/2))); y0 = max(0,min(H-h,int(zoom['cy']-h/2)))
            canvas = canvas.crop((x0,y0,x0+w,y0+h)).resize((W,H), Image.LANCZOS)
        logo = tl.get('logo')
        if logo and os.path.exists(P(logo)):
            lg = sprite(logo); lh = tl.get('logo_h',110)
            lg = lg.resize((int(lg.width*lh/lg.height), lh), Image.LANCZOS)
            canvas.alpha_composite(lg, (W-lg.width-36, 36))
        canvas.convert('RGB').save(os.path.join(tmp, f'f{i:04d}.png'))
    cmd = ['ffmpeg','-y','-v','error','-framerate',str(FPS),'-i',os.path.join(tmp,'f%04d.png')]
    audio = tl.get('audio')
    if audio and os.path.exists(P(audio)):
        cmd += ['-i', P(audio), '-map','0:v','-map','1:a','-c:a','aac','-b:a','192k','-shortest']
    cmd += ['-c:v','libx264','-pix_fmt','yuv420p','-r',str(FPS), out_path]
    subprocess.run(cmd, check=True)
    print(f'rendered {N} frames -> {out_path}')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('timeline'); ap.add_argument('--out', default='out.mp4')
    a = ap.parse_args(); render(a.timeline, a.out)
