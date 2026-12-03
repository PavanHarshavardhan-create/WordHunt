import unittest
from contextlib import redirect_stdout
from io import StringIO
from unittest.mock import patch

from main import DEMO, run_menu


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
        self.assertIn("(1,1) -> (2,2) -> (3,3) -> (4,4)", output)
        self.assertIn("(1,1) -> (2,2) -> (3,3)\n", output)

    def test_invalid_board_then_four_rows_then_empty_result(self):
        output = self.play(["1", "bad", "1", "caxx", "xaxx", "xxtx", "xxxs",
                            "", "1", "x" * 16, "0"])
        self.assertIn("Invalid board", output)
        self.assertIn("Total score: 7", output)
        self.assertIn("No valid words\nWord count: 0 | Total score: 0\nLongest: None", output)

    def test_retry_dictionary_and_reuse_trie_for_two_boards(self):
        output = self.play(["2", "3", "2", "2", "", "2", "", "0"], DEMO.parent)
        self.assertIn("Choose 3 to load a dictionary first", output)
        self.assertEqual(output.count("Total score: 7"), 2)
