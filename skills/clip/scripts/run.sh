#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd -P)"
root="${PIZO_HOME:-$PWD/auto-runtime}"
mkdir -p "$root"
root="$(cd "$root" && pwd -P)"
export PYTHONDONTWRITEBYTECODE=1
export HF_HOME="${PIZO_MODELS:-$root/models}"
if [[ -z "${PIZO_MODELS:-}" && -s "$PWD/runtime/huggingface/hub/models--Systran--faster-whisper-small.en/refs/main" ]]; then
  export HF_HOME="$PWD/runtime/huggingface"
fi
export HF_HUB_CACHE="$HF_HOME/hub"
export HF_HUB_DISABLE_XET=1
venv="$root/venv"
py="$venv/bin/python"
if [[ "${1:-}" == setup ]]; then
  if command -v uv >/dev/null; then
    [[ -x "$py" ]] || uv venv "$venv" --python 3.12
    uv pip install --system-certs --python "$py" 'faster-whisper==1.2.1' 'opencv-python-headless>=4.10,<5' 'yt-dlp'
  else
    [[ -x "$py" ]] || python3 -m venv "$venv"
    "$py" -m pip install 'faster-whisper==1.2.1' 'opencv-python-headless>=4.10,<5' yt-dlp
  fi
  set -- doctor
fi
if [[ ! -x "$py" ]]; then echo "Run bash $here/run.sh setup first" >&2; exit 1; fi
export PATH="$venv/bin:$PATH"
exec "$py" "$here/clip.py" "$@"
