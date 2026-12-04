// Start here for shared state, API requests, navigation and hunt setup.
// $ finds one element. all returns a list. Escape user text before inserting HTML.
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const escapeHTML = (v) =>
  String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const grades = ["Easy", "Medium", "Hard"],
  caps = { 4: 4, 6: 8, 9: 12 };
const avatars = ["🦊", "🐼", "🐯", "🐸", "🐙", "🐨", "🐱", "🦉"];
const themes = ["☀️", "🏛️", "🦋", "🐅", "🌋", "📐", "🧲", "⚗️", "♟️", "🤖"];
// state is the latest server response. me is the current player within it.
let state,
  me,
  topics,
  page = "Dashboard",
  n = 4,
  grade = "Hard",
  theme = 0,
  friend,
  scope = "World",
  metric = "points",
  taskKey = "";
let path = [],
  pointer,
  drag,
  busy = false,
  chain = Promise.resolve(),
  received,
  toastTimer;
let sound = false,
  motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const dialog = $("dialog");
function toast(message) {
  $("#toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
function playTone(freq = 540) {
  if (!sound) return;
  const ctx = (playTone.ctx ||= new AudioContext());
  const wave = ctx.createOscillator(),
    gain = ctx.createGain();
  wave.frequency.value = freq;
  gain.gain.setValueAtTime(0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
  wave.connect(gain).connect(ctx.destination);
  wave.start();
  wave.stop(ctx.currentTime + 0.2);
}
function animate(node, frames, duration = 350) {
  if (motion && node) node.animate(frames, { duration, easing: "ease-out" });
}
// Queue requests so an older response cannot overwrite a newer move.
// In DevTools > Network, look for /api and the operation name in its payload.
function api(op = "state", data = {}) {
  chain = chain.then(() => requestState(op, data));
  return chain;
}

async function requestState(op, data) {
  try {
    const response = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op, ...data }),
      signal: AbortSignal.timeout(8000),
    });
    const next = await response.json();
    if (!response.ok) {
      toast(next.error);
      return null;
    }
    refreshScreen(next, op);
    return next;
  } catch (error) {
    // Keep the original error and line number visible when debugging.
    console.error("Word Hunt request failed", op, error);
    if (state) toast(error.message);
    else
      $("#screen").textContent =
        "Cannot reach Word Hunt. Check that server.py is running. Retrying…";
    return null;
  }
}

// Keep the existing tiles and form inputs during routine score updates.
function refreshScreen(next, op) {
  const previous = state;
  const old = previous?.game;
  const hunt = next.game;
  state = next;
  me = state.players[state.uid];
  topics = Object.keys(state.topics);
  received = performance.now();

  const changedRound =
    old?.id !== hunt?.id ||
    old?.index !== hunt?.index ||
    old?.status !== hunt?.status;

  if (!previous || changedRound) {
    if (dialog.open) dialog.close();
    if (hunt) {
      const destinations = {
        solo: "Solo journey",
        task: "Tasks",
        custom: "Create new",
        duel: "Multiplayer",
      };
      n = hunt.board.n;
      page = destinations[hunt.mode];
    }
    render();
    if (hunt && ["complete", "win"].includes(hunt.status)) celebrate();
  } else if (hunt) {
    if (hunt.words.length !== old.words.length) paintGame();
    else opponent();
  } else if (op === "profile" || previous.waiting !== next.waiting) {
    render();
  } else if (!next.waiting) {
    if (page === "Friends") social();
    if (page === "Rankboard") ranking();
  }

  if (!hunt && next.invites.some((id) => !previous?.invites.includes(id))) {
    toast("Duel invitation received. Open Friends to accept.");
  }
}

function go(name) {
  if (state.game || state.waiting) {
    confirmLeave(name);
    return;
  }
  page = name;
  n = 4;
  render();
}
function confirmLeave(name = page) {
  const g = state.game;
  async function exit() {
    const next = await api(g ? "leave" : "cancel", { id: g?.id });
    if (next && !next.game) {
      page = name;
      render();
    }
  }
  if (!g || g.status !== "playing") {
    exit();
    return;
  }
  modal(
    "Leave this hunt?",
    `<p>Discovered words stay in your collection. Unfinished boards earn no completion. Leaving a duel forfeits it.</p>
     <button class="primary" id="exit">Leave game</button>`,
  );
  $("#exit").onclick = exit;
}
function modal(title, content) {
  dialog.innerHTML = `<div class="row between"><h2 id="dialog-title">${title}</h2><button aria-label="Close" onclick="dialog.close()">${icon("x")}</button></div>${content}`;
  dialog.showModal();
}
function rules() {
  modal(
    "How to play",
    `<p>Drag through neighbouring tiles, including diagonals. Or tap letters one at a time and press Submit. Tab to the board, use the arrow keys to move, Space to select and Enter to submit.</p>
     <p>Step back one tile to undo, or press Escape to clear. Each target has its own tiles. If a route crosses another target, try different matching letters.</p>
     <p>Use the meanings to find every target. Hard boards also show each word’s length. Solo and custom boards offer hints.</p>
     <button onclick="setMotion(!motion);dialog.close()">${motion ? "Pause" : "Enable"} animations</button>`,
  );
}
function setMotion(enabled) {
  motion = enabled;
  document.body.classList.toggle("still", !motion);
  document.getAnimations().forEach((animation) => {
    if (motion && animation.playState === "paused") animation.play();
    else if (!motion) animation.pause();
  });
}
function avatar(p) {
  return `<span class="avatar">${avatars[p.avatar]}</span>`;
}
function date(d) {
  return d.toLocaleDateString();
}
// A streak can end yesterday if the player has not finished a hunt today.
function streak() {
  const days = new Set(state.activity.map((a) => date(new Date(a.at * 1000))));
  const d = new Date();
  let count = 0;
  if (!days.has(date(d))) d.setDate(d.getDate() - 1);
  while (days.has(date(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
// Navigation and screen rendering. The keys in pages match the names passed to go().
function toggleMenu() {
  const open = $("nav").classList.toggle("open");
  $(".menu").setAttribute("aria-expanded", open);
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $("nav.open")) {
    toggleMenu();
    $(".menu").focus();
  }
});
function toggleSound() {
  sound = !sound;
  $("#sound").setAttribute("aria-pressed", sound);
  $("#sound").innerHTML = icon(sound ? "volume-2" : "volume-x");
  playTone();
}

function navigation() {
  const links = [
    "Dashboard",
    "Tasks",
    "Rankboard",
    "Discovered",
    "Friends",
  ];
  const buttons = links.map((name) => {
    const current = name === page ? 'aria-current="page"' : "";
    return `<button ${current} onclick="go('${name}')">${name}</button>`;
  });
  return `
    <div class="bar">
      <button class="logo" onclick="go('Dashboard')">
        <img src="mark.svg" width="44" alt=""> Word Hunt
      </button>
      <button class="menu" aria-label="Menu" aria-expanded="false"
              aria-controls="pages" onclick="toggleMenu()">${icon("menu")}</button>
      <nav id="pages">${buttons.join("")}</nav>
      <div class="tools">
        <span class="streak" title="Day streak">
          ${icon("flame")} ${streak()} <span>day streak</span>
        </span>
        <button id="sound" aria-label="Toggle sound" aria-pressed="${sound}"
                title="Toggle sound" onclick="toggleSound()">${icon(sound ? "volume-2" : "volume-x")}</button>
        <button title="How to play" onclick="rules()" aria-label="How to play">${icon("circle-question-mark")}</button>
        <button class="user" title="${escapeHTML(me.name)} · Level ${me.level}"
                aria-label="Profile" onclick="go('Profile')">${avatar(me)}</button>
      </div>
    </div>`;
}

function render() {
  document.body.classList.toggle("still", !motion);
  $("header").innerHTML = navigation();
  const pages = {
    Dashboard: dashboard,
    Friends: friends,
    Tasks: tasks,
    Rankboard: ranks,
    Discovered: collection,
    Profile: profile,
    "Solo journey": journey,
    "Create new": create,
    Multiplayer: multiplayer,
  };

  // A saved game or a duel request takes priority when you reload the tab.
  const screen = $("#screen");
  const focusedControl = document.activeElement.id;
  if (state.game) {
    screen.innerHTML = game();
    paintGame();
  } else if (state.waiting) {
    screen.innerHTML = waiting();
  } else {
    screen.innerHTML = pages[page]();
    if (page === "Friends") social();
    if (page === "Discovered") words();
    if (page === "Rankboard") ranking();
  }
  document.title = page + " · Word Hunt";
  // Keep keyboard focus on a filter after it rebuilds the screen.
  const focus = document.getElementById(focusedControl) || screen;
  focus.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  if ($("#worlds")) focusLevel(false);
}

// The main button continues the 4 × 4 journey. The map lets you choose other sizes.
function dashboard() {
  const cleared = soloCleared(4);
  const total = soloTotal();
  const next = Math.min(cleared + 1, total);
  const worldIndex = Math.floor((next - 1) / 10);
  const action = cleared === total ? "Replay" : "Play";
  return `
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">${icon("compass")} World ${worldIndex + 1} · ${topics[worldIndex]}</span>
        <h1>Solo journey</h1>
        <p>Trace hidden words across ${topics.length} worlds.</p>
        <div class="trail-progress">
          <progress aria-label="Solo levels cleared" max="${total}" value="${cleared}"></progress>
          <span>${cleared} / ${total} levels · 4×4</span>
        </div>
        <div class="row">
          <button class="primary" onclick="api('solo', {n:4, number:${next}})">
            ${icon("play")} ${action} level ${next}
          </button>
          <button class="mode" onclick="go('Solo journey')">${icon("map")} View map</button>
        </div>
      </div>
    </section>

    <h2>More ways to play</h2>
    <div class="modes">
      ${modeCard("Multiplayer", "duel", "Race another player or take on the bot.")}
      ${modeCard("Friends", "friends", "Meet up and challenge a friend to a duel.")}
      ${modeCard("Create new", "create", "Choose a theme and build your own hunt.")}
    </div>

    <h2>Your progress</h2>
    <div class="stats">
      ${stat("Solo journey", "flag", me.level, "Levels cleared")}
      ${stat("Tasks", "target", me.tasks, "Tasks completed")}
      ${stat("Discovered", "book-open", me.words, "Words discovered")}
      ${stat("Rankboard", "trophy", me.wins, "Human duel wins")}
    </div>`;
}

function modeCard(name, image, description) {
  return `
    <button class="mode ${image}" onclick="go('${name}')">
      <img class="art" src="images/${image}.webp" alt="">
      <span><strong>${name}</strong>${description}</span>
    </button>`;
}

function stat(destination, symbol, value, label) {
  return `
    <button onclick="go('${destination}')">
      <span class="badge ${symbol}">${icon(symbol)}</span>
      <span><strong>${value}</strong><small>${label}</small></span>
    </button>`;
}

// Shared controls. n is the number of tiles per row, grade is the difficulty.
function heading(title, description) {
  return `<h1 class="title">${title}</h1><p>${description}</p>`;
}
function select(label, options, value, change, id = label.toLowerCase()) {
  const items = options.map(
    (item) => `<option ${item === value ? "selected" : ""}>${item}</option>`,
  );
  return `<label>${label}
    <select id="${id}" onchange="${change}">${items.join("")}</select>
  </label>`;
}

function size() {
  return select(
    "Board",
    ["4 × 4", "6 × 6", "9 × 9"],
    n + " × " + n,
    "n=parseInt(this.value);render()",
  );
}
function difficulty() {
  return select("Difficulty", grades, grade, "grade=this.value;render()");
}
function targetCount(size, d) {
  return (caps[size] * (2 + grades.indexOf(d))) / 4;
}
// The key must match the task key saved by server.py.
function taskCard(topic, index, variant) {
  const key = `t-${n}-${index}-${grade}-${variant}`;
  const record = state.records[key];
  const best = state.best[key] || 0;
  const total = targetCount(n, grade);
  const searchText = (topic + " " + grade + " " + (variant + 1)).toLowerCase();
  return `
    <button class="task-card task ${record ? "task-complete" : ""}"
            data-search="${escapeHTML(searchText)}"
            onclick="api('task', {n, difficulty:grade, theme:${index}, variant:${variant}})">
      <span class="task-card-kicker">${grade} · Hunt ${variant + 1}</span>
      <strong>${themes[index] || ""} ${escapeHTML(topic)}</strong>
      <span class="task-target-count">${total} targets</span>
      <div class="task-card-progress">
        <progress value="${best}" max="${total}"
                  aria-label="Best result for ${escapeHTML(topic)} hunt ${variant + 1}"></progress>
        <small>${record ? `${best} / ${total} best · ${record.seconds}s` : "Not attempted yet"}</small>
      </div>
      <span class="task-card-action">${record ? "Play again" : "Start hunt"}</span>
    </button>`;
}

// Search only hides cards; changing board size or difficulty rebuilds them.
function filterTasks() {
  const search = $("#task-search");
  if (!search) return;

  const query = search.value.trim().toLowerCase();
  let visible = 0;
  for (const card of all(".task-card")) {
    const matches = card.dataset.search.includes(query);
    card.hidden = !matches;
    if (matches) visible++;
  }

  $("#task-results").textContent = `${visible} ${visible === 1 ? "hunt" : "hunts"}`;
  $("#task-empty").hidden = visible !== 0;
}

function tasks() {
  const cards = [];
  topics.forEach((topic, index) => {
    for (let variant = 0; variant < 3; variant++) {
      cards.push(taskCard(topic, index, variant));
    }
  });
  const totalTasks = topics.length * 27;
  return `
    <section class="tasks-page" aria-labelledby="tasks-title">
      <header class="tasks-hero">
        <div class="tasks-hero-copy">
          <span class="eyebrow">Practice mode</span>
          <h1 class="title" id="tasks-title">Timed tasks</h1>
          <p>Choose a world and race the clock. Hard mode gives meanings instead of target words.</p>
        </div>
        <div class="tasks-progress-card">
          <span>Journey practice</span>
          <strong>${me.tasks}</strong>
          <small>of ${totalTasks} tasks completed</small>
          <progress value="${Math.min(me.tasks, totalTasks)}" max="${totalTasks}"
                    aria-label="${me.tasks} of ${totalTasks} tasks completed"></progress>
        </div>
      </header>

      <section class="tasks-filters" aria-label="Choose task settings">
        <div class="tasks-filter-grid">
          ${size()}
          ${difficulty()}
          <label for="task-search">Search worlds
            <input id="task-search" type="search" autocomplete="off"
                   placeholder="World name or hunt number" oninput="filterTasks()">
          </label>
        </div>
        <p>Each hunt has ${targetCount(n, grade)} targets. Choose a card to start.</p>
      </section>

      <div class="task-list-heading">
        <h2>Choose a hunt</h2>
        <span id="task-results" aria-live="polite">${cards.length} hunts</span>
      </div>
      <div class="tasks-empty" id="task-empty" hidden>
        <h3>No matching worlds</h3>
        <p>Try another world name or hunt number.</p>
      </div>
      <div class="cards tasks task-grid">${cards.join("")}</div>
    </section>`;
}

function create() {
  const counts = Array.from({ length: caps[n] - 1 }, (_, i) => i + 2);
  return `
    <section class="panel setup create">
      <img src="images/create.webp" class="art" alt="">
      <div>
        ${heading("Create a hunt", "Build a timed practice board. Collect words and log activity without earning ranking points.")}
        <div class="settings">
          ${size()}
          ${difficulty()}
          ${select("Theme", topics, topics[theme], "theme=this.selectedIndex")}
          ${select("Words", counts, targetCount(n, grade), "", "count")}
        </div>
        <p>${6 - grades.indexOf(grade)} seconds per letter, plus ${n * n} seconds to scan the board.</p>
        <button class="primary" onclick="api('custom',{n,theme,difficulty:grade,count:$('#count').value})">
          Start hunt
        </button>
      </div>
    </section>`;
}

function multiplayer() {
  return `
    <section class="panel setup duel">
      <img src="images/duel.webp" class="art" alt="">
      <div>
        ${heading("Word duel", "Same boards. One clock. Finish first or find the most words before time runs out.")}
        <p>The lower player level sets the difficulty of 2–4 rounds. Each player gets their own tiles.
          The practice bot finds one word every 15 seconds.</p>
        <div class="row">
          <button class="primary" onclick="api('queue')">Find a player</button>
          <button onclick="api('bot')">Play practice bot</button>
        </div>
      </div>
    </section>`;
}

function waiting() {
  const title =
    state.waiting === "any" ? "Searching for a player…" : "Invitation sent";
  return `
    <section class="panel result">
      <img src="images/duel.webp" class="art" alt="">
      ${heading(title, "Keep this screen open. The duel starts as soon as another player joins.")}
      <div class="row center">
        <button onclick="api('cancel')">Cancel</button>
        <button class="primary" onclick="api('bot')">Play bot instead</button>
      </div>
    </section>`;
}

// Refresh duel scores every second. Other screens need fewer requests.
async function poll() {
  await api();
  setTimeout(poll, state?.game || state?.waiting ? 1000 : 3000);
}
poll();
setInterval(clock, 200);
