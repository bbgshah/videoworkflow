#!/usr/bin/env python3
"""Final pass: scene video + narration + word timestamps (+ music, logo) -> MP4, then ffprobe check.
Duration always follows the narration; audio is never time-stretched."""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path
STYLE = json.loads((Path(__file__).with_name("style.json")).read_text())

def load_words(path):
    d = json.loads(Path(path).read_text(encoding="utf-8"))
    return d if isinstance(d, list) else d.get("words") or [w for s in d.get("segments", []) for w in s.get("words", [])]

def stamp(t):
    c = round(t * 100); return f"{c//360000}:{c//6000%60:02d}:{c//100%60:02d}.{c%100:02d}"

def ass(words):
    c = STYLE["caption"]
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {STYLE['width']}
PlayResY: {STYLE['height']}
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: c,{c['font']},{c['size']},&H00FFFFFF,&H00181B1F,1,1,4,0,2,{c['margin_h']},{c['margin_h']},{c['margin_v']}
[Events]
Format: Layer, Start, End, Style, Text
"""
    n = c["max_words"]
    groups = [words[i:i + n] for i in range(0, len(words), n)]
    return head + "".join(f"Dialogue: 0,{stamp(g[0]['start'])},{stamp(g[-1]['end'])},c,{' '.join(w.get('word', w.get('text','')).strip() for w in g).replace('{','(').replace('}',')')}\n" for g in groups)

def probe(path, ffprobe="ffprobe"):
    r = subprocess.run([ffprobe, "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate", "-of", "json", str(path)], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    for n in ("video", "narration", "words", "out"): p.add_argument("--" + n, required=True)
    p.add_argument("--music"); p.add_argument("--logo"); p.add_argument("--ffmpeg", default="ffmpeg"); p.add_argument("--ffprobe", default="ffprobe")
    a = p.parse_args(argv); s = STYLE
    nar = float(probe(a.narration, a.ffprobe)["format"]["duration"]); total = nar + s["end_pad_s"]
    tmp = Path(tempfile.mkdtemp()); (tmp / "c.ass").write_text(ass(load_words(a.words)), encoding="utf-8")
    W, H = s["width"], s["height"]; fade = total - s["fade_s"]
    inputs = ["-i", a.video, "-i", a.narration]
    v = f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={s['fps']},tpad=stop_mode=clone:stop_duration={total},ass={(tmp/'c.ass').as_posix()}"
    idx = 2
    if a.logo:
        m = s["watermark"]; inputs += ["-i", a.logo]
        v += f"[b];[{idx}:v]scale={m['width']}:-1,format=rgba,colorchannelmixer=aa={m['opacity']}[l];[b][l]overlay=W-w-{m['right']}:{m['top']}"; idx += 1
    v += f",fade=t=out:st={fade}:d={s['fade_s']},format=yuv420p[v]"
    au = f"[1:a]apad,atrim=0:{total}[n]"
    if a.music:
        inputs += ["-stream_loop", "-1", "-i", a.music]
        au += f";[n]asplit[n1][key];[{idx}:a]volume={s['music_gain']},atrim=0:{total}[m];[m][key]sidechaincompress=threshold=0.03:ratio=8[d];[n1][d]amix=inputs=2:duration=first:normalize=0[n]"
    au += f";[n]loudnorm=I={s['lufs']}:TP={s['true_peak']}:LRA=11,afade=t=out:st={fade}:d={s['fade_s']},aresample=48000[a]"
    subprocess.run([a.ffmpeg, "-y", "-v", "error", *inputs, "-filter_complex", v + ";" + au, "-map", "[v]", "-map", "[a]", "-t", str(total),
                    "-c:v", "libx264", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", a.out], check=True)
    info = probe(a.out, a.ffprobe); vs = next(x for x in info["streams"] if x["codec_type"] == "video")
    d = float(info["format"]["duration"])
    ok = (vs["width"], vs["height"], vs["r_frame_rate"]) == (W, H, f"{s['fps']}/1") and abs(d - total) < 0.2
    print(json.dumps({"ok": ok, "duration": d, "narration": nar, "width": vs["width"], "height": vs["height"], "fps": vs["r_frame_rate"]}))
    return 0 if ok else 1

if __name__ == "__main__": sys.exit(main())
