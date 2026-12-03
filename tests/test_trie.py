import unittest

from trie import build_trie, find_node


class TrieTests(unittest.TestCase):
    def setUp(self):
        self.root = build_trie(["cat", "cats", "cac", "sat"])

    def test_shared_prefix(self):
        ca = find_node(self.root, "ca")
        self.assertFalse(ca.is_word)
        self.assertEqual(set(ca.children), {"t", "c"})

    def test_complete_word_can_continue(self):
        cat = find_node(self.root, "cat")
        self.assertTrue(cat.is_word)
        self.assertTrue(cat.children["s"].is_word)
        self.assertTrue(find_node(self.root, "cac").is_word)
        self.assertTrue(find_node(self.root, "sat").is_word)

    def test_absent_prefix(self):
        self.assertIsNone(find_node(self.root, "car"))
        self.assertIsNone(find_node(self.root, "z"))

    def test_empty_prefix(self):
        self.assertIs(find_node(self.root, ""), self.root)
        self.assertFalse(self.root.is_word)
