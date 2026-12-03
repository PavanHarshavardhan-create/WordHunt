# WordHunt mentor demo

**Reddy Pavan Harshavardhan · Presenter guide · About 5 minutes**

> **Start offline.** Open PowerShell in the project folder and run `python main.py --demo`. Check that the menu says **Four-word demo**. Press Enter after each choice.

## 1 · Solve the example

Choose **2**. The grid rows are `CAXX`, `XAXX`, `XXTX`, `XXXS`. Expect **CATS (4), CAT (3)**, 2 words and 7 points. The longest word is CATS.

## 2 · Explain the two A tiles

Type **CAT**, then **CATS**. Follow the numbered diagonal from (1,1) to (4,4). The first A, at (1,2), cannot reach T. The solver undoes that move and tries (2,2). It records CAT, then follows S because the trie allows a longer word. CAC would reuse C. SAT would jump a gap. Press Enter on a blank line to return.

## 3 · Enter a board and correct a mistake

Choose **1**. Enter `CAXX`, then `XA1X`. When asked to retry row 2, enter `XATX`, then `XXXS` and `XXXX`. Type **CATS**. Both A tiles work now, but each spelling scores once. Expect 7 points. Press Enter to return.

## 4 · Change the dictionary

Choose **3**, then **1** for ENABLE1. Check the count of **170,398 words**. Choose **2** again. The original example now gives 4 words and 14 points. CATS and TAXA tie for longest. Press Enter to return.

## 5 · Let a mentor choose the target

Choose **4**. Enter **0** to show validation, then invite a positive whole-number target N. Try **20**. Each attempt draws 16 letters and solves the board. Check that the distinct word count reaches N and the attempt count is 1 to 500. Type a listed word to inspect it, then press Enter.

If 500 draws miss, lower N or type **M** for the menu. To replay the rehearsal, choose **1** and enter `ZNONRFIQGFJTIRAU` with ENABLE1. Expect 42 words and 157 points. The next random draw may differ.

## 6 · Show the tests

Return to the menu and choose **0** to quit. Run `python -m unittest -v`. Expect **40 tests** and **OK**. The generator tests use fixed boards to check success on attempt 500 and failure after 500 misses.
