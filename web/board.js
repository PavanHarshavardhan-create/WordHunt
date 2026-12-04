// Board and results. app.js calls game() when a round starts or ends.
// During play, paintGame() updates the clues and the tiles in place.
const pathColors = ["#f4d58b", "#abd9c5", "#f0b89e", "#bbd6ee"];
let hintTimer;

function game() {
  const hunt = state.game;
  const board = hunt.board;
  // The server stores solo progress with keys like s-4-12 (size 4, level 12).
  const level = hunt.mode === "solo" ? Number(hunt.key.split("-")[2]) : 0;
  if (hunt.status !== "playing") return gameResult(hunt, level);

  let stage = "";
  if (level) stage = " · Level " + level;
  if (hunt.mode === "duel")
    stage = ` · Round ${hunt.index + 1} / ${hunt.rounds}`;
  const canHint = hunt.mode === "solo" || hunt.mode === "custom";
  return `
    <div class="row between">
      <h2>${board.topic} · ${board.difficulty}${stage}</h2>
      <button onclick="confirmLeave()">Leave</button>
    </div>
    <div class="arena">
      <section>
        <div class="row between">
          <strong id="progress" aria-live="polite"></strong>
          <b id="timer"></b>
        </div>
        <div class="board" style="--n:${n}" role="group"
             aria-label="Letter board. Move with arrow keys, select with Space, submit with Enter."
             onpointerdown="down(event)" onpointermove="move(event)"
             onpointerup="up(event)" onpointercancel="reset()"
             onkeydown="boardKey(event)">
          ${board.tiles.map(tileButton).join("")}
          <svg id="lines" viewBox="0 0 ${n} ${n}" aria-hidden="true"></svg>
        </div>
        <div id="preview" aria-live="polite"></div>
        <div class="row center">
          <button onclick="reset()">Clear</button>
          <button class="primary" onclick="submitPath()">Submit</button>
          ${canHint ? '<button onclick="hint()">Hint</button>' : ""}
        </div>
      </section>
      <section class="panel">
        <div id="opponent"></div>
        <h2>Word clues</h2>
        <small>Match each meaning to a word on the board. Diagonals count; targets use separate tiles.</small>
        <small class="swipe">Swipe to browse clues · Diagonals count</small>
        <div tabindex="0" id="targets"></div>
      </section>
    </div>`;
}

// The board is a flat list. For example, index 5 on a 4 × 4 board is
// in row 2, column 2. Pointer presses are already handled in down().
function tileButton(letter, index) {
  const row = Math.floor(index / n) + 1;
  const column = (index % n) + 1;
  return `<button data-cell="${index}" tabindex="${index === 0 ? 0 : -1}"
    aria-label="${letter}, row ${row}, column ${column}" onfocus="focusTile(this)"
    onclick="if (!event.detail && !event.pointerType) pick(${index})">${letter}</button>`;
}

function gameResult(hunt, level) {
  const titles = {
    complete: level === soloTotal() ? "Journey complete!" : "Hunt complete!",
    timeout: "Time’s up",
    win: "Duel won!",
    loss: "Duel lost",
    draw: "Duel drawn",
  };
  if (hunt.mode === "task") titles.complete = "Task complete!";

  let nextButton = "";
  if (level && level < soloTotal() && hunt.status === "complete") {
    const newWorld = level % 10 === 0;
    const label = newWorld ? "Enter " + topics[level / 10] : "Next level";
    nextButton = `<button class="primary" onclick="advance(${level + 1})">${label}</button>`;
  }

  let missed = "";
  if (hunt.status === "timeout") {
    const remaining = hunt.targets.filter((word) => !hunt.found[word]);
    missed =
      "<h3>Unfound clues</h3>" +
      remaining.map((word) => definition(word, "Find it")).join("");
  }
  const isDuel = hunt.mode === "duel";
  const detail = isDuel
    ? "Opponent found " + hunt.opponent.length
    : hunt.board.topic;
  const summary = `${hunt.words.length} words found · ${detail}`;
  return `
    <section class="panel result">
      <img class="art" alt="" src="images/${isDuel ? "duel" : "create"}.webp">
      ${heading(titles[hunt.status], summary)}
      <div class="row center">
        ${nextButton}
        <button onclick="confirmLeave()">Back to ${page}</button>
      </div>
      <div id="opponent"></div>
      ${definitions(hunt.words)}
      ${missed}
    </section>`;
}

async function advance(number) {
  const size = n;
  if (await api("leave", { id: state.game.id })) {
    await api("solo", { number, n: size });
  }
}

// Discovered words and duel results can span several topics.
function definition(word, label = word) {
  // A word can have a different meaning in each world.
  const boardTopic = state.game?.board.topic;
  const savedTopic = state.words[word];
  const meaning =
    state.topics[boardTopic]?.[word] ?? state.topics[savedTopic]?.[word];
  return `<div class="definition"><strong>${label}</strong>${meaning ?? "No clue available."}</div>`;
}

function definitions(words) {
  return words.map((word) => definition(word)).join("");
}

function opponent() {
  const hunt = state.game;
  if (!hunt.opponent) return;
  const name = hunt.bot ? "Bot" : escapeHTML(state.players[hunt.rival].name);
  $("#opponent").innerHTML = `
    <h3>You ${hunt.words.length} · ${name} ${hunt.opponent.length}</h3>
    <small>You · ${hunt.words.join(", ") || "—"}<br>
    Opponent · ${hunt.opponent.join(", ") || "—"}</small>`;
}

function paintGame() {
  opponent();
  const hunt = state.game;
  if (hunt.status !== "playing") return;

  // Keep answers hidden until a correct path is found. Hard clues also show length.
  const remaining = [];
  const found = [];
  for (const word of hunt.targets) {
    if (hunt.found[word]) {
      found.push(definition(word, "✓ " + word));
    } else {
      const label =
        hunt.board.difficulty === "Hard"
          ? "•".repeat(word.length)
          : "Find it";
      remaining.push(definition(word, label));
    }
  }
  $("#progress").textContent = `${found.length} / ${hunt.targets.length} found`;
  $("#targets").innerHTML = remaining.join("") + found.join("");
  $("#targets").scrollLeft = 0;
  reset();
  clock();
}

function clock() {
  const timer = $("#timer");
  if (!timer) return;
  const end = state.game.end;
  if (!end) {
    timer.textContent = "Untimed";
    return;
  }
  // Count from the last server update so a wrong device clock has no effect.
  const elapsed = (performance.now() - received) / 1000;
  const seconds = Math.max(0, Math.ceil(end - state.now - elapsed));
  timer.textContent =
    Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  timer.classList.toggle("urgent", seconds <= 10);
}

// Draw the server's accepted paths first and the player's unfinished path last.
function draw() {
  const tiles = all(".board button");
  for (const tile of tiles) {
    tile.className = "";
    tile.setAttribute("aria-pressed", "false");
    tile.removeAttribute("aria-disabled");
  }
  const routes = [...Object.values(state.game.found), path];
  const lines = [];
  routes.forEach((route, index) => {
    const selected = route === path;
    const color = selected
      ? "var(--accent)"
      : pathColors[index % pathColors.length];
    const points = [];
    for (const cell of route) {
      const tile = tiles[cell];
      tile.className = selected ? "picked" : "used";
      tile.style.setProperty("--c", color);
      tile.setAttribute("aria-pressed", "true");
      if (!selected) tile.setAttribute("aria-disabled", "true");
      // The SVG is n units wide. Adding half a unit centers each line on a tile.
      points.push(`${(cell % n) + 0.5},${Math.floor(cell / n) + 0.5}`);
    }
    if (points.length > 1) {
      lines.push(
        `<polyline points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width=".16"/>`,
      );
    }
  });
  $("#lines").innerHTML = lines.join("");
  const word = path.map((index) => state.game.board.tiles[index]).join("");
  $("#preview").textContent = word.toUpperCase() || "Trace a word";
}

function reset() {
  pointer = null;
  path = [];
  clearHint();
  if ($("#lines")) draw();
}

// All input methods share this rule. Moving back one step undoes the last
// letter. Otherwise each step must stay within one row and one column.
function pick(index) {
  const tile = all(".board button")[index];
  if (busy || !tile || tile.classList.contains("used")) return;

  const last = path.at(-1);
  if (index === path.at(-2)) {
    path.pop();
  } else {
    if (path.length >= 6 || path.includes(index)) return;
    if (last !== undefined) {
      const rows = Math.abs(Math.floor(index / n) - Math.floor(last / n));
      const columns = Math.abs((index % n) - (last % n));
      if (rows > 1 || columns > 1) return;
    }
    path.push(index);
  }
  playTone(300 + path.length * 55);
  draw();
  return true;
}

// Mouse and touch share pointer events. Capture keeps the drag active
// outside the board, so move() checks the tile under the pointer itself.
function down(event) {
  if (
    !event.isPrimary ||
    event.button !== 0 ||
    !event.target.hasAttribute("data-cell")
  )
    return;
  pointer = event.pointerId;
  drag = false;
  event.currentTarget.setPointerCapture(pointer);
  pick(Number(event.target.dataset.cell));
}

function move(event) {
  if (pointer !== event.pointerId) return;
  const tile = document.elementFromPoint(event.clientX, event.clientY);
  const index = Number(tile?.dataset.cell);
  if (Number.isInteger(index) && index !== path.at(-1) && pick(index))
    drag = true;
}

function up(event) {
  if (pointer !== event.pointerId) return;
  move(event);
  pointer = null;
  if (drag && path.length >= 3) submitPath();
}

// Tab enters or leaves the board in one press, even with 81 tiles.
// Arrows move focus. Space triggers the focused button's normal click.
function focusTile(tile) {
  $('.board [tabindex="0"]').tabIndex = -1;
  tile.tabIndex = 0;
}

function boardKey(event) {
  if (event.key === "Enter") {
    event.preventDefault();
    submitPath();
    return;
  }
  if (!event.key.startsWith("Arrow")) return;
  event.preventDefault();
  let index = Number(event.target.dataset.cell);
  if (event.key === "ArrowLeft" && index % n > 0) index--;
  if (event.key === "ArrowRight" && index % n < n - 1) index++;
  if (event.key === "ArrowUp" && index >= n) index -= n;
  if (event.key === "ArrowDown" && index < n * (n - 1)) index += n;
  all(".board button")[index].focus();
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !dialog.open && $(".board")) reset();
});

// The server checks the route in game.py. app.js refreshes the board on
// success and shows the server's explanation if a path is rejected.
async function submitPath() {
  if (busy) return;
  if (path.length < 3) {
    toast("Connect at least three letters first.");
    return;
  }
  busy = true;
  const { id, index } = state.game;
  const result = await api("trace", { id, index, path: [...path] });
  busy = false;
  if (result) {
    playTone(780);
  } else {
    reset();
    animate(
      $(".board"),
      [{ translate: "-6px" }, { translate: "6px" }, { translate: "0" }],
      180,
    );
  }
}

// Use one timer so an earlier hint cannot erase a newer one.
function clearHint() {
  clearTimeout(hintTimer);
  for (const tile of all(".board [data-step]")) {
    delete tile.dataset.step;
    tile.removeAttribute("aria-description");
  }
}

async function hint() {
  if (busy) return;
  busy = true;
  const { id, index } = state.game;
  const next = await api("hint", { id, index });
  busy = false;
  if (!next?.hint || !$(".board")) return;
  reset();
  const tiles = all(".board button");
  next.hint.forEach((cell, step) => {
    tiles[cell].dataset.step = step + 1;
    tiles[cell].setAttribute("aria-description", "Hint step " + (step + 1));
  });
  hintTimer = setTimeout(clearHint, 5000);
}

function celebrate() {
  if (!motion) return;
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement("i");
    piece.className = "confetti";
    piece.style.background = pathColors[i % pathColors.length];
    document.body.append(piece);
    const x = Math.random() * 90 - 45;
    animate(
      piece,
      [
        { transform: "translate(0,0)" },
        { transform: `translate(${x * 0.6}vw,-24vh) rotate(210deg)` },
        { transform: `translate(${x}vw,55vh) rotate(480deg)`, opacity: 0 },
      ],
      1100,
    );
    setTimeout(() => piece.remove(), 1100);
  }
}
