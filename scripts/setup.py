#!/usr/bin/env python3
"""Role-profile setup check. Exits 1 if a requirement is missing, too old, or an install fails."""
import argparse, importlib.util, json, re, shutil, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def version(text):
    m = re.search(r"(\d+)\.(\d+)", text or "")
    return (int(m[1]), int(m[2])) if m else None

def found(name):
    if name == "python": return f"{sys.version_info[0]}.{sys.version_info[1]}"
    exe = shutil.which(name)
    if not exe: return None
    r = subprocess.run([exe, "-version" if name.startswith("ff") else "--version"], capture_output=True, text=True)
    return r.stdout.splitlines()[0] if r.returncode == 0 and r.stdout else None

def pin(tool):
    m = re.search(rf"{tool}[^\n]*?\b([0-9a-f]{{40}})\b", (ROOT / "VERSIONS.md").read_text(encoding="utf-8"))
    return m[1] if m else None

def main(argv=None):
    cfg = json.loads((ROOT / "scripts/deps.json").read_text())
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--profile", choices=cfg["profiles"], required=True); p.add_argument("--install", action="store_true")
    a = p.parse_args(argv); bad = 0
    for n in cfg["profiles"][a.profile]:
        out = found(n); v = version(out); ok = v is not None and v >= version(cfg["min"][n])
        print(f"{'OK  ' if ok else 'FAIL'} {n}: {out or 'missing'} (need >= {cfg['min'][n]})"); bad += not ok
    if a.profile == "production":
        if a.install and not bad:
            for d in cfg["npm_dirs"]:
                cmd = "ci" if (ROOT / d / "package-lock.json").exists() else "install"
                rc = subprocess.run([shutil.which("npm"), cmd, "--ignore-scripts"], cwd=ROOT / d).returncode
                print(f"{'OK  ' if rc == 0 else 'FAIL'} npm {cmd} in {d}"); bad += rc != 0
        if a.install and not bad:
            rc = subprocess.run([sys.executable, "-m", "pip", "install", "faster-whisper==1.2.1", "numpy"]).returncode
            print(f"{'OK  ' if rc == 0 else 'FAIL'} pip install faster-whisper"); bad += rc != 0
        importlib.invalidate_caches()
        ok = importlib.util.find_spec("faster_whisper") is not None
        print(f"{'OK  ' if ok else 'FAIL'} faster-whisper: {'found' if ok else 'missing (run with --install)'}"); bad += not ok
        for name, t in cfg["tools"].items():
            print(f"manual (not verified): git clone {t['url']} && git -C {name} checkout {pin(name)} && cd {name} && python3 -m venv .venv && .venv/bin/pip install -e .")
    print("Setup check failed." if bad else f"Requirements for '{a.profile}' verified.")
    return 1 if bad else 0

if __name__ == "__main__": sys.exit(main())
