"""Check the account destination actually shipped to Android players."""
import argparse
import os
from pathlib import Path
from zipfile import ZipFile


def verify(path, entry, expected):
    with ZipFile(path) as archive:
        if archive.namelist().count(entry) != 1:
            raise SystemExit(f"{path}: expected one {entry}")
        if archive.read(entry) != expected:
            raise SystemExit(f"{path}: {entry} differs from source")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk")
    parser.add_argument("bundle")
    parser.add_argument("--online", action="store_true")
    args = parser.parse_args()
    expected = os.environ.get("PLAYER_API_ORIGIN", "").encode("utf-8")
    if args.online and not expected:
        parser.error("online candidate requires PLAYER_API_ORIGIN")
    verify(args.apk, "assets/player-origin.txt", expected)
    verify(args.bundle, "base/assets/player-origin.txt", expected)
    source = Path(__file__).resolve().parents[1] / "radura"
    for filename in ("index.html", "stage.js", "storybook.css", "feedback.js", "play-shop.js", "puzzle.js", "wardrobe.js", "companion-magic.js"):
        data = (source / filename).read_bytes()
        verify(args.apk, "assets/" + filename, data)
        verify(args.bundle, "base/assets/" + filename, data)
    print("Game scripts, storybook and audio logic match in both packages.")
    print("Account destination verified in APK and AAB:", "online" if expected else "offline")
