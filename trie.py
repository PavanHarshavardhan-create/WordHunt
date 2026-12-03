"""Store cleaned words in a tree of shared prefixes."""


class TrieNode:
    """One position in the tree. The root represents the empty prefix."""

    def __init__(self):
        self.children = {}  # Maps each next letter to another TrieNode.
        self.is_word = False


def build_trie(words):
    """Build a trie from cleaned lowercase words and return its root."""
    root = TrieNode()
    for word in words:
        node = root
        for letter in word:
            if letter not in node.children:
                node.children[letter] = TrieNode()
            node = node.children[letter]
        # A word can end here even if it continues into another word.
        node.is_word = True
    return root


def find_node(root, prefix):
    """Follow a lowercase prefix. Return its node, or None if it is absent."""
    node = root
    for letter in prefix:
        if letter not in node.children:
            return None
        node = node.children[letter]
    return node
