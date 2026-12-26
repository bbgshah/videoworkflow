#!/usr/bin/env bash
# Colab render for 09-render-qa. Usage: bash scripts/colab.sh <run> <out_dir> <reviewed_revision>
set -euo pipefail
cd "$(dirname "$0")/.."
RUN="${1:?usage: colab.sh <run> <out_dir> <reviewed_revision>}"
[[ "$RUN" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$ ]] || { echo "invalid run ID"; exit 1; }
ROOT="${2:?provide verified managed output root}"
REV="${3:?provide exact reviewed revision}"
[[ "$REV" =~ ^[1-9][0-9]*$ ]] || { echo "invalid revision"; exit 1; }
[ -d "$ROOT" ] || { echo "managed root missing"; exit 1; }
# Check current pinned run evidence and assigned claim BEFORE any render or installs.
python3 - "$RUN" "$REV" <<'CHECK'
import sys
from pathlib import Path
sys.path.insert(0, "scripts")
from workflow import Run
r=Run(Path.cwd(),sys.argv[1]).load()
s=r.steps["09-render-qa"]
if (r.state["revision"] != int(sys.argv[2]) or r.state.get("render_backend")!="colab"
    or not r.gate_approved(s) or r.st(s["id"]).get("state")!="claimed"
    or r.st(s["id"]).get("agent")!=s["agent"]):
    raise SystemExit("Colab render requires the exact approved revision and assigned claim")
CHECK
OUT="$ROOT/$RUN"
M="runs/$RUN/motion/motion.mjs"
[ -f "$M" ] || { echo "missing $M (finish 08-motion first)"; exit 1; }
mkdir -p "$OUT"

# Colab's Node and FFmpeg can be older than scripts/deps.json requires
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a==22&&b>=19)?0:1)' 2>/dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y nodejs >/dev/null
fi
F=ffmpeg-n8.1-latest-linux64-gpl-8.1
if [ ! -x "/opt/$F/bin/ffmpeg" ]; then
  curl -fsSL "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/$F.tar.xz" | tar -xJ -C /opt
fi
export PATH="/opt/$F/bin:$PATH"

bash scripts/fetch-assets.sh
python3 scripts/setup.py --profile production --install
pip install -q gdown

# Narration: download the registered link and check it against artifacts.json
read -r URL SHA < <(python3 -c '
import json,sys
a=next(x for x in json.load(open(f"runs/{sys.argv[1]}/artifacts.json"))["artifacts"] if x["type"]=="narration" and x.get("verified"))
print(a["location"],a["sha256"])' "$RUN")
ID="$(sed -nE 's#.*/d/([^/]+).*#\1#p' <<<"$URL")"
gdown -q "${ID:-$URL}" -O "$OUT/narration.wav"
echo "$SHA  $OUT/narration.wav" | sha256sum -c -

rm -f "$OUT/evidence.txt"
node "$M" "$OUT/motion.mp4" "$OUT/narration.wav"
ffmpeg -y -loglevel error -i "$OUT/motion.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -b:a 160k -movflags +faststart "$OUT/final.mp4"
if [ -s "runs/$RUN/music.txt" ]; then
  MUSIC="$(head -n1 "runs/$RUN/music.txt")"
  # The agent records only original or owner-provided authorized Drive media.
  MUSIC_ID="$(python3 -c 'from urllib.parse import urlparse;import re,sys
u=urlparse(sys.argv[1]);m=re.fullmatch(r"/file/d/([A-Za-z0-9_-]+)/view/?",u.path)
if u.scheme!="https" or u.hostname!="drive.google.com" or u.username or u.password or not m: raise SystemExit("Music must be authorized Drive media")
print(m.group(1))' "$MUSIC")"
  gdown -q "$MUSIC_ID" -O "$OUT/music"
  ffmpeg -y -loglevel error -i "$OUT/final.mp4" -stream_loop -1 -i "$OUT/music" -filter_complex "[0:a]asplit[v][k];[1:a]volume=0.25[m];[m][k]sidechaincompress=threshold=0.03:ratio=8[d];[v][d]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5[a]" -map 0:v -map "[a]" -c:v copy -ar 48000 -c:a aac -b:a 160k -movflags +faststart "$OUT/mixed.mp4"
  mv "$OUT/mixed.mp4" "$OUT/final.mp4"
fi
if [ -f "runs/$RUN/art/thumbnail.svg" ]; then
  node -e 'const {createCanvas,loadImage}=require("./skills/short/node_modules/@napi-rs/canvas");const fs=require("fs");loadImage(fs.readFileSync(process.argv[1])).then(i=>{const c=createCanvas(1080,1920);c.getContext("2d").drawImage(i,0,0,1080,1920);fs.writeFileSync(process.argv[2],c.toBuffer("image/png"))})' "runs/$RUN/art/thumbnail.svg" "$OUT/thumbnail.png"
fi
{
  sha256sum "$OUT/final.mp4"
  ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of default=nw=1 "$OUT/final.mp4"
  ffmpeg -hide_banner -nostats -i "$OUT/final.mp4" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary:/,$p'
} > "$OUT/evidence.txt"
cat "$OUT/evidence.txt"
