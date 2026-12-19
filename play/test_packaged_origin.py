"""Exercise the release gate without modifying real signed packages."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

from check_packaged_origin import verify_packages


class PackageCheck(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.source = Path(folder.name)
        self.assets = {"player-origin.txt": b"https://example.invalid",
                       "assets/poses-1.js": b"test" * 80000}
        names = "index.html stage.js storybook.css album.css feedback.js play-shop.js puzzle.js wardrobe.js companion-magic.js".split()
        names += ["story111/4.webp", "story111/6.webp", "story111/nut.webp"]
        names += [f"story111/leaf-{n}.webp" for n in range(12)]
        for name in names:
            path = self.source / name
            path.parent.mkdir(exist_ok=True)
            self.assets[name] = name.encode()
            path.write_bytes(self.assets[name])

    @staticmethod
    def archive(prefix, entries):
        result = BytesIO()
        with ZipFile(result, "w") as archive:
            for name, data in entries.items():
                archive.writestr(prefix + name, data)
        return result

    def check(self, apk, aab):
        verify_packages(self.archive("assets/", apk), self.archive("base/assets/", aab),
                        b"https://example.invalid", self.source)

    def test_equal(self):
        self.check(self.assets, self.assets)

    def test_changed_last_byte_in_generated_asset(self):
        changed = dict(self.assets)
        changed["assets/poses-1.js"] = changed["assets/poses-1.js"][:-1] + b"!"
        with self.assertRaisesRegex(SystemExit, "differ: assets/poses-1"):
            self.check(self.assets, changed)

    def test_missing_and_stale_art_on_both(self):
        changed = dict(self.assets)
        changed["story111/leaf-5.webp"] = b"old"
        with self.assertRaisesRegex(SystemExit, "differs from source: story111/leaf-5"):
            self.check(changed, changed)
        del changed["story111/leaf-5.webp"]
        with self.assertRaisesRegex(SystemExit, "missing required assets"):
            self.check(changed, changed)
        with self.assertRaisesRegex(SystemExit, "asset lists differ"):
            self.check(self.assets, changed)

    def test_wrong_service_on_both(self):
        changed = {**self.assets, "player-origin.txt": b""}
        with self.assertRaisesRegex(SystemExit, "differs from source: player-origin"):
            self.check(changed, changed)


if __name__ == "__main__":
    unittest.main()
