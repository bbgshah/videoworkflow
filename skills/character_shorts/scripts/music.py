#!/usr/bin/env python3
"""Synthesize cute pluck music bed. Usage: music.py --bpm 150 --dur 10 --enter 1.2 --out music.wav
G-major pentatonic pluck + soft bass + shaker, gentle end fade. No samples, no licensing."""
import argparse, math, wave
import numpy as np

def synth(bpm=150, dur=10.0, enter=1.2, sr=48000, key='G'):
    beat = 60.0/bpm; n = int(sr*dur); out = np.zeros(n)
    scale = {'G':[392,440,494,587,659,784], 'C':[262,294,330,392,440,523]}[key]
    melody = [0,2,4,2, 3,4,5,4, 2,3,4,2, 1,2,0,-1]
    def pluck(freq, start, length=0.35, amp=0.22):
        i0 = int(start*sr); m = int(length*sr)
        t = np.arange(m)/sr
        env = np.exp(-t*9)
        tone = np.sin(2*np.pi*freq*t) + 0.35*np.sin(4*np.pi*freq*t)
        seg = amp*env*tone
        end = min(n, i0+m)
        if i0 < n: out[i0:end] += seg[:end-i0]
    t = enter; idx = 0
    while t < dur-0.4:
        note = melody[idx % len(melody)]
        if note >= 0: pluck(scale[note], t)
        if idx % 4 == 0: pluck(scale[0]/2, t, 0.7, 0.16)          # bass root
        if idx % 2 == 1:                                            # shaker tick
            i0 = int(t*sr); m = int(0.05*sr)
            rng = np.random.default_rng(idx)
            out[i0:i0+m] += 0.03*np.exp(-np.arange(m)/sr*60)*rng.standard_normal(m)
        t += beat/2; idx += 1                                       # eighth notes
    fade = int(0.8*sr); out[-fade:] *= np.linspace(1,0,fade)
    out = np.clip(out, -0.89, 0.89)
    return (out*32767).astype(np.int16), sr

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--bpm',type=float,default=150); ap.add_argument('--dur',type=float,default=10)
    ap.add_argument('--enter',type=float,default=1.2); ap.add_argument('--key',default='G')
    ap.add_argument('--out',default='music.wav'); a = ap.parse_args()
    data, sr = synth(a.bpm, a.dur, a.enter, key=a.key)
    with wave.open(a.out,'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(data.tobytes())
    print('wrote', a.out)
