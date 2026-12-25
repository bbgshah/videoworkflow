#!/usr/bin/env bash
# Colab render for 09-render-qa. Usage: bash scripts/colab.sh <run> [out_dir]
set -euo pipefail
cd "$(dirname "$0")/.."
RUN="${1:?usage: colab.sh <run> [out_dir]}"
OUT="${2:-/content/out}/$RUN"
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

node "$M" "$OUT/motion.mp4" "$OUT/narration.wav"
ffmpeg -y -loglevel error -i "$OUT/motion.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -b:a 160k -movflags +faststart "$OUT/final.mp4"
{
  sha256sum "$OUT/final.mp4"
  ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of default=nw=1 "$OUT/final.mp4"
  ffmpeg -hide_banner -nostats -i "$OUT/final.mp4" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary:/,$p'
} > "$OUT/evidence.txt"
cat "$OUT/evidence.txt"
