// Community screens share the player data loaded by api() in app.js.
// Start with friends(), collection(), ranks(), profile() or overview().

// Friends and chat
function friends() {
  return `
    ${heading("Friends", "Add each other to chat or play a duel.")}
    <label>Find players on this server
      <input id="search" type="search" placeholder="Name or player ID" oninput="social()">
    </label>
    <small>Your player ID · ${me.id}</small>
    <div class="cards" id="people"></div>`;
}

// Polling runs frequently. Keep the original controls and their focus
// when a server response hasn't changed what the player sees.
function update(element, html) {
  if (element.lastHTML === html) return;
  element.innerHTML = html;
  element.lastHTML = html;
}

function playerCard(player, added) {
  const action = added ? "showFriend" : "addFriend";
  let label = added ? "Open profile" : "+ Add friend";
  if (!added && state.incoming.includes(player.id)) label = "Add back";
  if (state.invites.includes(player.id)) label = "Duel invitation";

  return `
    <button class="panel stack" onclick="${action}('${player.id}')">
      ${avatar(player)}
      <strong>${escapeHTML(player.name)}</strong>
      <small>
        <i class="dot ${player.online ? "on" : ""}"></i>
        ${player.online ? "Online" : "Offline"}
      </small>
      <small>${player.id} · Level ${player.level} · ${player.tasks} tasks</small>
      <b>${label}</b>
    </button>`;
}

function social() {
  const query = $("#search").value.trim().toLowerCase();
  let friendsHTML = "";
  let othersHTML = "";
  for (const player of Object.values(state.players)) {
    if (player.id === me.id) continue;
    const searchText = (player.name + " " + player.id).toLowerCase();
    if (!searchText.includes(query)) continue;

    if (state.friends[player.id]) friendsHTML += playerCard(player, true);
    else othersHTML += playerCard(player, false);
  }

  let html = "";
  if (friendsHTML) html += '<h2 class="wide">Your friends</h2>' + friendsHTML;
  if (othersHTML) html += '<h2 class="wide">Add players</h2>' + othersHTML;
  if (!html) {
    const message = query
      ? "No matching players. Try another name or ID."
      : "Invite a friend to open this address in another browser profile.";
    html = `<p class="panel wide">${message}</p>`;
  }
  update($("#people"), html);
  if (dialog.open && $("#history")) refreshChat();
}

function addFriend(friend) {
  api("add", { friend });
}

function showFriend(id) {
  friend = id;
  const player = state.players[id];
  const hobbies = player.hobbies ? " · " + escapeHTML(player.hobbies) : "";
  modal(
    escapeHTML(player.name),
    `
    <div class="stack">
      <small>Level ${player.level} · ${player.tasks} tasks${hobbies}</small>
      <button class="primary" id="invite" onclick="dialog.close();api('invite',{friend})"></button>
      <label>Private note
        <input id="note" maxlength="300" value="${escapeHTML(state.notes[id] || "")}">
      </label>
      <button onclick="saveText('note')">Save note</button>
      <h3>Chat</h3>
      <div id="history"></div>
      <form class="row" onsubmit="event.preventDefault();saveText('chat')">
        <input id="chat" maxlength="300" placeholder="Message" aria-label="Message" required>
        <button>Send</button>
      </form>
      <small id="feedback" role="status">Both players must add each other. Last 50 messages saved.</small>
    </div>`,
  );
  refreshChat();
}

function refreshChat() {
  const box = $("#history");
  // Scroll to new messages only if the reader was already at the bottom.
  const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 5;
  let messages = "";
  for (const [sender, text] of state.chat[friend] || []) {
    const name = sender === me.id ? "You" : "Friend";
    messages += `<p><b>${name}</b> ${escapeHTML(text)}</p>`;
  }
  update(box, messages || "<p>No messages yet.</p>");
  if (atBottom) box.scrollTop = box.scrollHeight;
  $("#invite").textContent = state.invites.includes(friend)
    ? "Accept duel"
    : "Challenge to duel";
}

async function saveText(op) {
  const field = $("#" + op);
  const feedback = $("#feedback");
  const value = field.value;
  const saved = await api(op, { friend, value });
  // Keep any new text typed while the request was in flight.
  if (saved && op === "chat" && field.value === value) field.value = "";
  feedback.textContent = saved ? "Saved" : $("#toast").textContent;
}

// Discovered words
function collection() {
  return `
    ${heading("Discovered", me.words + " / 120 words collected. Revisit their meanings here.")}
    <label>Search collection
      <input id="search" type="search" placeholder="Word or theme" oninput="words()">
    </label>
    <div id="words" class="cards"></div>`;
}

function words() {
  const query = $("#search").value.trim().toLowerCase();
  let cards = "";
  for (const word of Object.keys(state.words).sort()) {
    const topic = state.words[word];
    if (!(word + " " + topic).toLowerCase().includes(query)) continue;
    cards += `
      <article class="panel">
        <small>${topic}</small>
        ${definitions([word])}
      </article>`;
  }
  const emptyMessage = me.words
    ? "No matching words. Try another word or theme."
    : "Trace a target word in any hunt to add it to your collection.";
  $("#words").innerHTML = cards || `<p class="panel wide">${emptyMessage}</p>`;
}

// Rankboard filters. A task key must match the record key in server.py.
function taskOptions() {
  let options = '<option value="">All tasks</option>';
  for (const size of [4, 6, 9]) {
    for (const [index, topic] of topics.entries()) {
      options += `<optgroup label="${size}×${size} · ${topic}">`;
      for (const difficulty of grades) {
        const count = targetCount(size, difficulty);
        for (let variant = 0; variant < 3; variant++) {
          const key = `t-${size}-${index}-${difficulty}-${variant}`;
          const selected = key === taskKey ? "selected" : "";
          options += `
            <option value="${key}" ${selected}>
              ${size}×${size} ${topic} ${difficulty} ${variant + 1} · ${count} words
            </option>`;
        }
      }
      options += "</optgroup>";
    }
  }
  return options;
}

function ranks() {
  const scopes = ["World", "Country", "Region", "Friends"];
  const metrics = ["Points", "Words", "Tasks", "Seconds", "Rivals"];
  const graph = metrics.find((name) => name.toLowerCase() === metric);
  return `
    ${heading("Rankboard", "Compare players on this server. Each distinct Easy, Medium or Hard task earns 10, 20 or 30 points. Each different human opponent adds 5.")}
    <div class="row">
      ${select("Scope", scopes, scope, "scope=this.value;ranking()")}
      ${select("Graph", metrics, graph, "metric=this.value.toLowerCase();ranking()")}
      <label>Task
        <select onchange="taskKey=this.value;ranking()">${taskOptions()}</select>
      </label>
    </div>
    <div id="ranking"></div>`;
}

function inScope(player) {
  if (scope === "World") return true;
  if (scope === "Friends")
    return player.id === me.id || state.friends[player.id];
  if (!me.country || player.country.toLowerCase() !== me.country.toLowerCase())
    return false;
  if (scope === "Country") return true;
  return me.region && player.region.toLowerCase() === me.region.toLowerCase();
}

// The graph changes bar lengths only. For a single task the fastest time
// wins. If times tie, use the same tie breakers as the overall ranking.
function comparePlayers(a, b) {
  if (taskKey) {
    const difference = a.results[taskKey].seconds - b.results[taskKey].seconds;
    if (difference) return difference;
  }
  return (
    b.points - a.points ||
    b.tasks - a.tasks ||
    a.seconds - b.seconds ||
    a.id.localeCompare(b.id)
  );
}

function rankStats(player) {
  if (!taskKey) return player;
  const record = player.results[taskKey];
  return {
    seconds: record.seconds,
    tasks: 1,
    words: record.count,
    points: 10 * (1 + grades.indexOf(record.difficulty)),
    rivals: player.rivals,
  };
}

function ranking() {
  const players = Object.values(state.players)
    .filter(inScope)
    .filter((player) => !taskKey || player.results[taskKey])
    .sort(comparePlayers);

  if (!players.length) {
    const message = inScope(me)
      ? "Nobody in this group has finished this task. Try All tasks or another scope."
      : "Set your country and region in Profile to see local rankings.";
    update($("#ranking"), `<p class="panel">${message}</p>`);
    return;
  }

  const summary = taskKey
    ? "Ranked by fastest completion. Rivals are lifetime totals."
    : "Ranked by points, then tasks, then shortest total best time. Words count unique discoveries.";
  const max = Math.max(
    1,
    ...players.map((player) => rankStats(player)[metric]),
  );
  let html = `<p>${summary}</p>`;
  for (const [index, player] of players.entries()) {
    const stats = rankStats(player);
    const name = escapeHTML(player.name);
    html += `
      <div class="panel rank">
        <div class="row">
          #${index + 1} ${avatar(player)}
          <b>${name} ${player.id === me.id ? "(you)" : ""}</b>
          <strong>${stats[metric]} ${metric}</strong>
        </div>
        <progress aria-label="${name}, ${metric}" value="${stats[metric]}" max="${max}"></progress>
        <small>
          ${stats.points} points · ${stats.tasks} tasks · ${stats.seconds}s ·
          ${stats.words} words · ${stats.rivals} rivals
        </small>
      </div>`;
  }
  update($("#ranking"), html);
}

// Profile form. Keep input names and limits in sync with server.py.
function profile() {
  let choices = "";
  for (const [index, emoji] of avatars.entries()) {
    const checked = me.avatar === index ? "checked" : "";
    choices += `
      <label>
        <input type="radio" name="avatar" value="${index}" ${checked}>
        <span class="avatar">${emoji}</span>
      </label>`;
  }
  return `
    ${heading("Player profile", "Other players on this server can see your profile. Use a nickname and keep personal details private.")}
    <div class="profile-layout">
      <form class="panel stack" onsubmit="saveProfile(event)">
        <h2>Player details</h2>
        <div class="row" role="group" aria-label="Choose an avatar">${choices}</div>
        <label>Name<input name="name" maxlength="24" value="${escapeHTML(me.name)}" required></label>
        <label>Country<input name="country" maxlength="40" value="${escapeHTML(me.country)}"></label>
        <label>Region<input name="region" maxlength="40" value="${escapeHTML(me.region)}"></label>
        <label>Hobbies<input name="hobbies" maxlength="100" value="${escapeHTML(me.hobbies)}"></label>
        <button class="primary">Save profile</button>
      </form>
      <section class="panel">
        <h2>Daily activity</h2>
        <small>Completed solo, task and custom boards, including replays. Darker squares mean more clears.</small>
        <div class="heat">${activitySquares()}</div>
        <small id="detail">Last 91 days · Tap, focus or hover on a square</small>
      </section>
    </div>`;
}

function activitySquares() {
  // Server timestamps are in seconds. Group replays by the player's local day.
  const days = {};
  for (const entry of state.activity) {
    const day = date(new Date(entry.at * 1000));
    const board = `${entry.topic} · ${entry.difficulty} · ${entry.mode}`;
    if (!days[day]) days[day] = {};
    days[day][board] = (days[day][board] || 0) + 1;
  }

  const today = new Date();
  let squares = "";
  for (let daysAgo = 90; daysAgo >= 0; daysAgo--) {
    const day = new Date(today);
    day.setDate(day.getDate() - daysAgo);
    const label = date(day);
    const boards = days[label] || {};
    let total = 0;
    const details = [];
    for (const [board, count] of Object.entries(boards)) {
      total += count;
      details.push(`${board} × ${count}`);
    }
    const clears = total === 1 ? "1 clear" : total + " clears";
    const description = [label, clears, ...details].join(" · ");
    const opacity = Math.min(1, 0.18 + total * 0.24);
    squares += `
      <button style="opacity:${opacity}" aria-label="${escapeHTML(description)}"
        onmouseover="showDay(this)" onfocus="showDay(this)" onclick="showDay(this)">
      </button>`;
  }
  return squares;
}

function showDay(square) {
  $("#detail").textContent = square.ariaLabel;
}

async function saveProfile(event) {
  event.preventDefault();
  const info = Object.fromEntries(new FormData(event.target));
  info.avatar = Number(info.avatar);
  if (await api("profile", info)) toast("Profile saved");
}

// Overview
function overview() {
  return `
    ${heading("About Word Hunt", "A word puzzle built around recognition, recall and spatial reasoning.")}
    <section class="panel narrow">
      <h2>From letters to ideas</h2>
      <p>Explore ten themes, from everyday objects to physics and prompt engineering.
        Read each meaning, then try the clue alone on Hard. Revisit words in Discovered.</p>
      <h2>How it works</h2>
      <p>Python builds a winding path through the grid and assigns a separate stretch to each target.
        Each unique solo level adds one player level. Timed tasks and human duels count toward the rankboard.</p>
      <p>This web edition uses 120 curated words. The companion command-line solver searches
        a larger dictionary using a trie and backtracking.</p>
      <button class="primary" onclick="rules()">How to play</button>
    </section>`;
}
