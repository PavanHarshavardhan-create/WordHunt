"""Find the first random board with enough distinct dictionary words."""

import random
from string import ascii_lowercase

from solver import BOARD_SIZE, solve_board

MAX_ATTEMPTS = 500


def parse_target(text, dictionary_size):
    """Convert menu input to a whole number within the dictionary's limits."""
    digits = text.strip()
    if not digits.isascii() or not digits.isdecimal():
        raise ValueError("Enter a positive whole number using digits 0-9.")
    # Bound the input before converting even a very long string to an int.
    digits = digits.lstrip("0")
    if not digits or len(digits) > len(str(dictionary_size)):
        raise ValueError(f"N must be between 1 and {dictionary_size}.")
    target = int(digits)
    if target > dictionary_size:
        raise ValueError(f"N must be between 1 and {dictionary_size}.")
    return target


def random_board():
    """Pick each tile independently. All 26 letters are equally likely."""
    return "".join(random.choice(ascii_lowercase) for _ in range(BOARD_SIZE ** 2))


def generate_board(root, target, dictionary_size, max_attempts=MAX_ATTEMPTS):
    """Return (board, matches, attempts used), or None if the limit is reached."""
    if type(target) is not int or not 1 <= target <= dictionary_size:
        raise ValueError(f"N must be a whole number between 1 and {dictionary_size}.")
    if type(max_attempts) is not int or not 1 <= max_attempts <= MAX_ATTEMPTS:
        raise ValueError(f"The attempt limit must be between 1 and {MAX_ATTEMPTS}.")

    # range excludes its upper bound, so +1 includes the final candidate.
    for attempt in range(1, max_attempts + 1):
        board = random_board()
        matches = solve_board(board, root)
        # Each key is a distinct spelling, even when several paths exist.
        if len(matches) >= target:
            return board, matches, attempt
    return None
