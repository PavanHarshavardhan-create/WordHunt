"""Read a 4 x 4 board and search it for words in the dictionary trie."""

BOARD_SIZE = 4


def parse_board(value):
    """Accept 16 letters or four rows and return lowercase letters in row order."""
    if isinstance(value, str):
        letters = value.strip()
        if len(letters) != BOARD_SIZE * BOARD_SIZE:
            raise ValueError("Enter exactly 16 letters for the board.")
    else:
        if not isinstance(value, (list, tuple)) or len(value) != BOARD_SIZE:
            raise ValueError("Enter exactly 4 rows of 4 letters.")
        rows = []
        for number, row in enumerate(value, start=1):
            if not isinstance(row, str) or len(row.strip()) != BOARD_SIZE:
                raise ValueError(f"Row {number} must contain exactly 4 letters.")
            rows.append(row.strip())
        letters = "".join(rows)

    if not (letters.isascii() and letters.isalpha()):
        raise ValueError("Use only letters A-Z, with no spaces between tiles.")
    return letters.lower()


def neighbours(row, col):
    """List touching (row, col) pairs in row order. Both indices start at 0."""
    if not (0 <= row < BOARD_SIZE and 0 <= col < BOARD_SIZE):
        raise ValueError("Row and column must each be between 0 and 3.")

    touching = []
    # Scan the 3 x 3 area around the tile, including the diagonals.
    for next_row in range(row - 1, row + 2):
        for next_col in range(col - 1, col + 2):
            if next_row == row and next_col == col:
                continue
            if 0 <= next_row < BOARD_SIZE and 0 <= next_col < BOARD_SIZE:
                touching.append((next_row, next_col))
    return touching


def solve_board(board, root):
    """Map each word to its first path, using zero-based (row, col) pairs."""
    letters = parse_board(board)
    matches = {}
    path = []
    finished = set()

    def visit(row, col, node, prefix):
        tile = (row, col)
        if tile in path:
            return

        letter = letters[row * BOARD_SIZE + col]
        child = node.children.get(letter)
        if child is None or child in finished:
            return

        # Step onto the tile. Every tile in path is now unavailable.
        path.append(tile)
        word = prefix + letter
        if child.is_word and len(word) >= 3 and word not in matches:
            matches[word] = path.copy()

        # CAT may continue to CATS, even though CAT is already a word.
        if child.children:
            for next_row, next_col in neighbours(row, col):
                visit(next_row, next_col, child, word)

        # Backtrack. Remove this step so a different path can use the tile.
        path.pop()

        # Skip this prefix later only if no new words remain below it.
        # Keep this information local so the trie works on the next board.
        if all(
            next_letter not in letters or branch in finished
            for next_letter, branch in child.children.items()
        ):
            finished.add(child)

    for row in range(BOARD_SIZE):
        for col in range(BOARD_SIZE):
            visit(row, col, root, "")
    return matches
