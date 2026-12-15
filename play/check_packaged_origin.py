"""Check the account destination actually shipped to Android players."""
import argparse
import os
from zipfile import ZipFile


def verify(path, entry, expected):
    with ZipFile(path) as archive:
        if archive.namelist().count(entry) != 1:
            raise SystemExit(f"{path}: expected one {entry}")
        if archive.read(entry) != expected:
            raise SystemExit(f"{path}: packaged account destination differs from build configuration")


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
    print("Account destination verified in APK and AAB:", "online" if expected else "offline")
