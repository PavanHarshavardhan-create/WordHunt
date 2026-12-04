# Word Hunt · Presentation and technical guide

## The pitch

“I built a word game that connects spelling to meaning. You trace a word, read its definition, then try a harder puzzle where the definition is your only clue. You can follow a solo course, practise against the clock or race a friend. My main engineering challenge was making sure that finding one word never makes the next one impossible.”

The intended users are learners who enjoy short puzzles and teachers running small group activities. The project demonstrates a learning loop. Improvement in vocabulary and willingness to pay still need to be measured.

## A three-minute live demo

Before presenting, run `python server.py` from the project root and visit [the dashboard](http://127.0.0.1:8000). Keep the terminal running. For a clean rehearsal, use `python server.py --db output/rehearsal.sqlite --port 8001` and visit port 8001. Keep the same hostname throughout. No internet or package installation is required for gameplay.

1. **First 20 seconds.** Read the pitch. Show the Solo journey banner and the three ways to play below it. Open the question-mark button to explain controls and the animation switch. Sound is optional.
2. **Next 50 seconds.** Choose Play level 1 on a new profile, or choose View map, select 4 × 4 and replay level 1. Drag RAIN and CUP. Click Hint if you forget a route. Show the newly unlocked level on the map, then open Discovered to show the two meanings.
3. **Next 40 seconds.** Open Tasks, choose Easy and Everyday Hunt 1. Trace the same two words on a different board. Show the timer, completion message and 10 points in Rankboard. Switch to Hard to explain recall from definitions.
4. **Next 40 seconds.** Have a partner ready in another browser profile. Open Multiplayer and choose Find a player on both screens. Compare the boards and watch the opponent’s words update. If presenting alone, choose the practice bot.
5. **Final 30 seconds.** Open Profile and hover over today’s activity square. Explain the difference between a replay, a player level and a ranking point.

### Rehearsal cheat sheet

Count rows from the top and columns from the left, both starting at 1. Each pair is (row, column). These routes were checked on Python 3.14.7. The engine uses Python’s seeded random functions, so check again after changing the generator, vocabulary order or Python version.

| Board | RAIN | CUP |
| --- | --- | --- |
| Solo 4 × 4 level 1 | (2,3) → (1,4) → (2,4) → (3,4) | (4,2) → (4,1) → (3,2) |
| Easy Everyday task 1 | (1,2) → (2,1) → (1,1) → (2,2) | (3,4) → (3,3) → (3,2) |

A drag submits on release. With taps, press Submit. Step back one tile to undo or choose Clear to restart. With a keyboard, press Tab to enter the board, move with arrow keys, select with Space and submit with Enter. Tab again to leave the board. On phones, swipe across the clues. Solo and custom hints number the route briefly. If time runs out, missed targets and definitions appear.

## What is in the product?

| Screen | What the player can do |
| --- | --- |
| Dashboard | Continue the 4 × 4 Solo journey or open View map to choose another size. Choose other modes, inspect progress, toggle sound and read the rules. |
| Solo journey | Preview 51 illustrated worlds, each with ten levels. The 4 × 4, 6 × 6 and 9 × 9 boards each have their own 510-level unlock sequence. |
| Tasks | Choose a board and difficulty, then search by world name or hunt number. Cards show target count, best result and completion state. |
| Create new | Choose topic, size, difficulty and exact target count. The server generates a fresh timed practice board. |
| Multiplayer | Queue for another player or choose a paced bot. Opponents see word totals and discovered words. |
| Friends | Search by name or ID, add each other, see presence and progress, exchange messages, keep private notes and invite each other to play. |
| Rankboard | Compare points, discoveries, completed tasks, times or opponents. Filter by world, country, region, friends or a specific task. |
| Discovered | Search unique collected words by spelling or theme and review their meanings. |
| Profile | Choose one of eight avatars, edit nickname, hobbies and location, and inspect 91 days of board completions. |

## What runs where?

The browser draws the interface. Python owns the rules and clock. SQLite stores players, active matches, messages and progress on the host computer.

| File or component | Responsibility |
| --- | --- |
| `web/index.html` | Loads the page shell, local stylesheets and scripts in order. |
| `web/app.js` | Navigation, dashboard, game setup, requests to the server, polling and optional sound. |
| `web/style.css` | Shared colors, fonts, navigation, controls and responsive layouts. |
| `web/friends.css`, `web/tasks.css`, `web/rankboard.css` | Screen-specific layouts, cards, filters and responsive states. |
| `web/journey.js`, `web/journey.css` | Solo map, level buttons, artwork selection and scrolling. |
| `web/board.js`, `web/board.css` | Tile input, timer, clues, hints and match results. |
| `web/community.js` | Friends, chat, collected words, rankings and profile. |
| `web/images/`, `web/mark.svg` | Local WebP illustrations and the Word Hunt logo. |
| `web/icons.js` | Local subset of Lucide icon shapes. |
| `vocabulary.txt` | 51 topics with 12 targets each. The current draft uses generic topic clues. |
| `game.py` | Board construction, neighbour checks, target validation and duel difficulty schedule. |
| `server.py` | HTTP, guest sessions, SQLite transactions, progression, scoring, social features and matches. |
| `tests/test_game.py`, `tests/browser.cjs` | Rule tests and an optional two-browser walkthrough. |

### Where to edit or look for a bug

Open the named file and use Ctrl+F to find the function or CSS selector. Change one thing, save and reload the page. Restart `python server.py` after editing Python or the vocabulary.

| What you see | Where to start |
| --- | --- |
| Wrong text, link or color on the dashboard | Look in `dashboard()` or `navigation()` in `web/app.js`. Shared colors are under `:root` in `web/style.css`. |
| Misplaced level or wrong picture | Edit `stops` or `scenes` in `web/journey.js`. Check both the wide and tall files in `web/images/`. |
| A level appears locked | Check the board size, then `soloCleared()` in `web/journey.js`. In `server.py`, `action()` checks the previous level's record for that size. |
| A tile is skipped or a word is rejected | Follow `pick()` and `submitPath()` in `web/board.js`. The `trace` request reaches `action()` in `server.py`, then `match()` in `game.py`. |
| Wrong ranking or missing chat | Start with `ranking()` or `social()` in `web/community.js`. Compare the displayed values with the data returned by `view()` in `server.py`. |

If a button does nothing, press F12 in Edge, open **Console** and repeat the action. Click the first error's file and line number. For a failed save or move, open **Network**, select the relevant `api` request and compare **Payload** with **Response**. Check the `op` field to distinguish your action from automatic `state` requests.

### Libraries and assets

There is no frontend framework or third-party Python runtime package. The browser runs plain HTML, CSS and JavaScript. These are the dependencies worth naming in an interview.

- **Python standard library.** `http.server` handles local requests, `http.cookies` reads the player cookie, `sqlite3` stores data and `json` encodes messages. `random` generates reproducible puzzles. `secrets` generates guest tokens, match identifiers and fresh seeds. `time` supplies server timestamps. `pathlib`, `mimetypes`, `argparse` and `contextlib` support files, startup options and connection cleanup.
- **Typography.** DM Sans provides controls and body text. Fraunces provides headings. Latin variable WOFF2 files come from [Fontsource DM Sans](https://fontsource.org/fonts/dm-sans) and [Fontsource Fraunces](https://fontsource.org/fonts/fraunces), package version 5.3.0. Both ship with SIL Open Font License notices.
- **Icons.** [Lucide](https://lucide.dev/) provides outlined navigation and control icons, extracted from lucide-static 1.87.0. Its license file includes the ISC and MIT notices. Keep all three license files with the assets. Avatar and topic emoji use the device’s fonts and can vary by platform.
- **Development only.** Python unittest checks the rules. Playwright Core 1.65.2 drives installed Microsoft Edge through Node.js. Black and Prettier format source code. Players need none of these development downloads.

### Design and motion

The local *UI and Design Reference Catalog* recommends keeping one consistent style and adapting useful patterns to the existing code. The progress indicator on [Duolingo's task screen on Mobbin](https://mobbin.com/explore/screens/0e84d23b-8cbe-4abd-b83b-0e912d8f9afa) informed the dashboard. The Solo journey banner groups the next level with the progress bar. The illustrated landscape, ivory background and forest-green controls establish the adventure theme.

The world scenes are original AI-generated artwork. Each topic has two WebP files in `web/images/`. HTML `picture` selects the tall image at widths up to 740 pixels and the wide image above that. The browser can defer loading distant worlds.

To replace a background, find the topic in `scenes` in `web/journey.js`. For example, World 11 (Space) uses `space2.webp` and `space2-tall.webp`. Replace both images, then reload and choose Space in the World dropdown. Keep the topics in their original order because saved level numbers depend on that order.

The dashed SVG trail and level buttons use the same percentage coordinates. The avatar marks the current level, a star marks a cleared level, a lock marks a future level and a crown marks the Hard finale. **World** previews a chapter. **Level** returns to the current stop. The illustrations and trail stay still.

The page reads the system's reduced-motion preference at startup. Players can pause animations in **How to play**. Motion is used for feedback and scrolling, with no effect on the timer or game rules. SVG lines connect selected cells. Optional notes come from Web Audio, so there are no sound files to download.

## The key algorithm

### Build a board that can always be cleared

1. Choose a theme and target count. Two rotating words ensure that a ten-level chapter includes every word from its theme. Additional choices leave enough cells for the shortest remaining candidates.
2. Number cells from zero. A snake route goes left to right across one row, then right to left across the next. Every cell occurs once.
3. Reverse the route and choose a cut where the first cell touches the cell immediately after the cut. Reverse the prefix before that cut. All connections inside the prefix still work in reverse. The new join works because its endpoints touch. Repeating this step creates a winding path.
4. Divide that route into separate stretches for the words, with randomly distributed gaps. Fill unused cells with random letters. Keep the intended paths on the server.

A route visiting every cell exactly once is a **Hamiltonian path**. We start with a valid path and reshape it. We never have to search all possible boards to find one that works.

### Validate one move

On a 4 × 4 board, index 6 means zero-based row 1 and column 2. For any index, integer division by the board width gives the row, and the remainder gives the column. Two cells touch when the larger absolute coordinate difference is exactly 1. This permits diagonals and prevents accidental wrapping between rows.

The server checks length, bounds, distinct cells, adjacency, target membership and duplicate submissions. It protects the actual paths of completed words and the intended paths of unfinished ones. A different spelling route is accepted if it avoids both. This is conservative. It may reject a route even if rearranging another target would make the board solvable.

With B cells, each shuffle step can scan or reverse O(B) cells and there are O(B) steps. Construction therefore costs O(B²) time and O(B) space for a fixed vocabulary. The largest board has 81 cells. Checking a move scans the reserved paths and costs O(B) in the worst case for these short words.

## Difficulty, time and progress

| Board | Easy | Medium | Hard |
| --- | --- | --- | --- |
| 4 × 4 | 2 targets | 3 targets | 4 targets |
| 6 × 6 | 4 targets | 6 targets | 8 targets |
| 9 × 9 | 6 targets | 9 targets | 12 targets |

Each world has four Easy levels, five Medium levels and a Hard finale. Level 101 starts World 11 (Space). Level 510 ends World 51 (Cleaning) and finishes the journey for that size.

Easy and Medium show spellings and definitions. Hard hides each spelling behind dots until it is found. Solo is untimed. A task’s allowance is the number of board cells plus the total target letters multiplied by 6, 5 or 4 seconds for Easy, Medium or Hard. RAIN and CUP on Easy get 16 + 7 × 6 = 58 seconds. These are design settings. Automated checks establish consistency and solvability. Human playtesting is needed to establish comfort and fairness.

- **Player level** counts unique solo clears across sizes, up to 1,530.
- **Activity** counts successful solo, custom and task runs, including replays. The streak counts consecutive active dates ending today or yesterday in the browser’s local time.
- **Discoveries** count unique words from accepted traces, even when a board is abandoned.
- **Rank points** award 10, 20 or 30 per unique completed task, plus 5 per distinct human rival after a duel. Replaying can improve a time. Bots and custom boards earn no points.
- **Overall order** uses points, completed task count, shortest sum of best task times and then player ID. Selecting one task ranks its finishers by fastest time. Changing the graph changes the displayed measure.

## Multiplayer and persistence

Both players receive identical 4 × 4 sections, their own tile locks and one shared deadline. The lower player level determines the schedule. The time budget is the sum of the section budgets.

| Lower level | Sections in order |
| --- | --- |
| 0–9 | Easy, Medium |
| 10–19 | Easy, Easy, Medium |
| 20–24 | Medium, Medium, Hard |
| 25–29 | Medium, Medium, Hard, Hard |
| 30 and above | Hard, Hard, Hard, Hard |

Finishing all sections first wins. At timeout, more words wins and equal totals draw. Leaving forfeits. Closing a tab leaves the clock running. The practice bot reveals one preselected word every 15 seconds and can finish early.

### Follow a request

1. The browser sends JSON to `POST /api` with an operation such as `trace`, the match ID, section index and cell indices.
2. Python looks up the browser’s guest cookie and opens a SQLite write transaction. It settles expired games, checks the move and updates progress.
3. The response contains public player statistics, the current player’s private state and the visible board. Intended routes are omitted except when an allowed hint is requested.
4. The browser repaints the board and updates the clock between responses. It polls about once per second during a game or queue and every three seconds elsewhere. Online means the player contacted the server within 18 seconds.

The default database is `output/players.sqlite`. A random HttpOnly, SameSite=Strict cookie identifies the guest. Two tabs in the same profile share a guest. For two players use separate browser profiles or one regular and one private window. Clearing the cookie loses access to that guest. The database remains on the server. Close the server before copying the database for backup.

## Verification

Run `python -m unittest discover -s tests -v`. The tests solve every solo level and task, check vocabulary coverage per size, and exercise custom capacity, alternate routes, timeouts, replay scoring, duels, bot pacing and privacy.

For the optional Edge walkthrough, start `python server.py --port 8134 --db tmp/browser-test.sqlite` in one terminal. In a second PowerShell terminal at the project root run the following. Only the first installation needs internet.

```powershell
npm install --prefix tmp/browser playwright-core@1.65.2
$env:NODE_PATH = (Resolve-Path tmp/browser/node_modules).Path
node tests/browser.cjs
```

The script uses separate guest contexts, desktop and phone viewports, mouse drag, keyboard and simulated touch. It checks reload persistence, task launch, chat, invitation, duel forfeit, ranking and profile editing. Screenshots go in `tmp`. It does not measure real-device performance or replace accessibility, load or network testing.

## Questions judges may ask

**Why keep the original solver?** The command-line project answers “Which dictionary words exist on this 4 × 4 board?” It uses a trie to stop exploring prefixes that cannot form words, and backtracking to explore neighbours. The web game answers “Can every themed target be found on separate tiles?” It constructs the answers first. The two programs share the puzzle concept and have separate algorithms.

**Does every world introduce 12 new words?** Some spellings recur across topics. Discovered counts a spelling once. Targets are 3–6 letters long.

**Is the bot AI?** It uses a deterministic pace and the known targets. It gives a predictable practice opponent. It does not learn or simulate human reasoning.

**Why use polling?** It keeps the demo easy to run on one Python server. Opponent updates can lag by a polling interval plus network delay. A larger deployment could use WebSockets and send only changed events.

**What does World mean?** Everyone registered on this server. Geography is self-reported. A local installation does not connect to a global player network.

**Can someone cheat?** Yes. Server-side checks reject invalid paths and late moves, but the client receives target spellings, fixed puzzles are reproducible and guests can create more profiles. Competitive use would require stronger identity, abuse controls and a review of scoring.

**Is chat private?** The app returns chat to the two participants and notes to their author. Both players must add each other to chat. The last 50 messages per pair are stored in plaintext on the host. The operator can read the database.

**Can this support thousands of players?** That has not been demonstrated. The demo stores all players in one JSON row and updates it in a serialized transaction. This simplifies atomic pairing but becomes expensive as data grows. Production would need separate indexed tables, smaller responses, account recovery, HTTPS, moderation and load tests.

**How would you prove educational value?** Compare recall before play and a week later, using a similar group studying the same words without the game. Track accuracy, hint use and retention by topic with consent.

**How could this become a paid product?** Test a teacher-created vocabulary pack and a classroom competition with a small pilot. Measure repeat play, learning outcomes and willingness to pay. There is no validated selling price or revenue forecast.

## Demo recovery

If the page cannot connect, check that the terminal is running and the URL uses the correct port. If port 8000 is busy, use `python server.py --port 8001`. If both windows show the same player, use a separate browser profile. If pairing stalls, keep both windows active or select the practice bot. Use the loopback default for presentations. This demo server is unsuitable for public hosting.
