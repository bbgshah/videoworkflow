#!/usr/bin/env bash
# Pidailey Workflow — local setup checker/installer (macOS/Linux)
# Safe by default: checks tools, installs only skill-local npm deps.
# Heavy frameworks are NOT auto-installed; exact commands are printed.
set -u
cd "$(dirname "$0")/.." || exit 1
echo "== Pidailey Workflow setup =="

check() { # name, command, hint
  if command -v "$2" >/dev/null 2>&1; then
    echo "OK   $1: $($2 --version 2>/dev/null | head -1)"
  else
    echo "MISS $1 — $3"
  fi
}

check "git"    git    "install from https://git-scm.com"
check "node"   node   "need Node >= 22.19 for HyperFrames: https://nodejs.org"
check "npm"    npm    "comes with Node"
check "python3" python3 "need Python >= 3.10: https://python.org"
check "ffmpeg" ffmpeg "macOS: brew install ffmpeg | Debian/Ubuntu: sudo apt install ffmpeg"
check "ffprobe" ffprobe "comes with ffmpeg"

# Skill-local dependencies (small)
if [ -f skills/stickman_shorts/package.json ] && command -v npm >/dev/null 2>&1; then
  echo "-- installing stickman_shorts npm deps (local node_modules, gitignored)"
  (cd skills/stickman_shorts && npm install --ignore-scripts) || echo "WARN stickman npm install failed; retry manually"
fi

# Env file
if [ ! -f .env ] && [ -f config.example.env ]; then
  cp config.example.env .env
  echo "Created .env from config.example.env — fill in your own keys locally. Never commit .env."
fi

cat <<'EOF'

== Heavy local pieces (install once per machine, not in repo) ==
HyperFrames framework (HTML -> MP4, ~2.4 GB installed):
  git clone https://github.com/heygen-com/hyperframes
  cd hyperframes && npm install --ignore-scripts && npm run build
  # then use its CLI: init / preview / render / lint / check

rea-video (reference breakdown):
  git clone https://github.com/JuneYaooo/rea-video
  cd rea-video && python3 -m venv .venv && .venv/bin/pip install -e .
  # review code before running third-party tools; keep isolated

Done. Read AGENTS.md, then docs/setup.md, before generating.
EOF
