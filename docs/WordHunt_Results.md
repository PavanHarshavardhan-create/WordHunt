# WordHunt results report

**3 December 2026 · Reddy Pavan Harshavardhan · Solo project**

> **40 of 40 tests passed** on Windows with Python 3.14.7. The offline prototype solved entered boards and generated a board meeting the requested minimum.

## What was checked

The original 37 tests passed before the menu review. Three new tests cover correcting a row, cancelling a partial board and keeping the active dictionary after a file error. Repeat the full suite from the project folder with `python -m unittest -v`.

| Check | Observed result |
| --- | --- |
| Dictionary | ENABLE1 matched the PRD fingerprint. Of 172,823 entries, 96 were too short and 2,329 too long. 170,398 distinct words remained. |
| Solver and scoring | Exact word sets, scores and legal paths passed on seven hand-checked boards. Cases included duplicate routes, longest ties, no matches, a single Q and a 16-tile path. |
| Generator | Fixed boards succeeded on attempts 1, 2 and 500. After 500 misses there was no draw 501. Invalid targets used no attempts. |
| Menu | A scripted rehearsal corrected row 2, inspected CAT and CATS, changed dictionaries and retried an invalid target. The prompts now label points, path coordinates and the four-word demo. |

## Rehearsal results

On the PRD board, the four-word dictionary returned **CAT and CATS for 7 points**. A second board allowed two paths per word and still scored 7. On the original board, ENABLE1 returned **4 words for 14 points**. CATS and TAXA tied for longest.

With ENABLE1 and **N = 20**, the first random board yielded **42 words for 157 points**. GRIFFIN and GRIFFON tied at 7 letters. To verify the result, solve `ZNONRFIQGFJTIRAU` with ENABLE1.

## Limits and remaining review

One random run cannot establish a typical success rate. Word count depends on the dictionary and does not measure difficulty. Reaching 500 attempts leaves open whether a suitable board exists.

**First-time-user observation is pending.** The menu review used scripted inputs. A new user still needs to try both flows without instructions and report unclear prompts.
