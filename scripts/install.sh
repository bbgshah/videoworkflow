#!/usr/bin/env bash
# usage: install.sh [profile] [--install]
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 scripts/setup.py --profile "${1:-production}" "${@:2}"
