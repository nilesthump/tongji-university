"""Build one or both campus models, optionally bundling them for offline use."""

import argparse
import base64
import gzip
import importlib
from pathlib import Path
from campus import Campus

ROOT = Path(__file__).resolve().parent
NAMES = ("siping", "jiading")


def export(name):
    campus = Campus(seed=1907 + NAMES.index(name))
    importlib.import_module(name).build(campus)
    path = ROOT / "models" / f"{name}.glb"
    path.parent.mkdir(exist_ok=True)
    campus.export(path)


def bundle(path):
    html = (ROOT / "viewer.html").read_text(encoding="utf-8")
    for name in NAMES:
        token = "__" + name.upper() + "_BASE64__"
        assert html.count(token) == 1
        data = gzip.compress((ROOT / "models" / f"{name}.glb").read_bytes(), compresslevel=8, mtime=0)
        html = html.replace(token, base64.b64encode(data).decode("ascii"))
        prefix = "SP" if name == "siping" else "JD"
        for view, suffix in (("WIDE", ""), ("DETAIL", "-detail")):
            token = f"__{prefix}_{view}__"
            assert html.count(token) == 1
            img = (ROOT / "previews" / f"{name}{suffix}.jpg").read_bytes()
            html = html.replace(token, base64.b64encode(img).decode("ascii"))
    path.write_text(html, encoding="utf-8")
    print("Offline HTML:", path)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--campus", choices=NAMES)
    ap.add_argument("--offline", type=Path, help="Output standalone HTML file with both campuses")
    ap.add_argument("--no-build", action="store_true", help="Use existing GLBs for packaging")
    args = ap.parse_args()
    if not args.no_build:
        for name in [args.campus] if args.campus else NAMES:
            export(name)
    if args.offline:
        bundle(args.offline)
