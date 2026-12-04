# WordHunt

## Play the web game

Run `python server.py` here and open [Word Hunt](http://127.0.0.1:8000) in a recent browser. No package installation or internet connection is needed. For a second player, open the same address in a separate browser profile. Use this server only for trusted demos.

Read the [presentation guide and judges’ Q&A](docs/Web-game-guide.md) for the rules, architecture, libraries, demo steps, tests and limitations.

## Original command-line project

An offline Python project for solving and generating 4 × 4 word puzzles. **Week 4** includes the tested menu, results report and mentor demo.

[Final PRD](<PRD WordHunt — 4x4 Word Hunt Solver & Board Generator.md>) · [Mentor PDF](<PRD WordHunt — 4x4 Word Hunt Solver & Board Generator.pdf>)

## Start here

Open a terminal in this folder. Python 3 is the only requirement. Both dictionaries are included, so the demo and tests run offline.

```powershell
python main.py --demo
python main.py
python -m unittest -v
```

The first command opens the menu with the four-word demo dictionary. The second starts with ENABLE1. Quit with **0** before running the next command. The third runs the tests. On Windows, you can also use `py`.

## Week 4 review

| Mentor material | Read online | Print |
| --- | --- | --- |
| Test results and limitations | [Report](docs/WordHunt_Results.md) | [One-page PDF](docs/WordHunt_Results.pdf) |
| Step-by-step live demo | [Presenter guide](docs/WordHunt_Demo.md) | [One-page PDF](docs/WordHunt_Demo.pdf) |

The menu accepts a board in one line or four rows. If you mistype row 2, 3 or 4, re-enter just that row. Press Enter on a blank line to cancel board entry. At the generation target prompt, type **M** to return to the menu.

### First-time-user check still to do

Start with `python main.py`. Give a new user the example board on paper and ask them to solve it, inspect a word path, generate a board with at least 20 words and return to the menu. Keep the presenter guide out of sight. Record which tasks they finish without help, where they hesitate and the exact prompt they find unclear. After any changes, repeat the check and rerun the tests.

### Data used during play

- A board is 16 lowercase letters in row order. Each tile supplies one letter, including Q.
- A match maps one spelling to its first path of touching tiles. Coordinates start at 0 in code and 1 on screen. Each tile can appear once per path.
- The score equals the word length. The summary shows the distinct word count, total points and all longest ties.
- Generation adds the requested minimum N and the number of boards tried. The menu shows the active dictionary and its cleaned size.

## Week 3 walkthrough

Run `python main.py`, choose **4 · Generate a board** and enter **20**. Use ENABLE1 for this example. If the menu shows the four-word demo, choose **3**, then **1**, to switch to ENABLE1 first.

### How the generator works

1. **Validate the target.** N is the minimum number of distinct words. Enter a whole number from 1 to the active dictionary's cleaned word count. Blank, zero, negative, fractional, nonnumeric and oversized entries trigger another prompt before any board is drawn. Type **M** to return to the menu.
2. **Draw a candidate.** In [generator.py](generator.py), `random_board()` chooses 16 letters independently with equal chances for A through Z. A letter can appear more than once.
3. **Solve and count.** Use the existing trie and `solve_board()`. Each key in `matches` is one spelling, so two paths for CAT contribute just one word.
4. **Accept or retry.** If `len(matches) >= target`, return the board, all matches and the current attempt number. Otherwise draw another board. One live run with N = 20 found 58 words on attempt 1. Results vary.
5. **Inspect the result.** The menu shows the target, attempts, dictionary, grid, scores and longest words. Type a listed word to see its path, or press Enter to return to the menu.

The loop uses `range(1, max_attempts + 1)`. Python excludes the upper bound, so a limit of 500 checks boards 1 through 500. After 500 misses the menu displays **No matching board found in 500 attempts**. Try a lower N, retry or type **M**. Reaching the limit does not prove that no suitable board exists.

### Test without relying on luck

Run `python -m unittest tests.test_generator tests.test_menu -v`. The tests replace the random draw with known boards while keeping the real solver. For the four-word dictionary and N = 2, an all-X board scores zero and the PRD board contains CAT and CATS.

| Candidate sequence | Limit | Expected outcome |
| --- | ---: | --- |
| PRD board, all X | 2 | Accept on attempt 1. Skip the second draw. |
| All X, PRD board | 2 | Accept on attempt 2. |
| All X twice | 2 | Show the limit message and offer another target. |
| 499 misses, PRD board | 500 | Accept on attempt 500. |
| 500 misses, PRD board next | 500 | Stop without drawing board 501. |

## Week 2 walkthrough

1. Run `python main.py --demo` and choose **2** for the PRD board. Expect **CATS (4), CAT (3), 2 words, 7 points**. CATS is the longest.
2. Type **CAT** and then **CATS** to see their numbered paths. Press Enter at the word prompt to return to the menu.
3. Choose **1** to enter 16 letters or four rows of four. Try `CAXXXATXXXXSXXXX`. Both A tiles now work, but each spelling still scores once.
4. Choose **3** to load ENABLE1, the demo or a local UTF-8 file. Option **2** keeps the active dictionary. With ENABLE1 the same PRD board gives 4 words and 14 points. CATS and TAXA tie for longest.

### Backtracking on paper

Follow `visit` in [solver.py](solver.py). Each call tries one more tile. The shared list `path` contains only tiles used on the current route. The coordinates below start at 1, as in the menu.

```text
    1 2 3 4
1   C A X X
2   X A X X
3   X X T X
4   X X X S
```

| Step | Current letters | What happens |
| --- | --- | --- |
| 1 | C | Start at (1,1). Add the tile with `path.append(tile)`. |
| 2 | CA | Try (1,2) first. T at (3,3) is two rows away. The only C is already in the path, so CAC also fails. |
| 3 | C | Undo the last step with `path.pop()`. C stays in the path. Resume checking its other neighbours. |
| 4 | CA → CAT | Try A at (2,2), then T at (3,3). The trie marks CAT as complete. Save `path.copy()` so later changes cannot erase the answer. |
| 5 | CATS | T has an S child in the trie. Step to (4,4) and save a second path for CATS. |
| 6 | CAT → CA → C → empty | Remove each last tile as its search finishes. Other routes may reuse released tiles. Repeat from every starting square. |

**Backtracking** means undoing the last choice and trying another. **Prefix pruning** means stopping when the trie has no matching next letter. The board-local `finished` set also skips a branch once it cannot add any new spellings. One failed route alone does not rule out another route through the same letters.

The solver keeps the first path for each spelling in a dictionary. [scoring.py](scoring.py) sorts those spellings by descending length and then alphabetically. It adds their lengths and lists every longest tie. With no matches, the count and score are zero.

Run `python -m unittest tests.test_boards tests.test_menu -v` to check the Week 2 cases. Try tracing SAT by hand. S cannot reach either A in one move.

## Week 1 walkthrough

Use `python main.py --trace cats` for the full cleaning log, trie lookup and neighbour counts. Add `--demo` to use the small dictionary.

## 1. Load and clean the words

Follow [wordlist.py](wordlist.py) from the top of `load_dictionary`.

1. Read the original bytes and calculate SHA-256, a fingerprint of the file. For the default dictionary, compare it with the PRD before using the words. Git keeps the original line endings so Windows checkouts retain the same fingerprint.
2. Decode UTF-8 and read one line at a time. Trim outside whitespace with `strip()`. Skip blank lines.
3. Require both `isascii()` and `isalpha()`. Together they allow only A–Z and a–z. Drop entries such as `can't`, `café` and `ice cream`.
4. Convert to lowercase and keep lengths 3 through 16. A board has only 16 tiles and a word cannot reuse a tile.
5. Keep unique spellings in a set. Count each rejected line under its first reason. Return the set, counts and fingerprint. The file stays unchanged.

Try saving these five lines as a UTF-8 file named `practice.txt` and run `python main.py --dictionary practice.txt --trace cats`.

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

Run `python main.py --demo --trace cats`. At `ca`, there are two possible next letters. At `cat`, the word is complete and the next letter can be `s`.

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
