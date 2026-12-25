#!/usr/bin/env bash
# Claude only (steps 06-art, 08-motion). Safe to re-run; needed again after a sandbox reset.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d skills/short/assets/fonts ] && [ -d skills/short/assets/b-audio-library ] || bash scripts/fetch-assets.sh
if command -v npm >/dev/null; then (cd skills/short && npm ci)
else
  python3 -m pip install -q nodejs-wheel
  (cd skills/short && python3 -c 'import sys; from nodejs_wheel import npm; sys.exit(npm(["ci"]))')
fi
if ! command -v ffmpeg >/dev/null; then
  python3 -m pip install -q imageio-ffmpeg
  mkdir -p "$HOME/.local/bin"
  ln -sf "$(python3 -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')" "$HOME/.local/bin/ffmpeg"
  echo 'ffmpeg linked in ~/.local/bin (add it to PATH; no ffprobe)'
fi
echo "Claude setup done"
