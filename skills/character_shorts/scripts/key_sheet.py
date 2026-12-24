#!/usr/bin/env python3
"""Key a green-screen pose sheet and slice into transparent sprites.
Usage: key_sheet.py sheet.png --cols 4 --rows 3 --out assets/sprites/<name> [--prefix pose]
Green-screen rules: generate sheets on SOLID pure green, character must contain no green.
Key: g>110 and g>r+35 and g>b+35 -> transparent; despill edges; alpha blur 1.2."""
import argparse, os
import numpy as np
from PIL import Image, ImageFilter

def key(img):
    a = np.array(img.convert('RGB')).astype(np.int16)
    r,g,b = a[:,:,0],a[:,:,1],a[:,:,2]
    alpha = np.where((g>110)&(g>r+35)&(g>b+35),0,255).astype(np.uint8)
    out = a.copy(); spill = (g>r+20)&(g>b+20)
    out[:,:,1] = np.where(spill, np.maximum(r,b)+10, g)
    im = Image.fromarray(np.dstack([np.clip(out,0,255).astype(np.uint8),alpha]),'RGBA')
    im.putalpha(im.split()[3].filter(ImageFilter.GaussianBlur(1.2)))
    return im

def slice_sheet(path, cols, rows, outdir, prefix='pose'):
    os.makedirs(outdir, exist_ok=True)
    im = key(Image.open(path)); W,H = im.size; saved = []
    for row in range(rows):
        for col in range(cols):
            cell = im.crop((col*W//cols,row*H//rows,(col+1)*W//cols,(row+1)*H//rows))
            bbox = cell.split()[3].getbbox()
            if not bbox: continue
            pad = 6
            bbox = (max(0,bbox[0]-pad),max(0,bbox[1]-pad),
                    min(cell.width,bbox[2]+pad),min(cell.height,bbox[3]+pad))
            cell = cell.crop(bbox)
            p = os.path.join(outdir, f'{prefix}-{len(saved):02d}.png')
            cell.save(p); saved.append(p)
    return saved

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('sheet')
    ap.add_argument('--cols',type=int,default=4); ap.add_argument('--rows',type=int,default=3)
    ap.add_argument('--out',required=True); ap.add_argument('--prefix',default='pose')
    a = ap.parse_args()
    print('\n'.join(slice_sheet(a.sheet,a.cols,a.rows,a.out,a.prefix)))
