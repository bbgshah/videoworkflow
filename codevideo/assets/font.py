"""Restore the reference lettering locally from a pinned Debian font package."""

import hashlib
import subprocess
import tempfile
from pathlib import Path
from urllib.request import urlopen

URL = "https://deb.debian.org/debian/pool/main/f/fonts-open-sans/fonts-open-sans_1.11-2_all.deb"
PACKAGE = "ed8c4258af6c23e5105fa18940544f060f3c9664fbe881f25130fe0c65bc1485"
FONT = "0fcbdb5cbeea00ae532352c7c94a7d288ebc911ba85f4d595012032dcab64ba8"
OUT = Path(__file__).resolve().parent / ".local"


def verify(data, expected):
    if hashlib.sha256(data).hexdigest() != expected:
        raise SystemExit(
            "Font checksum mismatch. Check the pinned source before proceeding."
        )
    return data


def main():
    name = "OpenSans-ExtraBold.ttf"
    dst = OUT / name
    if dst.is_file():
        verify(dst.read_bytes(), FONT)
        return
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        package = base / "fonts.deb"
        with urlopen(URL, timeout=45) as response:
            package.write_bytes(verify(response.read(2_000_000), PACKAGE))
        subprocess.run(["dpkg-deb", "-x", package, tmp], check=True)
        font = verify(next(base.rglob(name)).read_bytes(), FONT)
        OUT.mkdir(exist_ok=True)
        (OUT / "copyright").write_bytes(
            (base / "usr/share/doc/fonts-open-sans/copyright").read_bytes()
        )
        dst.write_bytes(font)


if __name__ == "__main__":
    main()
