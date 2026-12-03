# WordHunt

A four-week Python project to solve and generate 4 × 4 word puzzles. **Week 1** implements dictionary loading, a trie and grid movement. Board search, scoring, the menu and generation are still ahead.

[Final PRD](<PRD WordHunt — 4x4 Word Hunt Solver & Board Generator.md>) · [Mentor PDF](<PRD WordHunt — 4x4 Word Hunt Solver & Board Generator.pdf>)

## Start here

Open a terminal in this folder. Python 3 is the only requirement. Both dictionaries are included, so the demo and tests run offline.

```powershell
python main.py --demo
python main.py
python -m unittest -v
```

The first command uses four words. The second uses the full dictionary. The third checks the results against the rules. If Windows recognises `py` instead of `python`, use `py` in these commands.

## 1. Load and clean the words

Follow [wordlist.py](wordlist.py) from the top of `load_dictionary`.

1. Read the original bytes and calculate SHA-256, a fingerprint of the file. For the default dictionary, compare it with the PRD before using the words. Git keeps the original line endings so Windows checkouts retain the same fingerprint.
2. Decode UTF-8 and read one line at a time. Trim outside whitespace with `strip()`. Skip blank lines.
3. Require both `isascii()` and `isalpha()`. Together they allow only A–Z and a–z. Drop entries such as `can't`, `café` and `ice cream`.
4. Convert to lowercase and keep lengths 3 through 16. A board has only 16 tiles and a word cannot reuse a tile.
5. Keep unique spellings in a set. Count each rejected line under its first reason. Return the set, counts and fingerprint. The file stays unchanged.

Try saving these five lines as a UTF-8 file named `practice.txt` and run `python main.py --dictionary practice.txt`.

```text
  CAT
cat
an
c-at
CATS
```

Predict the counts first. The first line becomes `cat`, the second is a duplicate, the third is short and the fourth contains a hyphen. The last becomes `cats`. **2 accepted + 3 excluded = 5 lines.**

### Default dictionary cleaning log

| Input lines | Blank | Invalid | Under 3 | Over 16 | Duplicate | Accepted |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 172,823 | 0 | 0 | 96 | 2,329 | 0 | 170,398 |

[ENABLE1 source](https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt) · [Release notice and credits](data/NOTICE.txt)

SHA-256 of the original bytes is `3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89`. Keep this file unchanged. If a custom file fails to load, correct its path or encoding and rerun the command.

## 2. Build the trie and follow a word

A trie is a tree of shared word beginnings. In [trie.py](trie.py), each node has a `children` dictionary mapping letters to nodes and an `is_word` flag. For each spelling, start at the root, reuse or create one child per letter, then mark the last node. The demo produces this tree. A star marks a complete word.

```text
root
├── c ── a ─┬── c*        CAC
│           └── t* ── s*  CAT, CATS
└── s ── a ──── t*        SAT
```

Run `python main.py --demo --trace cats`. At `ca`, there are two possible next letters. At `cat`, the word is complete and the next letter can be `s`. A future solver should record CAT and keep looking.

Now run `python main.py --demo --trace car`. There is no `r` child under `ca`, so `find_node` returns `None`. A board search can stop exploring that path immediately.

## 3. Check which tiles touch

In [solver.py](solver.py), `neighbours(row, col)` scans the three rows and three columns around a tile. Skip the tile itself and any position outside 0–3. This includes diagonals without wrapping across edges.

Python counts from 0. The PRD's top-left tile (1, 1) is (0, 0) in code. Its neighbours are (0, 1), (1, 0) and (1, 1). An interior tile has all eight surrounding positions. An edge away from a corner loses three positions, leaving five.

```text
3 5 5 3
5 8 8 5
5 8 8 5
3 5 5 3
```

Run `python -m unittest tests.test_solver -v`. Read [the tests](tests/test_solver.py) to see how they compare the exact corner list and check all 16 tiles for counts, bounds, row order, duplicates and distance.

## Week 2 preview

On the PRD board, the diagonal spells CATS. CAC is also in the demo dictionary, but would reuse the only C. Try `python main.py --demo --trace cac` to see why a dictionary match alone cannot prove a board path exists. Week 2 will combine the trie and neighbours with a record of tiles already used on each path.
