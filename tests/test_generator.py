"""Supply fixed candidates so success and failure never depend on luck."""

import unittest
from unittest.mock import patch

from generator import generate_board, parse_target, random_board
from trie import build_trie


WORDS = ["cat", "cats", "cac", "sat"]
EMPTY = "x" * 16
DEMO = "caxxxaxxxxtxxxxs"
DUPLICATE_PATHS = "caxxxatxxxxsxxxx"


class TargetTests(unittest.TestCase):
    def test_accept_both_ends_of_range(self):
        self.assertEqual(parse_target(" 1 ", len(WORDS)), 1)
        self.assertEqual(parse_target("4", len(WORDS)), 4)

    def test_reject_invalid_targets(self):
        for text in ["", " ", "0", "-1", "1.5", "two", "5", "9" * 5000]:
            with self.subTest(text=text[:20]):
                with self.assertRaises(ValueError):
                    parse_target(text, len(WORDS))


class GeneratorTests(unittest.TestCase):
    def setUp(self):
        self.root = build_trie(WORDS)

    def test_random_board_format(self):
        self.assertRegex(random_board(), r"\A[a-z]{16}\Z")

    def test_first_matching_board_wins(self):
        for candidates, expected in [([DEMO, EMPTY], 1), ([EMPTY, DEMO], 2)]:
            with self.subTest(expected=expected):
                with patch("generator.random_board", side_effect=candidates) as draw:
                    result = generate_board(self.root, 2, len(WORDS), max_attempts=2)
                board, matches, attempt = result
                self.assertEqual(board, DEMO)
                self.assertEqual(set(matches), {"cat", "cats"})
                self.assertEqual(attempt, expected)
                self.assertEqual(draw.call_count, expected)

    def test_more_than_target_keeps_all_matches(self):
        with patch("generator.random_board", return_value=DEMO):
            _, matches, _ = generate_board(self.root, 1, len(WORDS))
        self.assertEqual(set(matches), {"cat", "cats"})
        self.assertEqual(matches["cats"], [(0, 0), (1, 1), (2, 2), (3, 3)])

    def test_duplicate_paths_do_not_reach_three_words(self):
        with patch("generator.random_board", return_value=DUPLICATE_PATHS):
            result = generate_board(self.root, 3, len(WORDS), max_attempts=1)
        self.assertIsNone(result)

    def test_two_misses_return_no_board(self):
        with patch("generator.random_board", side_effect=[EMPTY, EMPTY]) as draw:
            result = generate_board(self.root, 2, len(WORDS), max_attempts=2)
        self.assertIsNone(result)
        self.assertEqual(draw.call_count, 2)

    def test_attempt_500_can_still_succeed(self):
        candidates = [EMPTY] * 499 + [DEMO]
        with patch("generator.random_board", side_effect=candidates) as draw:
            board, _, attempt = generate_board(self.root, 2, len(WORDS))
        self.assertEqual(board, DEMO)
        self.assertEqual(attempt, 500)
        self.assertEqual(draw.call_count, 500)

    def test_default_limit_stops_before_attempt_501(self):
        candidates = [EMPTY] * 500 + [DEMO]
        with patch("generator.random_board", side_effect=candidates) as draw:
            result = generate_board(self.root, 2, len(WORDS))
        self.assertIsNone(result)
        self.assertEqual(draw.call_count, 500)

    def test_invalid_target_draws_no_boards(self):
        with patch("generator.random_board") as draw:
            for target in [0, -1, 1.5, len(WORDS) + 1]:
                with self.subTest(target=target):
                    with self.assertRaises(ValueError):
                        generate_board(self.root, target, len(WORDS))
            draw.assert_not_called()

    def test_invalid_attempt_limits_draw_no_boards(self):
        with patch("generator.random_board") as draw:
            for limit in [0, 501, 1.5]:
                with self.subTest(limit=limit):
                    with self.assertRaises(ValueError):
                        generate_board(self.root, 2, len(WORDS), max_attempts=limit)
            draw.assert_not_called()
