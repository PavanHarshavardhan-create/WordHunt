"""Movement rules for the 4 x 4 WordHunt board."""

BOARD_SIZE = 4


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
