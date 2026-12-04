import unittest
from game import TOPICS, SIZES, DIFFICULTIES, puzzle, match, schedule
from server import new_player, action, level


class WebTests(unittest.TestCase):
    def setUp(self):
        self.players = {i: new_player(i, i) for i in ("a", "b")}
        self.now = 1000

    def call(self, op, user="a", **args):
        return action(self.players, user, dict(op=op, **args), self.now)

    def clear(self):
        g = self.players["a"]["game"]
        b = g["boards"][g["index"]]
        for w, path in b["paths"].items():
            self.now += 1
            self.call("trace", id=g["id"], index=g["index"], path=path)
        return g

    def test_all_solo_levels(self):
        all_words = set().union(*TOPICS.values())
        last = len(TOPICS) * 10
        with self.assertRaises(ValueError):
            self.call("solo", number=2, n=4)
        for n in SIZES:
            covered = set()
            for number in range(1, last + 1):
                self.call("solo", number=number, n=n)
                g = self.clear()
                self.assertEqual(g["status"], "complete")
                covered.update(g["words"])
                if number % 10 == 0:
                    self.assertEqual(g["boards"][0]["difficulty"], "Hard")
                self.call("leave", id=g["id"])
            self.assertEqual(covered, all_words)
            with self.assertRaises(ValueError):
                self.call("solo", number=last + 1, n=n)
        self.assertEqual(level(self.players["a"]), last * len(SIZES))

    def test_all_tasks_and_replay(self):
        for n, cap in zip(SIZES, (4, 8, 12)):
            for theme in range(len(TOPICS)):
                for grade, d in enumerate(DIFFICULTIES):
                    for variant in range(3):
                        args = dict(n=n, theme=theme, difficulty=d, variant=variant)
                        b = self.call("task", **args)["game"]
                        self.assertEqual(len(b["targets"]), cap * (2 + grade) // 4)
                        self.assertEqual(
                            b["end"] - b["start"],
                            n * n + (6 - grade) * sum(map(len, b["targets"])),
                        )
                        g = self.clear()
                        self.assertEqual(g["status"], "complete")
                        self.call("leave", id=g["id"])
        self.call("task", **args)
        self.clear()
        self.assertEqual(self.call("state")["players"]["a"]["points"], 540 * len(TOPICS))

    def test_custom_capacity(self):
        for topic in TOPICS:
            for n, cap in zip(SIZES, (4, 8, 12)):
                for anchor in range(12):
                    b = puzzle(n, topic, "Hard", anchor, cap, anchor)
                    found = {}
                    for w, path in b["paths"].items():
                        self.assertEqual(match(b, found, path), w)
                        found[w] = path

    def test_alternate_routes(self):
        board = dict(
            n=4,
            tiles=list("catxtopxtxxxxxxx"),
            paths=dict(cat=[0, 1, 2], top=[4, 5, 6]),
        )
        self.assertEqual(match(board, {}, [8, 5, 6]), "top")
        self.assertEqual(match(board, {"top": [8, 5, 6]}, [0, 1, 4]), "cat")
        for path in ([0, 1, 4], [0, 1, 0], [0, 1, 8], [-1, 1, 2], [False, 1, 2]):
            with self.assertRaises(ValueError):
                match(board, {}, path)

    def test_timeout(self):
        g = self.call("task", n=4, theme=0, difficulty="Easy", variant=0)["game"]
        self.now = g["end"]
        result = self.call("trace", id=g["id"], index=0, path=[])
        self.assertEqual(result["game"]["status"], "timeout")
        self.assertFalse(result["records"])

    def test_duel(self):
        self.call("queue")
        g = self.call("queue", "b")["game"]
        self.assertEqual(g["board"], self.call("state")["game"]["board"])
        for _ in range(g["rounds"]):
            self.clear()
        self.assertEqual(self.call("state", "b")["game"]["status"], "loss")
        self.assertEqual(self.call("state")["players"]["a"]["wins"], 1)
        self.assertEqual(
            [schedule(x) for x in (10, 20, 25, 30)],
            [[0, 0, 1], [1, 1, 2], [1, 1, 2, 2], [2] * 4],
        )

    def test_bot(self):
        self.call("bot")
        self.now += 15
        self.assertEqual(len(self.call("state")["game"]["opponent"]), 1)
        self.now += 1000
        self.assertEqual(self.call("state")["game"]["status"], "loss")

    def test_friend_privacy(self):
        self.call("add", friend="b")
        self.call("note", friend="b", value="private")
        with self.assertRaises(ValueError):
            self.call("chat", friend="b", value="Hi")
        self.call("add", "b", friend="a")
        self.call("chat", friend="b", value="Hi")
        result = self.call("state", "b")
        self.assertFalse(result["notes"])
        self.assertNotIn("token", result["players"]["a"])
        self.assertEqual(result["chat"]["a"], [["a", "Hi"]])
