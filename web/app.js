const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const escapeHTML = (v) =>
  String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const nav = [
  "Dashboard",
  "Friends",
  "Tasks",
  "Rankboard",
  "Discovered",
  "Overview",
];
const symbols = [
  "layout-grid",
  "users-round",
  "target",
  "trophy",
  "book-open",
  "compass",
];
const grades = ["Easy", "Medium", "Hard"],
  caps = { 4: 4, 6: 8, 9: 12 };
const avatars = ["🦊", "🐼", "🐯", "🐸", "🐙", "🐨", "🐱", "🦉"];
const themes = ["☀️", "🏛️", "🦋", "🐅", "🌋", "📐", "🧲", "⚗️", "♟️", "🤖"];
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
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries)
    if (isIntersecting) {
      animate(target, [
        { opacity: 0, translate: "0 16px" },
        { opacity: 1, translate: "0" },
      ]);
      observer.unobserve(target);
    }
});
function api(op = "state", data = {}) {
  chain = chain
    .then(async () => {
      const response = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op, ...data }),
        signal: AbortSignal.timeout(8000),
      });
      const next = await response.json();
      if (!response.ok) throw Error(next.error);
      const previous = state,
        old = state?.game,
        g = next.game;
      state = next;
      me = state.players[state.uid];
      topics = Object.keys(state.topics);
      received = performance.now();
      if (
        !previous ||
        old?.id !== g?.id ||
        old?.index !== g?.index ||
        old?.status !== g?.status
      ) {
        if (dialog.open) dialog.close();
        if (g) {
          n = g.board.n;
          page = {
            solo: "Solo journey",
            task: "Tasks",
            custom: "Create new",
            duel: "Multiplayer",
          }[g.mode];
        }
        render();
        if (g && ["complete", "win"].includes(g.status)) celebrate();
      } else if (g) {
        if (g.words.length !== old.words.length) paintGame();
        opponent();
      } else if (op === "profile" || previous.waiting !== next.waiting)
        render();
      else if (page === "Friends") social();
      else if (page === "Rankboard") ranking();
      if (!g && next.invites.some((i) => !previous?.invites.includes(i)))
        toast("Duel invitation received. Open Friends to accept.");
      return next;
    })
    .catch((err) => {
      toast(err.message);
      return null;
    });
  return chain;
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
    `<p>Discovered words stay in your collection. Unfinished boards earn no completion. Leaving a duel forfeits it.</p><button class="primary" id="exit">Leave game</button>`,
  );
  $("#exit").onclick = exit;
}
function modal(title, content) {
  dialog.innerHTML = `<div class="row between"><h2>${title}</h2><button aria-label="Close" onclick="dialog.close()">${icon("x")}</button></div>${content}`;
  dialog.showModal();
}
function rules() {
  modal(
    "How to play",
    `<p>Drag through neighbouring tiles, including diagonals. Or tap letters one at a time and press Submit. Keyboard players can use Tab or arrow keys, then Space to select and Enter to submit.</p><p>Step back one tile to undo, or press Escape to clear. Each target has its own tiles. If a route crosses another target, try different matching letters.</p><p>Find every target. Hard boards show definitions as clues. Solo and custom boards offer hints.</p><button onclick="setMotion(!motion);dialog.close()">${motion ? "Pause" : "Enable"} animations</button>`,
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
function render() {
  observer.disconnect();
  document.body.classList.toggle("still", !motion);
  document.body.dataset.page = page;
  $("aside").classList.remove("open");
  $("aside").innerHTML =
    `<button class="logo" onclick="go('Dashboard')"><img width="37" src="mark.svg" alt="">Word Hunt</button><nav>${nav.map((v, i) => `<button onclick="go('${v}')" class="${page === v || (!nav.includes(page) && page !== "Profile" && !i) ? "active" : ""}">${icon(symbols[i])}${v}</button>`).join("")}</nav>
 <button class="user" onclick="go('Profile')">${avatar(me)}<span><strong>${escapeHTML(me.name)}</strong><small>Level ${me.level}</small></span>${icon("settings-2")}</button>`;
  $("header").innerHTML =
    `<button class="mobile" aria-label="Menu" onclick="$('aside').classList.toggle('open')">${icon("menu")}</button><b>${page}</b><div class="streak">${icon("flame")} ${streak()} <span>day streak</span></div><button class="round" aria-label="Toggle sound" aria-pressed="${sound}" onclick="sound=!sound;playTone();this.setAttribute('aria-pressed',sound);this.innerHTML=icon(sound?'volume-2':'volume-x')">${icon(sound ? "volume-2" : "volume-x")}</button><button class="round" aria-label="How to play" onclick="rules()">${icon("circle-question-mark")}</button>`;
  const pages = {
    Dashboard: dashboard,
    Friends: friends,
    Tasks: tasks,
    Rankboard: ranks,
    Discovered: collection,
    Overview: overview,
    Profile: profile,
    "Solo journey": journey,
    "Create new": create,
    Multiplayer: multiplayer,
  };
  $("#screen").innerHTML = state.game
    ? game()
    : state.waiting
      ? waiting()
      : pages[page]();
  if (state.game) paintGame();
  else if (!state.waiting) {
    if (page === "Friends") social();
    if (page === "Discovered") words();
    if (page === "Rankboard") ranking();
  }
  window.scrollTo(0, 0);
  animate($("#screen"), [{ opacity: 0.25 }, { opacity: 1 }]);
  all(".reveal").forEach((el) => observer.observe(el));
}
function dashboard() {
  const names = ["Solo journey", "Multiplayer", "Friends", "Create new"];
  const descriptions = [
    "Explore themed levels at your own pace.",
    "Race another player or take on a bot.",
    "Challenge a friend to a word duel.",
    "Build a board with your own rules.",
  ];
  return `<section class="hero"><div><h1>Find your<br>next <em>word.</em></h1><p>Connect letters. Discover meanings. Level up.</p></div>${hero()}</section>
 <h2>Choose a mode</h2><div class="modes">${names.map((name, i) => `<button class="mode reveal" style="--c:${colors[i]}" onclick="go('${name}')">${art(i)}<strong>${name}</strong><span>${descriptions[i]}</span></button>`).join("")}</div>
 <h2>Your progress</h2><div class="stats reveal">${[me.level, me.tasks, me.words, me.wins].map((v, i) => `<button onclick="go('${["Solo journey", "Tasks", "Discovered", "Rankboard"][i]}')" style="--c:${colors[i]}">${icon(["flag", "target", "book-open", "trophy"][i])}<span><strong>${v}</strong><small>${["Levels cleared", "Tasks completed", "Words discovered", "Human duel wins"][i]}</small></span></button>`).join("")}</div>`;
}
function heading(title, sub) {
  return `<h1 class="title">${title}</h1><p>${sub}</p>`;
}
function select(label, options, value, change, id = "") {
  return `<label>${label}<select ${id ? 'id="' + id + '"' : ""} onchange="${change}">${options.map((x) => `<option ${x === value ? "selected" : ""}>${x}</option>`).join("")}</select></label>`;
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
function journey() {
  const completed = Object.keys(state.records).filter((k) =>
    k.startsWith("s-" + n + "-"),
  ).length;
  return (
    heading(
      "Solo journey",
      "Clear ten chapters. Each ends with a hard definition puzzle and unlocks the next theme.",
    ) +
    `<div class="row">${size()}<button onclick="$('#current').scrollIntoView({block:'center',behavior:motion?'smooth':'instant'})">${completed} / 100 cleared · Jump to current</button></div>` +
    topics
      .map(
        (t, i) =>
          `<section class="panel chapter reveal" style="--c:${colors[i % 4]}"><h2>${themes[i]} ${t}</h2><small>1–4 Easy · 5–9 Medium · 10 Hard</small><div class="trail">${Array.from(
            { length: 10 },
            (_, j) => {
              const num = i * 10 + j + 1;
              return `<button ${num === Math.min(completed + 1, 100) ? 'id="current"' : ""} ${num > completed + 1 ? "disabled" : ""} onclick="api('solo',{n,number:${num}})">${num}${num <= completed ? " ✓" : j === 9 ? " ★" : ""}</button>`;
            },
          ).join("")}</div></section>`,
      )
      .join("")
  );
}
function targetCount(size, d) {
  return (caps[size] * (2 + grades.indexOf(d))) / 4;
}
function tasks() {
  const count = targetCount(n, grade);
  return (
    heading(
      "Timed tasks",
      "Find every target before time runs out. Hard tasks give you meanings instead of words.",
    ) +
    `<div class="row">${size()}${difficulty()}<span>${count} targets · ${me.tasks} / 270 cleared</span></div><div class="cards">` +
    topics
      .flatMap((t, i) =>
        [0, 1, 2].map((v) => {
          const key = `t-${n}-${i}-${grade}-${v}`,
            record = state.records[key];
          return `<button class="panel reveal task" onclick="api('task',{n,difficulty:grade,theme:${i},variant:${v}})"><small>${grade} · Hunt ${v + 1}</small><h3>${themes[i]} ${t}</h3>Best ${state.best[key] || 0} / ${count} ${record ? "✓ " + record.seconds + "s" : ""}<progress value="${state.best[key] || 0}" max="${count}"></progress></button>`;
        }),
      )
      .join("") +
    "</div>"
  );
}
function create() {
  return (
    heading(
      "Create a hunt",
      "Generate a fresh timed board. Practice adds discoveries and activity without ranking points.",
    ) +
    `<section class="panel stack narrow">${art(3)}${size()}${select("Theme", topics, topics[theme], "theme=this.selectedIndex")}${difficulty()}${select(
      "Words",
      Array.from({ length: caps[n] - 1 }, (_, i) => i + 2),
      targetCount(n, grade),
      "",
      "count",
    )}<small>Time allowance per letter is ${6 - grades.indexOf(grade)} seconds, plus ${n * n} seconds to scan the board.</small><button class="primary" onclick="api('custom',{n,theme,difficulty:grade,count:$('#count').value})">Start hunt</button></section>`
  );
}
function multiplayer() {
  return (
    heading(
      "Word duel",
      "Same boards. One clock. Finish first or find the most words before time runs out.",
    ) +
    `<section class="panel stack narrow">${art(1)}<p>The lower player level sets the difficulty of 2–4 rounds. Each player gets their own tiles. The practice bot finds one word every 15 seconds.</p><button class="primary" onclick="api('queue')">Find a player</button><button onclick="api('bot')">Play practice bot</button></section>`
  );
}
function waiting() {
  return (
    heading(
      state.waiting === "any" ? "Searching for a player…" : "Invitation sent",
      "Keep this screen open. The duel starts as soon as another player joins.",
    ) +
    `<div class="row"><button onclick="api('cancel')">Cancel</button><button class="primary" onclick="api('bot')">Play bot instead</button></div>`
  );
}
function game() {
  const g = state.game,
    b = g.board,
    solo = g.mode === "solo",
    num = Number(g.key.split("-")[2]);
  path = [];
  pointer = null;
  if (g.status !== "playing") {
    const next = solo && num < 100 && g.status === "complete";
    const portal = next && num % 10 === 0;
    const titles = {
      complete:
        g.mode === "task"
          ? "You have completed the task successfully!"
          : solo && num === 100
            ? "Journey complete!"
            : "Hunt complete!",
      timeout: "Time’s up",
      win: "Duel won!",
      loss: "Duel lost",
      draw: "Duel drawn",
    };
    return `<section class="panel result">${art(g.mode === "duel" ? 1 : 0)}${heading(titles[g.status], g.words.length + " words found" + (g.opponent ? " · Opponent found " + g.opponent.length : " · " + b.topic))}
 <div class="row center">${next ? `<button class="primary ${portal ? "portal" : ""}" onclick="advance(${num + 1})">${portal ? "Enter " + topics[num / 10] : "Next level"}</button>` : ""}<button onclick="confirmLeave()">Back to ${page}</button></div>
 <div id="opponent"></div>${definitions(g.words)}${g.status === "timeout" ? "<h3>Missed targets</h3>" + definitions(g.targets.filter((w) => !g.found[w])) : ""}</section>`;
  }
  return `<div class="row between"><h2>${b.topic} · ${b.difficulty} ${solo ? "· Level " + num : g.mode === "duel" ? "· Round " + (g.index + 1) + " / " + g.rounds : ""}</h2><button onclick="confirmLeave()">Leave</button></div>
 <div class="arena"><section><div class="row between"><strong id="progress"></strong><b id="timer"></b></div>
 <div class="board" style="--n:${n}" onpointerdown="down(event)" onpointermove="move(event)" onpointerup="up(event)" onpointercancel="reset()">
 ${b.tiles.map((letter, i) => `<button data-cell="${i}" aria-label="${letter}, row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}" onclick="if(event.detail===0&&!event.pointerType)pick(${i})">${letter}</button>`).join("")}<svg id="lines" viewBox="0 0 ${n} ${n}"></svg></div>
 <div id="preview" aria-live="polite"></div><div class="row center"><button onclick="reset()">Clear</button><button class="primary" onclick="submitPath()">Submit</button>${solo || g.mode === "custom" ? '<button onclick="hint()">Hint</button>' : ""}</div></section>
 <section class="panel"><div id="opponent"></div><h2>${b.difficulty === "Hard" ? "Clues" : "Find these words"}</h2><small>Drag or tap adjacent tiles. Diagonals count. Each target needs separate tiles.</small><small class="swipe">Swipe to browse clues · Diagonals count</small><div tabindex="0" id="targets"></div></section></div>`;
}
async function advance(number) {
  const size = n;
  if (await api("leave", { id: state.game.id }))
    await api("solo", { number, n: size });
}
function meaning(w) {
  return Object.values(state.topics).find((t) => Object.hasOwn(t, w))[w];
}
function definitions(list) {
  return list
    .map(
      (w) => `<div class="definition"><strong>${w}</strong>${meaning(w)}</div>`,
    )
    .join("");
}
function opponent() {
  const g = state.game;
  if (!g.opponent) return;
  $("#opponent").innerHTML =
    `<h3>You ${g.words.length} · ${g.bot ? "Bot" : escapeHTML(state.players[g.rival].name)} ${g.opponent.length}</h3><small>You · ${g.words.join(", ") || "—"}<br>Opponent · ${g.opponent.join(", ") || "—"}</small>`;
}
function paintGame() {
  const g = state.game;
  opponent();
  if (g.status !== "playing") return;
  $("#progress").textContent =
    Object.keys(g.found).length + " / " + g.targets.length + " found";
  $("#targets").innerHTML = g.targets
    .slice()
    .sort((a, b) => Number(!!g.found[a]) - Number(!!g.found[b]))
    .map(
      (w) =>
        `<div class="definition"><strong>${g.found[w] ? "✓ " + w : g.board.difficulty === "Hard" ? "•".repeat(w.length) : w}</strong>${meaning(w)}</div>`,
    )
    .join("");
  $("#targets").scrollLeft = 0;
  all("[data-step]").forEach((tile) => delete tile.dataset.step);
  reset();
  clock();
}
function clock() {
  if (!$("#timer")) return;
  const end = state.game.end;
  const s = Math.max(
    0,
    Math.ceil(end - state.now - (performance.now() - received) / 1000),
  );
  $("#timer").textContent = end
    ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
    : "Untimed";
  $("#timer").classList.toggle("urgent", !!end && s < 11);
}
function draw() {
  const g = state.game,
    buttons = all(".board button");
  buttons.forEach((b) => {
    b.className = "";
    b.setAttribute("aria-pressed", "false");
  });
  const routes = [...Object.values(g.found), path];
  $("#lines").innerHTML = routes
    .map((route, index) => {
      const color = route === path ? "#fff" : colors[index % 4];
      const coords = route.map((i) => {
        buttons[i].className = route === path ? "picked" : "used";
        buttons[i].style.setProperty("--c", color);
        buttons[i].setAttribute("aria-pressed", "true");
        return (i % n) + 0.5 + "," + (Math.floor(i / n) + 0.5);
      });
      return `<polyline points="${coords.join(" ")}" fill="none" stroke="${color}" stroke-width=".16"/>`;
    })
    .join("");
  $("#preview").textContent =
    path
      .map((x) => g.board.tiles[x])
      .join("")
      .toUpperCase() || "Trace a word";
}
function reset() {
  pointer = null;
  path = [];
  if ($("#lines")) draw();
}
function pick(i) {
  if (
    busy ||
    !Number.isInteger(i) ||
    all(".board button")[i].classList.contains("used")
  )
    return;
  const a = path.at(-1);
  if (path.length > 1 && i === path.at(-2)) path.pop();
  else if (
    path.includes(i) ||
    path.length >= 5 ||
    Math.abs((i % n) - (a % n)) > 1 ||
    Math.abs(Math.floor(i / n) - Math.floor(a / n)) > 1
  )
    return;
  else path.push(i);
  playTone(300 + path.length * 55);
  draw();
}
function down(e) {
  if (!e.isPrimary || e.button !== 0 || !e.target.hasAttribute("data-cell"))
    return;
  pointer = e.pointerId;
  drag = false;
  e.currentTarget.setPointerCapture(pointer);
  pick(+e.target.dataset.cell);
}
function move(e) {
  if (pointer !== e.pointerId) return;
  const i = Number(
    document.elementFromPoint(e.clientX, e.clientY)?.dataset.cell,
  );
  if (Number.isInteger(i) && i !== path.at(-1)) {
    drag = true;
    pick(i);
  }
}
function up(e) {
  if (pointer !== e.pointerId) return;
  move(e);
  pointer = null;
  if (drag && path.length >= 3) submitPath();
}
async function submitPath() {
  if (busy || !path.length) return;
  busy = true;
  const { id, index } = state.game;
  const result = await api("trace", { id, index, path: [...path] });
  busy = false;
  if (!result) {
    reset();
    animate(
      $(".board"),
      [{ translate: "-6px" }, { translate: "6px" }, { translate: "0" }],
      180,
    );
  } else playTone(780);
}
async function hint() {
  const { id, index } = state.game;
  const next = await api("hint", { id, index });
  if (!next?.hint) return;
  reset();
  next.hint.forEach((cell, i) => {
    const b = all(".board button")[cell];
    b.dataset.step = i + 1;
    setTimeout(() => delete b.dataset.step, 3500);
  });
}
document.addEventListener("keydown", (e) => {
  if (dialog.open) return;
  if (e.key === "Escape") {
    $("aside").classList.remove("open");
    reset();
  }
  if (!e.target.hasAttribute("data-cell")) return;
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[
    e.key
  ];
  if (delta) {
    e.preventDefault();
    all(".board button")[Number(e.target.dataset.cell) + delta]?.focus();
  }
  if (e.key === "Enter") {
    e.preventDefault();
    submitPath();
  }
});
function celebrate() {
  if (!motion) return;
  for (let i = 0; i < 48; i++) {
    const el = document.createElement("i");
    el.className = "confetti";
    el.style.background = colors[i % 4];
    document.body.append(el);
    const x = Math.random() * 90 - 45;
    animate(
      el,
      [
        { transform: "translate(0,0)" },
        { transform: `translate(${x * 0.6}vw,-24vh) rotate(210deg)` },
        { transform: `translate(${x}vw,55vh) rotate(480deg)`, opacity: 0 },
      ],
      1100,
    );
    setTimeout(() => el.remove(), 1100);
  }
}
function friends() {
  return (
    heading(
      "Friends",
      "Add each other to chat or play a duel. Search players on this server by name or ID.",
    ) +
    `<label>Find players<input id="search" placeholder="Search by name or ID" oninput="social()"></label><small>Your ID · ${me.id}</small><div class="cards" id="people"></div>`
  );
}
function update(el, html) {
  if (el.lastHTML === html) return;
  el.innerHTML = html;
  el.lastHTML = html;
}
function playerLine(p) {
  return `${avatar(p)}<strong>${escapeHTML(p.name)}</strong><small><i class="dot ${p.online ? "on" : ""}"></i> ${p.online ? "Online" : "Offline"}</small>`;
}
function social() {
  const query = $("#search").value.toLowerCase();
  const players = Object.values(state.players).filter(
    (p) =>
      p.id !== me.id &&
      (p.name.toLowerCase().includes(query) || p.id.includes(query)),
  );
  update(
    $("#people"),
    [true, false]
      .map(
        (added) =>
          `<h2 class="wide">${added ? "Your friends" : "Add players"}</h2>` +
          (players
            .filter((p) => Boolean(state.friends[p.id]) === added)
            .map(
              (p) =>
                `<button class="panel stack" onclick="${added ? "showFriend" : "addFriend"}('${p.id}')">${playerLine(p)}<small>${p.id} · Level ${p.level} · ${p.tasks} tasks</small><b>${state.invites.includes(p.id) ? "Duel invitation" : added ? "Open profile" : state.incoming.includes(p.id) ? "Add back" : "+ Add friend"}</b></button>`,
            )
            .join("") ||
            '<p class="wide">No players here yet. A second browser profile can join at this same address.</p>'),
      )
      .join(""),
  );
  if (dialog.open && $("#history")) {
    const history = state.chat[friend] || [];
    const box = $("#history");
    const bottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 5;
    update(
      box,
      history
        .map(
          ([i, v]) =>
            `<p><b>${i === me.id ? "You" : "Friend"}</b> ${escapeHTML(v)}</p>`,
        )
        .join(""),
    );
    if (bottom) box.scrollTop = box.scrollHeight;
    $("#invite").textContent = state.invites.includes(friend)
      ? "Accept duel"
      : "Challenge to duel";
  }
}
function addFriend(friend) {
  api("add", { friend });
}
function showFriend(id) {
  friend = id;
  const p = state.players[id];
  modal(
    escapeHTML(p.name),
    `<div class="stack"><small>Level ${p.level} · ${p.tasks} tasks · ${escapeHTML(p.hobbies)}</small>
 <button class="primary" id="invite" onclick="dialog.close();api('invite',{friend})"></button>
 <label>Private note<input maxlength="300" id="note" value="${escapeHTML(state.notes[id] || "")}"></label><button onclick="saveText('note')">Save note</button>
 <h3>Chat</h3><div id="history"></div><form class="row" onsubmit="event.preventDefault();saveText('chat')"><input id="chat" maxlength="300" placeholder="Message" aria-label="Message" required><button>Send</button></form><small id="feedback">Both players must add each other. Last 50 messages saved.</small></div>`,
  );
  social();
}
async function saveText(op) {
  const el = $("#" + op);
  const value = el.value;
  const ok = await api(op, { friend, value });
  if (ok && op === "chat" && el.value === value) el.value = "";
  if ($("#feedback"))
    $("#feedback").textContent = ok ? "Saved" : $("#toast").textContent;
}
function collection() {
  return (
    heading(
      "Discovered",
      me.words + " / 120 words collected. Revisit their meanings here.",
    ) +
    '<input id="search" aria-label="Search collection" placeholder="Search word or theme" oninput="words()"><div id="words" class="cards"></div>'
  );
}
function words() {
  $("#words").innerHTML =
    Object.keys(state.words)
      .sort()
      .filter((w) =>
        (w + " " + state.words[w])
          .toLowerCase()
          .includes($("#search").value.toLowerCase()),
      )
      .map(
        (w) =>
          `<article class="panel reveal"><small>${state.words[w]}</small>${definitions([w])}</article>`,
      )
      .join("") ||
    '<p class="wide">No matching words yet. Trace targets in any hunt to collect them.</p>';
}
function ranks() {
  return (
    heading(
      "Rankboard",
      "Compare players on this server. Each distinct Easy, Medium or Hard task earns 10, 20 or 30 points. Each different human opponent adds 5.",
    ) +
    `<div class="row">${select("Scope", ["World", "Country", "Region", "Friends"], scope, "scope=this.value;ranking()")}
 ${select("Graph", ["Points", "Words", "Tasks", "Seconds", "Rivals"], metric[0].toUpperCase() + metric.slice(1), "metric=this.value.toLowerCase();ranking()")}
 <label>Task<select onchange="taskKey=this.value;ranking()"><option value="">All tasks</option>${[
   4, 6, 9,
 ]
   .flatMap((size) =>
     topics.flatMap((t, i) =>
       grades.flatMap((d) =>
         [0, 1, 2].map((v) => {
           const key = `t-${size}-${i}-${d}-${v}`;
           return `<option value="${key}" ${key === taskKey ? "selected" : ""}>${size}×${size} ${t} ${d} ${v + 1} · ${targetCount(size, d)} words</option>`;
         }),
       ),
     ),
   )
   .join("")}</select></label></div><div id="ranking"></div>`
  );
}
function ranking() {
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const list = Object.values(state.players)
    .filter((p) => {
      if (scope === "Friends") return p === me || state.friends[p.id];
      if (scope === "World") return true;
      return (
        me.country &&
        same(p.country, me.country) &&
        (scope === "Country" || (me.region && same(p.region, me.region)))
      );
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.tasks - a.tasks ||
        a.seconds - b.seconds ||
        a.id.localeCompare(b.id),
    );
  const rows = taskKey
    ? list
        .filter((p) => p.results[taskKey])
        .sort((a, b) => a.results[taskKey].seconds - b.results[taskKey].seconds)
    : list;
  function stats(p) {
    const r = p.results[taskKey];
    return r
      ? {
          seconds: r.seconds,
          tasks: 1,
          words: r.count,
          points: 10 * (1 + grades.indexOf(r.difficulty)),
          rivals: p.rivals,
        }
      : p;
  }
  const max = Math.max(1, ...rows.map((p) => stats(p)[metric]));
  update(
    $("#ranking"),
    `<p>${taskKey ? "Ranked by fastest completion. Rivals are lifetime totals." : "Ranked by points, then tasks, then shortest total best time. Words count unique discoveries."}</p>` +
      (rows
        .map((p, i) => {
          const v = stats(p);
          return `<div class="panel rank"><div class="row">#${i + 1} ${avatar(p)}<b>${escapeHTML(p.name)} ${p === me ? "(you)" : ""}</b><strong>${v[metric]} ${metric}</strong></div><progress value="${v[metric]}" max="${max}"></progress><small>${v.points} points · ${v.tasks} tasks · ${v.seconds}s · ${v.words} words · ${v.rivals} rivals</small></div>`;
        })
        .join("") ||
        "<p>No results. For local rankings, set your country and region in Profile.</p>"),
  );
}
function profile() {
  const entries = {};
  for (const e of state.activity) {
    const day = date(new Date(e.at * 1000));
    const key = e.topic + " · " + e.difficulty + " · " + e.mode;
    const group = (entries[day] ||= {});
    group[key] = (group[key] || 0) + 1;
  }
  const today = new Date();
  return (
    heading(
      "Player profile",
      "Your profile is visible to others on this server. Use a nickname and keep personal details private.",
    ) +
    `<form class="panel stack narrow" onsubmit="saveProfile(event)"><div class="row">${avatars.map((a, i) => `<label><input type="radio" name="avatar" value="${i}" ${me.avatar === i ? "checked" : ""}><span class="avatar">${a}</span></label>`).join("")}</div>
 ${["name", "country", "region", "hobbies"].map((k, i) => `<label>${k}<input name="${k}" maxlength="${[24, 40, 40, 100][i]}" ${i ? "" : "required"} value="${escapeHTML(me[k])}"></label>`).join("")}<button class="primary">Save profile</button></form>
 <section class="panel reveal"><h2>Daily activity</h2><small>Completed solo, task and custom boards · Includes replays</small><div class="heat">${Array.from(
   { length: 91 },
   (_, i) => {
     const d = new Date(today);
     d.setDate(d.getDate() - 90 + i);
     const group = entries[date(d)] || {};
     const total = Object.values(group).reduce((a, b) => a + b, 0);
     const detail =
       date(d) +
       " · " +
       total +
       " clears " +
       Object.entries(group)
         .map(([k, v]) => k + " × " + v)
         .join(", ");
     return `<button style="opacity:${Math.min(1, 0.18 + total * 0.24)}" aria-label="${detail}" onmouseover="$('#detail').textContent=this.ariaLabel" onfocus="$('#detail').textContent=this.ariaLabel" onclick="$('#detail').textContent=this.ariaLabel"></button>`;
   },
 ).join(
   "",
 )}</div><small id="detail">Last 91 days · Focus or hover on a square</small></section>`
  );
}
async function saveProfile(e) {
  e.preventDefault();
  const info = Object.fromEntries(new FormData(e.target));
  info.avatar = Number(info.avatar);
  if (await api("profile", info)) toast("Profile saved");
}
function overview() {
  return (
    heading(
      "About Word Hunt",
      "A word puzzle built around recognition, recall and spatial reasoning.",
    ) +
    `<section class="panel narrow"><h2>From letters to ideas</h2><p>Explore ten themes, from everyday objects to physics and prompt engineering. Read each meaning, then use the clue alone on Hard. Revisit your collection and try to explain each word in your own language.</p><h2>How it works</h2><p>Python builds a winding path through a square grid and assigns a separate stretch to each target. Each unique solo level adds one player level. Timed tasks and human duels feed the rankboard.</p><p>This web edition uses 120 curated words. The companion command-line solver searches a larger dictionary using a trie and backtracking.</p><button class="primary" onclick="rules()">How to play</button></section>`
  );
}
async function poll() {
  await api();
  setTimeout(poll, state?.game || state?.waiting ? 1000 : 3000);
}
poll();
setInterval(clock, 200);
