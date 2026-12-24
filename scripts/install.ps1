# Pidailey Workflow — Windows setup notes (PowerShell)
# Run from repo root:  powershell -ExecutionPolicy Bypass -File scripts\install.ps1
# Safe by default: checks tools, installs only skill-local npm deps.

Write-Host "== Pidailey Workflow setup (Windows) =="

function Check($name, $cmd, $hint) {
  if (Get-Command $cmd -ErrorAction SilentlyContinue) {
    Write-Host "OK   $name"
  } else {
    Write-Host "MISS $name - $hint"
  }
}

Check "git"     "git"     "https://git-scm.com/download/win"
Check "node"    "node"    "need Node >= 22.19 for HyperFrames: https://nodejs.org"
Check "npm"     "npm"     "comes with Node"
Check "python"  "python"  "need Python >= 3.10: https://python.org (tick 'Add to PATH')"
Check "ffmpeg"  "ffmpeg"  "winget install Gyan.FFmpeg"
Check "ffprobe" "ffprobe" "comes with ffmpeg"

if ((Test-Path "skills\stickman_shorts\package.json") -and (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Host "-- installing stickman_shorts npm deps (local, gitignored)"
  Push-Location "skills\stickman_shorts"; npm install --ignore-scripts; Pop-Location
}

if ((-not (Test-Path ".env")) -and (Test-Path "config.example.env")) {
  Copy-Item "config.example.env" ".env"
  Write-Host "Created .env - fill in your own keys locally. Never commit .env."
}

Write-Host @"

== Heavy local pieces (install once per machine, not in repo) ==
HyperFrames framework (HTML -> MP4, ~2.4 GB installed):
  git clone https://github.com/heygen-com/hyperframes
  cd hyperframes; npm install --ignore-scripts; npm run build

rea-video (reference breakdown):
  git clone https://github.com/JuneYaooo/rea-video
  cd rea-video; python -m venv .venv; .venv\Scripts\pip install -e .

Done. Read AGENTS.md, then docs/setup.md, before generating.
"@
