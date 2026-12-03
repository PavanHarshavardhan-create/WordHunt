"""Check the Week 2 results against small boards solved by hand."""

import unittest

from scoring import score_words
from solver import parse_board, solve_board
from trie import build_trie


class BoardInputTests(unittest.TestCase):
    def test_both_formats_keep_row_order_and_normalise_case(self):
        expected = "abcdefghijklmnop"
        self.assertEqual(parse_board("  AbCdEFgHIjKlMnOP  "), expected)
        self.assertEqual(parse_board([" ABCD", "efgh ", "IJKL", "mnop"]), expected)

    def test_invalid_input(self):
        for value in [
            "", "x" * 15, "x" * 17,
            "1234" * 4, "a-bc" * 4, "a bc" * 4, "café" * 4,
            ["abc", "defgh", "ijkl", "mnop"],  # 16 letters, wrong row lengths
            ["abcd", "efgh", "ijkl"],
        ]:
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    parse_board(value)


class BoardResultTests(unittest.TestCase):
    def check_board(self, rows, root, ranked, total, longest):
        matches = solve_board(parse_board(rows), root)
        self.assertEqual(set(matches), {word for word, score in ranked})
        self.assertEqual(score_words(matches), (ranked, total, longest))

        # Check the path directly against the input grid.
        for word, path in matches.items():
            self.assertEqual(len(path), len(word))
            self.assertEqual(len(set(path)), len(path))
            for step, (row, col) in enumerate(path):
                self.assertIn(row, range(4))
                self.assertIn(col, range(4))
                self.assertEqual(rows[row][col].lower(), word[step])
                if step > 0:
                    prev_row, prev_col = path[step - 1]
                    self.assertLessEqual(abs(row - prev_row), 1)
                    self.assertLessEqual(abs(col - prev_col), 1)
        return matches

    def test_prd_boards_share_one_trie(self):
        root = build_trie(["cat", "cats", "cac", "sat"])
        ranked = [("cats", 4), ("cat", 3)]

        # The first A is a dead end. Only the second A can reach T.
        rows = ["CAXX", "XAXX", "XXTX", "XXXS"]
        demo = self.check_board(rows, root, ranked, 7, ["cats"])
        self.assertEqual(demo["cat"], [(0, 0), (1, 1), (2, 2)])
        self.assertEqual(demo["cats"], demo["cat"] + [(3, 3)])

        # Both A tiles work here. Keep the first path in row order.
        rows = ["CAXX", "XATX", "XXXS", "XXXX"]
        duplicate = self.check_board(rows, root, ranked, 7, ["cats"])
        self.assertEqual(duplicate["cat"], [(0, 0), (0, 1), (1, 2)])
        self.assertEqual(duplicate["cats"], duplicate["cat"] + [(2, 3)])

    def test_only_a_later_path_can_extend_cat(self):
        rows = ["CATX", "XAXX", "XXTX", "XXXS"]
        root = build_trie(["cat", "cats"])
        matches = self.check_board(rows, root, [("cats", 4), ("cat", 3)], 7, ["cats"])
        self.assertEqual(matches["cat"], [(0, 0), (0, 1), (0, 2)])
        self.assertEqual(matches["cats"], [(0, 0), (1, 1), (2, 2), (3, 3)])

    def test_ties_and_reverse_paths(self):
        rows = ["XXXX", "XXXX", "XXXX", "STOP"]
        root = build_trie(["stop", "pot", "top", "pots"])
        ranked = [("pots", 4), ("stop", 4), ("pot", 3), ("top", 3)]
        self.check_board(rows, root, ranked, 14, ["pots", "stop"])

    def test_no_words_when_edges_would_have_to_wrap(self):
        rows = ["XXXC", "ATXX", "XXXX", "XXXX"]
        self.check_board(rows, build_trie(["cat"]), [], 0, [])

    def test_q_does_not_supply_a_u(self):
        rows = ["QATX", "XXXX", "XXXX", "XXXX"]
        root = build_trie(["qat", "quat"])
        self.check_board(rows, root, [("qat", 3)], 3, ["qat"])

    def test_word_can_use_all_sixteen_tiles(self):
        rows = ["ABCD", "HGFE", "IJKL", "PONM"]
        word = "abcdefghijklmnop"  # Synthetic entry that snakes across the rows.
        self.check_board(rows, build_trie([word]), [(word, 16)], 16, [word])
