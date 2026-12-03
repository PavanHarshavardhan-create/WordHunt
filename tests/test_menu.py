import unittest
from contextlib import redirect_stdout
from io import StringIO
from unittest.mock import patch

from main import DEMO, EXAMPLE, run_menu


class MenuTests(unittest.TestCase):
    def play(self, answers, dictionary=DEMO):
        output = StringIO()
        with patch("builtins.input", side_effect=answers), redirect_stdout(output):
            run_menu(dictionary)
        return output.getvalue()

    def test_example_and_path_selection(self):
        output = self.play(["2", "cac", "cats", "CAT", "", "0"])
        self.assertIn("demo.txt (4 words)", output)
        self.assertIn("CATS (4)\nCAT (3)", output)
        self.assertIn("Word count: 2 | Total score: 7\nLongest: CATS", output)
        self.assertIn("Choose a word from the results", output)
        self.assertIn("4S", output)
        self.assertIn("CATS | Follow the numbers from 1.", output)
        self.assertIn("(row, column) from 1", output)
        self.assertIn("(1,1) -> (2,2) -> (3,3) -> (4,4)", output)
        self.assertIn("(1,1) -> (2,2) -> (3,3)\n", output)

    def test_invalid_board_then_four_rows_then_empty_result(self):
        output = self.play(["1", "bad", "1", "caxx", "xaxx", "xxtx", "xxxs",
                            "", "1", "x" * 16, "0"])
        self.assertIn("Invalid board", output)
        self.assertIn("Choose 1 to try again.", output)
        self.assertIn("Total score: 7", output)
        self.assertIn("No valid words\nWord count: 0 | Total score: 0\nLongest: None", output)

    def test_retry_only_bad_row_and_keep_previous_rows(self):
        output = self.play(["1", "caxx", "xaxx", "xx!", "xx3x", "xxtx", "xxxs", "", "0"])
        self.assertEqual(output.count("Retry row 3"), 2)
        self.assertIn("Total score: 7", output)

    def test_cancel_partly_entered_board(self):
        output = self.play(["1", "caxx", "", "0"])
        self.assertNotIn("Total score:", output)
        self.assertEqual(output.count("1. Solve my board"), 2)

    def test_failed_dictionary_switch_identifies_active_dictionary(self):
        output = self.play(["3", "3", str(DEMO.parent), "2", "", "0"])
        self.assertIn("Still using Four-word demo | demo.txt (4 words)", output)
        self.assertIn("Total score: 7", output)

    def test_retry_dictionary_and_reuse_trie_for_two_boards(self):
        output = self.play(["2", "3", "2", "2", "", "2", "", "0"], DEMO.parent)
        self.assertIn("Choose 3 to load a dictionary first", output)
        self.assertEqual(output.count("Total score: 7"), 2)

    def test_invalid_targets_and_cancel_do_not_draw_boards(self):
        with patch("generator.random_board") as draw:
            output = self.play(["4", "", "0", "-1", "1.5", "abc", "5", "m", "0"])
        draw.assert_not_called()
        self.assertIn("positive whole number", output)
        self.assertIn("between 1 and 4", output)
        self.assertIn("For full ENABLE1, type M, then 3, then 1.", output)

    def test_limit_message_then_lower_target_and_inspect_path(self):
        boards = ["x" * 16, "x" * 16, EXAMPLE.lower()]
        with patch("main.MAX_ATTEMPTS", 2), patch("generator.random_board", side_effect=boards):
            output = self.play(["4", "2", "1", "cats", "", "0"])
        self.assertIn("No matching board found in 2 attempts", output)
        self.assertIn("Try a lower target", output)
        self.assertIn("Target N: 1 | Attempts: 1", output)
        self.assertIn("Word count: 2 | Total score: 7\nLongest: CATS", output)
        self.assertIn("(1,1) -> (2,2) -> (3,3) -> (4,4)", output)

    def test_default_limit_then_return_to_menu(self):
        with patch("generator.random_board", return_value="x" * 16) as draw:
            output = self.play(["4", "2", "M", "0"])
        self.assertEqual(draw.call_count, 500)
        self.assertIn("No matching board found in 500 attempts", output)
        self.assertNotIn("Total score:", output)
