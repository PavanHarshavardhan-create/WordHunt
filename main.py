"""Run the offline Week 1 dictionary and grid walkthrough."""

import argparse
from pathlib import Path

from solver import BOARD_SIZE, neighbours
from trie import build_trie, find_node
from wordlist import DEFAULT_DICTIONARY, load_dictionary

DEMO = DEFAULT_DICTIONARY.with_name("demo.txt")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--demo", action="store_true", help="Use the four-word demo.")
    source.add_argument("--dictionary", type=Path, default=DEFAULT_DICTIONARY)
    parser.add_argument("--trace", default="cats", help="Follow these letters in the trie.")
    args = parser.parse_args()
    if not (args.trace.isascii() and args.trace.isalpha()):
        parser.error("--trace must contain only letters A-Z.")

    path = DEMO if args.demo else args.dictionary
    try:
        words, counts, fingerprint = load_dictionary(path)
    except ValueError as error:
        parser.error(f"{error} Retry with --dictionary FILE or --demo.")

    print(f"1. Dictionary: {path.name}")
    print(f"SHA-256: {fingerprint}")
    for reason, count in counts.items():
        print(f"  {reason}: {count:,}")

    print("\n2. Trie lookup (dictionary only)")
    root = build_trie(words)
    prefix = ""
    for letter in args.trace.lower():
        prefix += letter
        node = find_node(root, prefix)
        if node is None:
            print(f"  {prefix}: absent, stop here")
            break
        status = "complete word" if node.is_word else "prefix only"
        next_letters = ", ".join(sorted(node.children)) or "none"
        print(f"  {prefix}: {status} | next letters: {next_letters}")

    print("\n3. Number of neighbours at each tile")
    for row in range(BOARD_SIZE):
        print(*(len(neighbours(row, col)) for col in range(BOARD_SIZE)))


if __name__ == "__main__":
    main()
