"""Regression tests for the Windows manifest consumed by legacy update services."""
import gzip
import json
from pathlib import Path
import runpy
import tempfile
import unittest

package = runpy.run_path(str(Path(__file__).with_name("component-package.py")))


class ComponentTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.target = self.html(100)

    def html(self, minor):
        path = self.root / f"{minor}.html"
        path.write_bytes(f'<meta name="kulinna-version" content="0.{minor}.0">'.encode()
                         + bytes(range(256)) * 30)
        return path

    def test_skipped_versions(self):
        sources = [self.html(n) for n in (59, 75, 80)]
        out = self.root / "dist"
        manifest = package["build"](self.target, out, sources, 4, compatible=[5])
        self.assertEqual(manifest["bridge"], 4)
        self.assertEqual(manifest["compatibleBridges"], [5])
        self.assertEqual(len(manifest["patches"]), len(sources))
        for item in manifest["patches"]:
            name = item["from"]
            old = self.html(int(name.split(".")[1])).read_bytes()
            data = (out / f"from-{name}.gz").read_bytes()
            self.assertEqual(package["digest"](data), item["sha"])
            self.assertEqual(package["decode"](old, gzip.decompress(data)), self.target.read_bytes())

    def test_protocol_one_overflow(self):
        verify = runpy.run_path(str(Path(__file__).with_name("verify-update-paths.py")))["verify"]
        sources = [self.html(i) for i in range(81, 131)]
        target, out = self.html(131), self.root / "dist"
        data = package["build"](target, out, sources, 5)
        self.assertIn("0.81.0", {p["from"] for p in data["patches"]})
        verify(target, sources, 5, out)
        extra = out / "bridge5-from-0.82.0.json"
        info = json.loads(extra.read_bytes())
        info["htmlSha"] = "0"*64
        extra.write_text(json.dumps(info))
        with self.assertRaisesRegex(ValueError, "Wrong overflow target"):
            verify(target, sources, 5, out)

    def test_old_client_limit_and_fallback(self):
        out = self.root / "dist"
        package["build"](self.target, out, [self.html(i) for i in range(50, 100)], 4)
        raw = (out / "manifest.json").read_bytes()
        self.assertLessEqual(len(raw), 8192)
        manifest = json.loads(raw)
        self.assertNotIn("compatibleBridges", manifest)
        self.assertEqual(manifest["patches"][0]["from"], "0.99.0")
        self.assertLess(len(manifest["patches"]), 50)
        extra = json.loads((out / "bridge4-from-0.50.0.json").read_bytes())
        self.assertEqual(extra["htmlSha"], manifest["htmlSha"])
        self.assertEqual(extra["from"], "0.50.0")
        self.assertEqual(extra["sha"], package["digest"]((out / "from-0.50.0.gz").read_bytes()))
        full = (out / "interface.gz").read_bytes()
        self.assertEqual(package["digest"](full), manifest["fullSha"])
        self.assertEqual(gzip.decompress(full), self.target.read_bytes())


if __name__ == "__main__":
    unittest.main()
