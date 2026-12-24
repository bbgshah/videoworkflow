#!/usr/bin/env python3
"""Contact sheet from a video. Usage: contact.py in.mp4 --step 0.5 --out contact.jpg"""
import argparse, subprocess, tempfile, os
from PIL import Image
ap = argparse.ArgumentParser(); ap.add_argument('video')
ap.add_argument('--step',type=float,default=0.5); ap.add_argument('--out',default='contact.jpg')
ap.add_argument('--cols',type=int,default=5); a = ap.parse_args()
tmp = tempfile.mkdtemp()
subprocess.run(['ffmpeg','-y','-v','error','-i',a.video,'-vf',f'fps={1/a.step},scale=216:384',
                os.path.join(tmp,'f%03d.png')],check=True)
frames = sorted(os.listdir(tmp)); imgs = [Image.open(os.path.join(tmp,f)) for f in frames]
rows = (len(imgs)+a.cols-1)//a.cols
sheet = Image.new('RGB',(a.cols*216,rows*384),(20,20,30))
for i,im in enumerate(imgs): sheet.paste(im,((i%a.cols)*216,(i//a.cols)*384))
sheet.save(a.out,quality=88); print(a.out, len(imgs),'frames')
