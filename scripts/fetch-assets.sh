#!/usr/bin/env bash
# Download binary assets (not in git). Usage: bash scripts/fetch-assets.sh
set -euo pipefail
cd "$(dirname "$0")/.."

# Fonts, style references and audio for skills/short, from a pinned upstream commit
A=skills/directing-stickman-videos/assets
tmp="$(mktemp -d)"
git clone -q --filter=blob:none --no-checkout https://github.com/doorlessai/stickman-video-director "$tmp"
# Keep reference/font/SFX resources and licensing records; do not auto-fetch music.
git -C "$tmp" sparse-checkout set --no-cone "/$A/fonts/" "/$A/b2/" "/$A/b-audio-library/" "!/$A/b-audio-library/audio/music/"
git -C "$tmp" checkout -q cfe229e4ef6dd36febd540c9af40808a14124ed4
mkdir -p skills/short/assets
cp -R "$tmp/$A/." skills/short/assets/
rm -rf "$tmp"
echo "restored short assets"

# Pidailey logo (cannot be regenerated; stored base64, decode to all skill paths)
for d in assets skills/short/assets skills/clip/assets; do
  mkdir -p "$d"
  base64 -d assets/Pidailey-logo.png.b64 > "$d/Pidailey-logo.png"
done
