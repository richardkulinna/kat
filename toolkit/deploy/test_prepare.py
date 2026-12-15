"""Offline regression checks for the production candidate preflight."""
import gzip
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import prepare


class PreflightTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.directory = Path(temp.name)

    def test_patch_releases_preserved_and_gaps_rejected(self):
        patches = [{"from": v, "baseSha": v} for v in ("0.81.0", "0.81.1")]
        previous = {"patches": patches, "htmlSha": "0.82.0"}
        self.assertEqual(list(prepare.history("0.82.0", previous)), ["0.81.0", "0.81.1", "0.82.0"])
        with self.assertRaises(ValueError):
            prepare.history("0.83.0", previous)
        patches.append(patches[0])
        with self.assertRaises(ValueError):
            prepare.history("0.82.0", previous)

    def test_no_downgrades_or_invalid_versions(self):
        for version in ("0.86.0", "0.85.0", "../0.87.0", "0.87.0\n"):
            with self.assertRaises(ValueError):
                prepare.prepare(version, "0.86.0", self.directory)

    @patch.object(prepare, "fetch")
    def test_archive_must_match_both_manifests(self, fetch):
        html = b'<meta name="kulinna-version" content="0.81.0">'
        archive = gzip.compress(html)
        sha = prepare.digest(html)
        meta = {"version": "0.81.0", "htmlSha": sha, "htmlSize": len(html), "bridge": 4,
                "fullSha": prepare.digest(archive), "fullSize": len(archive)}
        fetch.side_effect = [json.dumps(meta), archive]
        self.assertEqual(prepare.baseline(self.directory, "0.81.0", sha).read_bytes(), html)
        fetch.side_effect = [json.dumps(meta), archive + b"!"]
        with self.assertRaisesRegex(ValueError, "Invalid archive"):
            prepare.baseline(self.directory, "0.81.0", sha)
        fetch.side_effect = [json.dumps(meta)]
        with self.assertRaisesRegex(ValueError, "Unexpected baseline"):
            prepare.baseline(self.directory, "0.81.0", "0"*64)

    @patch.object(prepare, "fetch")
    def test_windows_checks_commit_and_installer(self, fetch):
        commit = "a"*40
        setup = b"MZtest"
        sha = prepare.digest(setup)
        fetch.return_value = setup
        with patch.object(prepare, "WEB", self.directory):
            worker = self.directory / "portal-worker.mjs"
            worker.write_text(f"const builds=[['0.87.0', '{commit}']]")
            for ref, checksum in ((commit, ""), ("b"*40, sha), ("", sha)):
                with self.assertRaises(ValueError):
                    prepare.check_windows("0.87.0", ref, checksum)
            fetch.assert_not_called()
            prepare.check_windows("0.87.0", commit, sha)
            fetch.return_value = b"MZtampered"
            with self.assertRaisesRegex(ValueError, "Invalid Windows setup"):
                prepare.check_windows("0.87.0", commit, sha)


if __name__ == "__main__":
    unittest.main()
