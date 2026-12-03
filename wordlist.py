"""Read a local WordHunt dictionary and explain which entries were kept."""

import hashlib
from io import StringIO
from pathlib import Path

DEFAULT_DICTIONARY = Path(__file__).resolve().parent / "data" / "enable1.txt"
ENABLE1_SHA256 = "3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89"


def load_dictionary(path=DEFAULT_DICTIONARY):
    """Return the unique lowercase words, cleaning counts and file fingerprint."""
    path = Path(path)
    try:
        data = path.read_bytes()
    except (OSError, ValueError) as error:
        raise ValueError(f"Cannot read dictionary '{path}': {error}") from error

    if not data:
        raise ValueError(f"Dictionary '{path}' is empty.")

    # Hash the original bytes so even a change of line endings is detectable.
    fingerprint = hashlib.sha256(data).hexdigest()
    if path.resolve() == DEFAULT_DICTIONARY and fingerprint != ENABLE1_SHA256:
        raise ValueError("The default dictionary has changed. Restore data/enable1.txt.")

    try:
        text = data.decode("utf-8-sig")  # Also accepts a UTF-8 byte order mark.
    except UnicodeDecodeError as error:
        raise ValueError(f"Save dictionary '{path}' as UTF-8 and try again.") from error

    words = set()
    counts = {
        "lines": 0,
        "blank": 0,
        "invalid": 0,
        "short": 0,
        "long": 0,
        "duplicate": 0,
        "accepted": 0,
    }

    # Read the decoded text like a file, accepting Windows and Unix line endings.
    for line in StringIO(text, newline=None):
        counts["lines"] += 1
        word = line.strip()
        if not word:
            counts["blank"] += 1
            continue
        if not (word.isascii() and word.isalpha()):
            counts["invalid"] += 1
            continue

        word = word.lower()
        if len(word) < 3:
            counts["short"] += 1
        elif len(word) > 16:
            counts["long"] += 1
        elif word in words:
            counts["duplicate"] += 1
        else:
            words.add(word)

    if not words:
        raise ValueError(f"No usable words in '{path}'. Use 3 to 16 letters A-Z per line.")

    counts["accepted"] = len(words)
    return words, counts, fingerprint
