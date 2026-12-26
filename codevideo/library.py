"""List verified production controls, or stage a guarded catalog change locally."""
import argparse
import json
from pathlib import Path
import subprocess

from scripts import workflow as wf

ROOT = Path(__file__).resolve().parents[1]
INDEX = "codevideo/presets/index.json"


def listing(root=ROOT):
    catalog = wf.jload(root / INDEX)
    return dict(defaults=catalog["defaults"], entries={
        key: wf.preset(root, catalog, key.split("-")[0], key)
        for key in catalog["presets"] if key not in catalog.get("archived", [])
    })


def uses(root, key):
    # Include historical plans and receipts retained for resumption and audit.
    for pattern in ("runs/*/state.json", "runs/*/art/plan.json",
                    "runs/*/05-reference.md", "codevideo/examples/**/*.json"):
        for path in root.glob(pattern):
            if key in path.read_text(encoding="utf-8"):
                yield path.relative_to(root).as_posix()


def change(root, action, key, confirm):
    index = root / INDEX
    catalog = wf.jload(index)
    before = wf.file_sha256(index)
    if key != confirm or key not in catalog["presets"] or key in catalog["defaults"].values():
        raise ValueError("Confirm a known, non-default ID")
    wf.preset(root, catalog, key.split("-")[0], key)
    archived = set(catalog.get("archived", []))
    path = root / catalog["presets"][key]["path"]
    if action == "archive":
        archived.add(key)
    elif action == "restore":
        archived.remove(key)
    elif action == "delete":
        refs = list(uses(root, key))
        if key not in archived or refs:
            raise ValueError("Archive first. Retained usage: " + ", ".join(refs))
        archived.remove(key)
        del catalog["presets"][key]
        catalog.get("previews", {}).pop(key, None)
    else:
        raise ValueError("Unknown operation")
    catalog["archived"] = sorted(archived)
    old = index.read_text()
    if wf.file_sha256(index) != before:
        raise ValueError("Catalog changed, refresh it")
    wf.write(index, json.dumps(catalog, indent=2, sort_keys=True) + "\n")
    if action == "delete":
        try:
            path.unlink()
        except OSError:
            wf.write(index, old)
            raise
    return dict(local_only=True, action=action, id=key)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["list", "archive", "restore", "delete"])
    parser.add_argument("key", nargs="?")
    parser.add_argument("--confirm")
    args = parser.parse_args()
    if args.action == "list":
        print(json.dumps(listing()))
        return
    if args.action == "delete":
        def git(*args):
            return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()

        if (git("status", "--porcelain") or git("ls-files", "-t").startswith("S ")
                or "\nS " in git("ls-files", "-t")
                or git("rev-parse", "HEAD") != git("ls-remote", "origin", "refs/heads/main").split()[0]):
            parser.error("Deletion requires a clean, complete checkout at live main")
    print(json.dumps(change(ROOT, args.action, args.key, args.confirm)))


if __name__ == "__main__":
    main()
