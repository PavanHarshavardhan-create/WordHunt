"""Solve or generate WordHunt boards offline, or trace a dictionary word."""

import argparse
from pathlib import Path

from generator import MAX_ATTEMPTS, generate_board, parse_target
from scoring import score_words
from solver import BOARD_SIZE, neighbours, parse_board, solve_board
from trie import build_trie, find_node
from wordlist import DEFAULT_DICTIONARY, load_dictionary

DEMO = DEFAULT_DICTIONARY.with_name("demo.txt")
EXAMPLE = "CAXXXAXXXXTXXXXS"


def show_grid(board, path=()):
    steps = {tile: step for step, tile in enumerate(path, start=1)}
    for row in range(BOARD_SIZE):
        cells = []
        for col in range(BOARD_SIZE):
            letter = board[row * BOARD_SIZE + col].upper()
            step = steps.get((row, col), "")
            cells.append(f"{step}{letter}".rjust(3))
        print(" ".join(cells))


def show_results(board, matches, label):
    ranked, total, longest = score_words(matches)
    print(f"\nDictionary: {label}")
    show_grid(board)
    if ranked:
        print("Words (points)")
    for word, score in ranked:
        print(f"{word.upper()} ({score})")
    if not ranked:
        print("No valid words")
    print(f"Word count: {len(ranked)} | Total score: {total}")
    print("Longest:", ", ".join(longest).upper() or "None")

    while matches:
        word = input("Type a listed word for its path, or press Enter for the main menu: ").strip()
        if not word:
            return
        if not word.isascii() or word.lower() not in matches:
            print("Choose a word from the results above.")
            continue
        path = matches[word.lower()]
        print(f"{word.upper()} | Follow the numbers from 1.")
        show_grid(board, path)
        # Python indices start at 0. Players count rows and columns from 1.
        print("(row, column) from 1:", " -> ".join(f"({r+1},{c+1})" for r, c in path))


def read_board():
    print("Enter letters A-Z from left to right, starting with the top row.")
    print("Use no spaces. Press Enter on a blank line to return to the main menu.")
    first = input("Whole board (16 letters) or row 1 (4 letters): ").strip()
    if not first:
        return None
    if len(first) == BOARD_SIZE * BOARD_SIZE:
        return parse_board(first)
    if len(first) != BOARD_SIZE or not (first.isascii() and first.isalpha()):
        raise ValueError("Enter 16 letters A-Z for the board or 4 for row 1.")
    rows = [first]
    while len(rows) < BOARD_SIZE:
        number = len(rows) + 1
        row = input(f"Row {number} (4 letters): ").strip()
        if not row:
            return None
        if len(row) != BOARD_SIZE or not (row.isascii() and row.isalpha()):
            print(f"Retry row {number} with exactly 4 letters A-Z.")
            continue
        rows.append(row)
    return parse_board(rows)


def choose_dictionary():
    print("1. Full ENABLE1   2. Four-word demo   3. Local UTF-8 file   0. Back")
    choice = input("Dictionary choice: ").strip()
    if choice == "1":
        return DEFAULT_DICTIONARY
    if choice == "2":
        return DEMO
    if choice == "3":
        name = input("Path to a UTF-8 file with one word per line (blank to cancel): ").strip().strip('"')
        return Path(name) if name else None
    if choice != "0":
        print("Choose 1, 2, 3 or 0.")
    return None


def generate_from_menu(root, dictionary_size, label):
    print(f"Find at least N different words in up to {MAX_ATTEMPTS} attempts.")
    while True:
        text = input(f"Minimum words N (1-{dictionary_size}, M for menu): ")
        if text.strip().lower() == "m":
            return
        try:
            target = parse_target(text, dictionary_size)
        except ValueError as error:
            print(error)
            continue

        result = generate_board(root, target, dictionary_size, MAX_ATTEMPTS)
        if result is None:
            print(f"No matching board found in {MAX_ATTEMPTS} attempts")
            print("Try a lower target or M for the menu." if target > 1
                  else "Try again or enter M for the menu.")
            continue

        board, matches, attempts = result
        print(f"Target N: {target} | Attempts: {attempts}")
        show_results(board, matches, label)
        return


def run_menu(path):
    root = None
    label = "None selected"
    while True:
        if path is not None:
            try:
                words, counts, _ = load_dictionary(path)
            except ValueError as error:
                print(error)
                if root is not None:
                    print(f"Still using {label}.")
                print("Choose 3 to try another dictionary.")
            else:
                root = build_trie(words)
                label = f"{path.name} ({counts['accepted']:,} words)"
                using_demo = path.resolve() == DEMO
                if using_demo:
                    label = f"Four-word demo | {label}"
            path = None  # Reuse this trie until the dictionary changes.

        print(f"\nWordHunt | Dictionary: {label}")
        print("1. Solve my board")
        print("2. Solve the example board with the current dictionary")
        print("3. Change dictionary")
        print("4. Generate a board")
        print("0. Quit")
        choice = input("Choose 1, 2, 3, 4 or 0: ").strip()
        if choice == "0":
            return
        if choice == "3":
            path = choose_dictionary()
        elif choice in ("1", "2", "4"):
            if root is None:
                print("Choose 3 to load a dictionary first.")
                continue
            if choice == "4":
                if using_demo:
                    print("Demo words are rare on random boards. For full ENABLE1, type M, then 3, then 1.")
                generate_from_menu(root, counts["accepted"], label)
                continue
            try:
                board = read_board() if choice == "1" else parse_board(EXAMPLE)
            except ValueError as error:
                print(f"Invalid board: {error} Choose 1 to try again.")
                continue
            if board is not None:
                show_results(board, solve_board(board, root), label)
        else:
            print("Unknown menu choice.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--demo", action="store_true", help="Use the four-word demo.")
    source.add_argument("--dictionary", type=Path, default=DEFAULT_DICTIONARY)
    parser.add_argument("--trace", help="Run the Week 1 dictionary and grid walkthrough.")
    args = parser.parse_args()
    path = DEMO if args.demo else args.dictionary
    if args.trace is None:
        try:
            run_menu(path)
        except (EOFError, KeyboardInterrupt):
            print("\nGoodbye.")
        return

    if not (args.trace.isascii() and args.trace.isalpha()):
        parser.error("--trace must contain only letters A-Z.")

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
