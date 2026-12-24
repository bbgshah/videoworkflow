#!/usr/bin/env bash
# Restore binary assets locally (not in git). Usage: bash scripts/restore-assets.sh [source-custom-skills-dir]
set -euo pipefail
SRC="${1:-$HOME/workspace/custom-skills}"
for pair in short:stickman_shorts clip:pidailey_autoclip; do
  skill="${pair%:*}"; old="${pair#*:}"
  if [ -d "$SRC/$old/assets" ]; then
    mkdir -p "skills/$skill/assets"
    cp -R "$SRC/$old/assets/." "skills/$skill/assets/"
    echo "restored $skill assets from $SRC"
  else echo "skip $skill: no $SRC/$old/assets (regenerate per references/assets-manifest.md)"; fi
done
echo "Fonts: download named families from Google Fonts (see manifest). Logo: copy transparent Pidailey logo to skills/short/assets/Pidailey-logo.png"

# Fonts, style references and audio for skills/short, from a pinned upstream commit
A=skills/directing-stickman-videos/assets
tmp="$(mktemp -d)"
git clone -q --filter=blob:none --no-checkout https://github.com/doorlessai/stickman-video-director "$tmp"
git -C "$tmp" sparse-checkout set "$A/fonts" "$A/b1" "$A/b2" "$A/b3" "$A/b5/example/assets/fonts" "$A/b-audio-library"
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
