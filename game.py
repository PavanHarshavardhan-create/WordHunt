"""Curated, non-overlapping puzzles for the web game."""

import random
from pathlib import Path

TOPICS = {}
for section in (
    Path(__file__).with_name("vocabulary.txt").read_text().strip().split("\n\n")
):
    topic, *lines = section.splitlines()
    TOPICS[topic] = dict(line.split(" ", 1) for line in lines)

SIZES = (4, 6, 9)
DIFFICULTIES = ("Easy", "Medium", "Hard")


def adjacent(a, b, n):
    return max(abs(a // n - b // n), abs(a % n - b % n)) == 1


def puzzle(n, topic, difficulty, seed, count=None, anchor=0):
    if type(n) is not int or n not in SIZES:
        raise ValueError(f"Board size must be one of {SIZES}.")
    if not isinstance(topic, str) or topic not in TOPICS:
        raise ValueError("Choose a known topic.")
    if not isinstance(difficulty, str) or difficulty not in DIFFICULTIES:
        raise ValueError(f"Difficulty must be one of {DIFFICULTIES}.")
    if type(anchor) is not int:
        raise ValueError("Anchor must be a whole number.")
    rng = random.Random(seed)
    grade = DIFFICULTIES.index(difficulty)
    limit = {4: 4, 6: 8, 9: 12}[n]
    if count is None:
        count = limit - (2 - grade) * (limit // 4)
    elif type(count) is not int or not 2 <= count <= limit:
        raise ValueError(f"Target count must be between 2 and {limit}.")
    pool = list(TOPICS[topic])
    # Two rotated anchors ensure all vocabulary appears across ten levels.
    chosen = [pool[anchor % 12], pool[(anchor + 6) % 12]]
    rest = [w for w in pool if w not in chosen]
    # On a small board, two long anchors can crowd out the remaining words.
    # Keep the first anchor and let the normal fit check choose the second.
    shortest = sorted(map(len, rest))[:count - 2]
    if sum(map(len, chosen)) + sum(shortest) > n * n:
        rest.append(chosen.pop())
    rng.shuffle(rest)
    while len(chosen) < count:
        for word in rest:
            cheapest = sorted(len(w) for w in rest if w != word)
            cost = sum(map(len, chosen)) + len(word)
            if cost + sum(cheapest[: count - len(chosen) - 1]) <= n * n:
                chosen.append(word)
                rest.remove(word)
                break
        else:
            raise ValueError("Targets do not fit")
    rng.shuffle(chosen)
    route = [
        r * n + c
        for r in range(n)
        for c in (range(n) if r % 2 == 0 else reversed(range(n)))
    ]
    # Reverse a prefix whose successor touches the old first tile.
    # This preserves adjacency and visits every tile exactly once.
    for _ in range(n * n * (grade + 1)):
        route.reverse()
        cuts = [j for j in range(2, len(route)) if adjacent(route[0], route[j], n)]
        j = rng.choice(cuts)
        route[:j] = reversed(route[:j])
    tiles = rng.choices("abcdefghijklmnopqrstuvwxyz", k=n * n)
    paths = {}
    gaps = [0] * (count + 1)
    for _ in range(n * n - sum(map(len, chosen))):
        gaps[rng.randrange(count + 1)] += 1
    offset = 0
    for i, word in enumerate(chosen):
        offset += gaps[i]
        path = route[offset : offset + len(word)]
        offset += len(word)
        paths[word] = path
        for cell, letter in zip(path, word):
            tiles[cell] = letter
    seconds = sum(map(len, chosen)) * (6 - grade) + n * n
    return dict(
        n=n,
        topic=topic,
        difficulty=difficulty,
        tiles=tiles,
        paths=paths,
        seconds=seconds,
    )


def match(board, found, path):
    n = board["n"]
    if (
        not isinstance(path, list)
        or not 3 <= len(path) <= 6
        or any(type(x) is not int or not 0 <= x < n * n for x in path)
        or len(set(path)) != len(path)
        or not all(adjacent(a, b, n) for a, b in zip(path, path[1:]))
    ):
        raise ValueError("Connect 3–6 different neighbouring letters.")
    word = "".join(board["tiles"][i] for i in path)
    if word not in board["paths"] or word in found:
        raise ValueError("Try another target word.")
    for other, reserved in board["paths"].items():
        if other != word and set(path).intersection(found.get(other, reserved)):
            raise ValueError(
                "That route uses another word’s tile. Try a different route."
            )
    return word


def schedule(level):
    if level < 10:
        return [0, 1]
    if level < 20:
        return [0, 0, 1]
    if level < 25:
        return [1, 1, 2]
    if level < 30:
        return [1, 1, 2, 2]
    return [2] * 4
