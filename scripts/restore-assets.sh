#!/usr/bin/env bash
# Restore binary assets locally (not in git). Usage: bash scripts/restore-assets.sh [source-custom-skills-dir]
set -euo pipefail
SRC="${1:-$HOME/workspace/custom-skills}"
for skill in stickman_shorts character_shorts pidailey_autoclip; do
  if [ -d "$SRC/$skill/assets" ]; then
    mkdir -p "skills/$skill/assets"
    cp -R "$SRC/$skill/assets/." "skills/$skill/assets/" 2>/dev/null || true
    echo "restored $skill assets from $SRC"
  else echo "skip $skill: no $SRC/$skill/assets (regenerate per references/assets-manifest.md)"; fi
done
echo "Fonts: download named families from Google Fonts (see manifest). Logo: copy transparent Pidailey logo to skills/stickman_shorts/assets/Pidailey-logo.png and skills/pidailey_autoclip/assets/Pidailey-logo.png"

# Pidailey logo (cannot be regenerated; stored base64, decode to all skill paths)
for d in assets skills/stickman_shorts/assets skills/pidailey_autoclip/assets skills/character_shorts/assets; do
  mkdir -p "$d"
  base64 -d assets/Pidailey-logo.png.b64 > "$d/Pidailey-logo.png"
done
cp assets/Pidailey-logo.png skills/character_shorts/assets/logo.png
