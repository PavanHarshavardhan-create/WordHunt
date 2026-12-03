import hashlib
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from wordlist import ENABLE1_SHA256, load_dictionary


class DictionaryTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "words.txt"

    def test_cleaning_counts_each_line_once(self):
        lines = [" CAT ", "cat", "", "a!", "café", "Key", "a b", "ab", "x" * 16, "x" * 17]
        data = "\r\n".join(lines).encode("utf-8-sig")
        self.path.write_bytes(data)

        words, counts, fingerprint = load_dictionary(self.path)

        self.assertEqual(words, {"cat", "x" * 16})
        self.assertEqual(counts, {
            "lines": 10, "blank": 1, "invalid": 4, "short": 1,
            "long": 1, "duplicate": 1, "accepted": 2,
        })
        self.assertEqual(fingerprint, hashlib.sha256(data).hexdigest())

    def test_missing_file_and_directory(self):
        for path in (self.path, self.path.parent):
            with self.assertRaisesRegex(ValueError, "Cannot read dictionary"):
                load_dictionary(path)

    def test_bad_contents(self):
        for data, message in [(b"", "empty"), (b"\xff", "UTF-8"), (b"an\n42", "No usable")]:
            with self.subTest(data=data):
                self.path.write_bytes(data)
                with self.assertRaisesRegex(ValueError, message):
                    load_dictionary(self.path)

    def test_modified_default_is_rejected(self):
        # Pretend our temporary file is the default. Leave the real file alone.
        self.path.write_bytes(b"cat\n")
        with patch("wordlist.DEFAULT_DICTIONARY", self.path.resolve()):
            with self.assertRaisesRegex(ValueError, "default dictionary has changed"):
                load_dictionary(self.path)

    def test_enable1_matches_prd(self):
        words, counts, fingerprint = load_dictionary()
        self.assertEqual(fingerprint, ENABLE1_SHA256)
        self.assertEqual(len(words), 170_398)
        self.assertEqual(counts, {
            "lines": 172_823, "blank": 0, "invalid": 0, "short": 96,
            "long": 2_329, "duplicate": 0, "accepted": 170_398,
        })
