import unittest

from solver import neighbours


class NeighbourTests(unittest.TestCase):
    def test_top_left_corner(self):
        self.assertEqual(neighbours(0, 0), [(0, 1), (1, 0), (1, 1)])

    def test_all_tiles(self):
        counts = [
            [3, 5, 5, 3],
            [5, 8, 8, 5],
            [5, 8, 8, 5],
            [3, 5, 5, 3],
        ]
        for row in range(4):
            for col in range(4):
                with self.subTest(row=row, col=col):
                    tiles = neighbours(row, col)
                    self.assertEqual(len(tiles), counts[row][col])
                    self.assertEqual(tiles, sorted(set(tiles)))
                    self.assertNotIn((row, col), tiles)
                    for r, c in tiles:
                        self.assertIn(r, range(4))
                        self.assertIn(c, range(4))
                        self.assertLessEqual(abs(r - row), 1)
                        self.assertLessEqual(abs(c - col), 1)

    def test_outside_board(self):
        for row, col in [(-1, 0), (0, -1), (4, 0), (0, 4)]:
            with self.assertRaises(ValueError):
                neighbours(row, col)
