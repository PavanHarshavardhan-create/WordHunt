# WordHunt
## 4 × 4 word hunt solver and board generator

**Product requirements document · v1.1 · Final for mentor review**

Reddy Pavan Harshavardhan · Solo project · CR-2 · Problem Statement 6 · Four weeks

### What the product should do

A player enters a board to find every distinct word in the selected dictionary that can be traced on the grid. A puzzle designer can instead request a board with at least N distinct words. Both users can inspect how a word is spelled and how it contributes to the score.

### College project scope

| Priority | Deliverable |
| --- | --- |
| Core functionality | Load a local word file, solve a 4 × 4 board, score the results and generate a board for a user-entered target N. |
| Submission requirements | Provide a simple offline menu, clear errors, a default dictionary of at least 10,000 cleaned words and automated tests. |
| Demo enhancement | Let the user select a result and see one numbered path. Include a small board with answers that can be verified by hand. |
| Optional work | Add a seed, save results or compare search and generation methods after the core tests pass. |

### Game rules adopted for this submission

- Move one square horizontally, vertically or diagonally. Edges do not wrap. A square can be used once per word and reused for other words.
- Each tile represents one letter. Q does not supply a U. Count words of 3 to 16 letters, ignoring case.
- Award one point per letter. Count each spelling once, even if it has several paths.

The movement, minimum length and scoring rules are student design choices for mentor review. The assessment checklist follows the four criteria in the project brief as recorded in the original PRD.

---

## 1 · User flows and results

### Solve a board

1. Load the default dictionary or choose a local text file. Show its name and cleaned word count. Label the four-word demo dictionary clearly.
2. Choose **Solve my board**. Enter a 16-letter string or four rows of four letters. Read left to right, top to bottom. Trim outer whitespace and accept uppercase or lowercase ASCII letters.
3. Display the grid and results. Select a word to see its numbered path, then return to the results or main menu. The main menu also offers **Generate a board** and **Quit**.

### Results for both modes

| Output | Required behaviour |
| --- | --- |
| Word list | Show every distinct match and its score. Sort by descending score, then alphabetically for ties. |
| Summary | Show the dictionary, distinct word count, sum of scores and all words tied for longest in alphabetical order. |
| Empty result | Show “No valid words,” count 0, score 0 and “None” for longest. Keep the board visible. |
| Word path | Number the selected tiles from 1 in reading order along the path. Also list the row and column of each step, starting at 1. |

### Generate a board

Ask for a positive whole number N no greater than the cleaned dictionary size. Draw 16 letters independently and uniformly from A to Z. Solve each candidate and return the first with at least N distinct matches. Show N, the full results and attempts used, including the successful attempt.

**Attempt limit.** Use 500 by default. Check the last candidate before stopping. If none qualifies, display “No matching board found in 500 attempts” with the actual limit, then offer a lower target or a return to the menu. An exhausted search does not prove the target is impossible.

---

## 2 · Word path demo

**Demo dictionary** contains only CAT, CATS, CAC and SAT. Enter the board as `CAXXXAXXXXTXXXXS` or use the four rows below. The numbers show the order of steps for CATS.

```text
Input board           Selected path for CATS

C A X X               1C  A  X  X
X A X X                X 2A  X  X
X X T X                X  X 3T  X
X X X S                X  X  X 4S
```

### Expected results

| Word | Score | One valid path using (row, column) |
| --- | --- | --- |
| CATS | 4 | (1,1) → (2,2) → (3,3) → (4,4) |
| CAT | 3 | (1,1) → (2,2) → (3,3) |

**2 distinct words · 7 total points · Longest word CATS**

### What the mentor can verify

- The A at (1,2) cannot reach T at (3,3) in one step. Only the diagonal A at (2,2) completes CAT and CATS.
- CAC would reuse the only C. SAT would require a jump from S to A. Neither appears in the results.
- To test duplicate paths, swap T at (3,3) with X at (2,3), then swap S at (4,4) with X at (3,4). Both A tiles now work. CAT and CATS each have two paths. The count and total stay the same.

Finish by switching to the default dictionary. Invite the mentor to choose N and check the returned word count and attempts, or the limit message.

---

## 3 · Dictionary and data

### Default English word list

Use the [ENABLE1 text file](https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt) as the local default. The [ENABLE release notice reproduced in SCOWL](https://sources.debian.org/src/scowl/2018.04.16-1/Copyright/) identifies the master list as public domain. Preserve the source and notice with the project.

**Snapshot identifier** · SHA-256 of the original file bytes

`3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89`

| Snapshot check | Count |
| --- | --- |
| Input lines | 172,823 |
| Under 3 letters / over 16 letters | 96 / 2,329 |
| Other exclusions or duplicates | 0 |
| Distinct accepted words | 170,398 |

### Cleaning and errors

Read UTF-8, one word per line. Trim surrounding whitespace, skip blanks, reject anything outside A–Z or a–z, convert to lowercase, enforce the length limits and remove duplicates. Log each exclusion once in the README. A smaller custom dictionary is allowed.

For a missing, unreadable, invalidly encoded or empty file, including one with no usable entries, explain the problem and offer another file or the menu. Never silently switch dictionaries. Some accepted words may be unfamiliar.

### Records used by the program

| Record | Fields and constraints |
| --- | --- |
| Board | 16 lowercase letters in row order. Use a unique board ID if saved. |
| Match | Unique spelling, integer score and one ordered list of tile coordinates. |
| Generation result | Board, dictionary ID, target, word count, total score and attempts. Save the seed if supplied. |

---

## 4 · Implementation and assessment

### How the solver works

Use Python 3 and its standard library. Build a trie once per dictionary. A trie stores shared word beginnings together and marks where each complete word ends.

Start a depth-first search at each tile. Stop a branch when the next letter is absent from the trie. Mark each tile on the current path, record a complete word and keep searching for longer words. Unmark the tile when returning so other paths can use it.

Keep one copy of the first path per spelling. Visit starting tiles and neighbours in row order for repeatable results. Reuse the same solver and scoring functions for typed and generated boards.

### Acceptance checklist

| Criterion | Evidence required for the demo |
| --- | --- |
| Working functionality | Compare exact word sets on at least five hand-checked boards with small dictionaries. Include the demo, duplicate paths, tied longest words, no matches and a Q tile. Verify each path spells its word, uses touching tiles and never repeats a tile. |
| Error handling | Reject wrong row lengths, digits and symbols. Reject blank, zero, negative, fractional, nonnumeric or oversized targets before generating. Test dictionary failures and retry without a crash. |
| Simple, usable interface | Ask a first-time user to solve a board, inspect a path, generate a board and return to the menu without a manual. Record any prompt they find unclear. |
| Inputs and outputs | Check case conversion, grid order, dictionary label, sorting, counts, scores and longest ties. Verify the target and attempt count on generated boards. |

### Test the generator without relying on luck

Supply a fixed sequence of boards in a unit test. With the demo dictionary, N = 2 and a limit of 2, try an all-X board followed by the demo board. Expect success on attempt 2. Reverse the order for success on attempt 1. Two all-X boards must produce the limit message and no accepted board.

---

## 5 · Four-week delivery plan

| Week | Build and verify |
| --- | --- |
| 1 · Data and rules | Set up the repository. Clean and fingerprint the dictionary. Build the trie. Test that corners, other edge tiles and interior tiles have 3, 5 and 8 neighbours respectively. |
| 2 · Solver | Implement backtracking, scoring and the menu. Compare results with hand-checked boards. Trace CAT and CATS on paper and in the program. |
| 3 · Generator | Add target validation, the attempt limit and numbered paths. Run deterministic success and failure tests. |
| 4 · Review | Run the full test suite, observe a first-time user, fix confusing prompts and rehearse the mentor demo. Record results and limitations. |

### Submission package

- GitHub repository with `wordlist.py`, `solver.py`, `scoring.py`, `generator.py`, `main.py`, test fixtures and a `unittest` suite.
- Local default dictionary with source and release notice, a separate demo file and a README covering setup, rules, cleaning counts and data fields.
- A working offline prototype, a one- to two-page report of actual test results and a live demonstration of both user flows.

### Optional experiments

**Search efficiency.** Compare visited tiles and elapsed time with and without prefix pruning. Use the same small dictionary and maximum path length for both searches. Verify identical word sets before comparing speed.

**Board generation.** Compare uniform and English-frequency letter sampling over 100 runs per method at N = 20, 40 and 60. Report success rates and average attempts for successful runs separately. Record the attempt limit, seeds and frequency source.

### Scope limits

A high word count does not establish puzzle difficulty or guarantee particular words. Multiplayer, timers, online dictionaries, definitions, machine learning, other board sizes and mobile packaging are outside the four-week submission.
