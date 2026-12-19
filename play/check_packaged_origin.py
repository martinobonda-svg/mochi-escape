"""Check account destination, source assets and APK / Play asset parity."""
import argparse
import os
from pathlib import Path
from zipfile import ZipFile


def inventory(archive, prefix):
    assets = {}
    for entry in archive.infolist():
        if entry.is_dir() or not entry.filename.startswith(prefix):
            continue
        key = entry.filename[len(prefix):]
        if key in assets:
            raise SystemExit(f"{archive.filename}: duplicate asset {key}")
        assets[key] = entry
    return assets


def verify_packages(apk, bundle, expected, source):
    required = {"player-origin.txt": expected}
    for filename in ("index.html", "stage.js", "storybook.css", "album.css", "feedback.js",
                     "play-shop.js", "puzzle.js", "wardrobe.js", "companion-magic.js"):
        required[filename] = (source / filename).read_bytes()
    for name in ["4", "6", "nut"] + [f"leaf-{n}" for n in range(12)]:
        filename = f"story111/{name}.webp"
        required[filename] = (source / filename).read_bytes()
    with ZipFile(apk) as app, ZipFile(bundle) as play:
        left, right = inventory(app, "assets/"), inventory(play, "base/assets/")
        missing = required.keys() - left.keys()
        if missing:
            raise SystemExit(f"APK missing required assets: {sorted(missing)}")
        if left.keys() != right.keys():
            raise SystemExit(f"APK and AAB asset lists differ: {sorted(left.keys() ^ right.keys())}")
        for key in sorted(left):
            with app.open(left[key]) as a, play.open(right[key]) as b:
                while True:
                    chunk = a.read(256 * 1024)
                    if chunk != b.read(256 * 1024):
                        raise SystemExit(f"APK and AAB differ: {key}")
                    if not chunk:
                        break
            if key in required and app.read(left[key]) != required[key]:
                raise SystemExit(f"Packaged asset differs from source: {key}")
        print(f"Matched {len(left)} APK and AAB assets, {len(required)} checked against source/config.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk")
    parser.add_argument("bundle")
    parser.add_argument("--online", action="store_true")
    args = parser.parse_args()
    expected = os.environ.get("PLAYER_API_ORIGIN", "").encode("utf-8")
    if args.online and not expected:
        parser.error("online candidate requires PLAYER_API_ORIGIN")
    source = Path(__file__).resolve().parents[1] / "radura"
    verify_packages(args.apk, args.bundle, expected, source)
    print("Account destination verified in APK and AAB:", "online" if expected else "offline")
