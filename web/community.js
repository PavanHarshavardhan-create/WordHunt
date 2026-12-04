// Community screens share the player data loaded by api() in app.js.
// Start with friends(), collection(), ranks() or profile().

// Friends screen layout. Keep search, player ID, and live counts together here.
function friends() {
  return `
    <section class="friends-page" aria-labelledby="friends-title">
      <header class="friends-hero">
        <div class="friends-hero-copy">
          <span class="eyebrow">Community</span>
          <h1 class="title" id="friends-title">Find your people.</h1>
          <p>Search for players, send a friend request, then chat or start a duel.</p>
        </div>
        <aside class="friends-id-card" aria-label="Your player ID">
          <span class="friends-id-label">Your player ID</span>
          <code>${escapeHTML(me.id)}</code>
          <small>Share this ID so friends can find you.</small>
        </aside>
      </header>

      <section class="friends-stats" id="friend-stats" aria-label="Friend activity"></section>

      <section class="friends-finder" aria-label="Find players">
        <div class="friends-finder-copy">
          <h2>Find a player</h2>
          <p>Search by nickname or player ID.</p>
        </div>
        <label class="friends-search" for="search">
          Player name or ID
          <input id="search" type="search" autocomplete="off"
                 placeholder="For example, Explorer 3" oninput="social()"
                 aria-controls="people">
        </label>
      </section>

      <div id="people" aria-live="polite"></div>
    </section>`;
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
  let label = added ? "Open chat" : "Add friend";
  if (!added && state.incoming.includes(player.id)) label = "Add back";
  if (added && state.invites.includes(player.id)) label = "View invitation";

  return `
    <article class="friend-card">
      <div class="friend-card-top">
        <div class="friend-identity">
          ${avatar(player)}
          <div class="friend-name-block">
            <h3>${escapeHTML(player.name)}</h3>
            <p class="friend-player-id">${escapeHTML(player.id)}</p>
          </div>
        </div>
        <span class="friend-presence">
          <i class="dot ${player.online ? "on" : ""}"></i>
          ${player.online ? "Online" : "Offline"}
        </span>
      </div>
      <div class="friend-card-details">
        <span><strong>${player.level}</strong>Level</span>
        <span><strong>${player.tasks}</strong>Tasks</span>
      </div>
      <button class="${added ? "friend-open" : "primary friend-add"}"
              onclick="${action}('${player.id}')">${label}</button>
    </article>`;
}

// Refresh the counts and player groups without rebuilding the search field.
function social() {
  const search = $("#search");
  if (!search) return;

  const query = search.value.trim().toLowerCase();
  const friends = [];
  const players = [];
  for (const player of Object.values(state.players)) {
    if (player.id === me.id) continue;
    const searchText = (player.name + " " + player.id).toLowerCase();
    if (!searchText.includes(query)) continue;

    if (state.friends[player.id]) friends.push(player);
    else players.push(player);
  }

  const allFriends = Object.values(state.players).filter(
    (player) => player.id !== me.id && state.friends[player.id],
  );
  const onlineFriends = allFriends.filter((player) => player.online).length;
  const otherCount = Object.keys(state.players).length - allFriends.length - 1;
  update(
    $("#friend-stats"),
    `
      <div class="friend-stat"><strong>${allFriends.length}</strong><span>Friends</span></div>
      <div class="friend-stat"><strong>${onlineFriends}</strong><span>Online now</span></div>
      <div class="friend-stat"><strong>${Math.max(0, otherCount)}</strong><span>Players to find</span></div>`,
  );

  let html = playerGroup("Your friends", friends, true);
  html += playerGroup("Add players", players, false);
  if (!html) {
    html = query
      ? `<section class="friends-empty"><h2>No players found</h2><p>Try another nickname or player ID.</p></section>`
      : `<section class="friends-empty"><h2>No players here yet</h2><p>Share your player ID above and invite someone to open this game in another browser.</p></section>`;
  }
  update($("#people"), html);
  if (dialog.open && $("#history")) refreshChat();
}

// A titled group keeps friends and new players easy to scan on every screen size.
function playerGroup(title, players, added) {
  if (!players.length) return "";
  const id = added ? "friends-list-title" : "players-list-title";
  return `
    <section class="friend-section" aria-labelledby="${id}">
      <div class="friend-section-heading">
        <h2 id="${id}">${title}</h2>
        <span>${players.length} ${players.length === 1 ? "player" : "players"}</span>
      </div>
      <div class="friend-grid">${players.map((player) => playerCard(player, added)).join("")}</div>
    </section>`;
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
function wordTotal() {
  // Count shared spellings only once, just like the player's collection.
  return new Set(Object.values(state.topics).flatMap(Object.keys)).size;
}

function collection() {
  return `
    ${heading("Discovered", me.words + " / " + wordTotal() + " words collected. Revisit their clues here.")}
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
    <section class="rankboard-page" aria-labelledby="rankboard-title">
      <header class="rankboard-hero">
        <div>
          <span class="eyebrow">Community standings</span>
          <h1 class="title" id="rankboard-title">Rankboard</h1>
          <p>Compare scores with players around the world, your region, or your friends.</p>
        </div>
        <aside class="rankboard-note">
          <strong>How points work</strong>
          <span>Each completed task earns 10, 20, or 30 points. Meeting a new human rival adds 5.</span>
        </aside>
      </header>

      <section class="rankboard-controls" aria-label="Rankboard filters">
        <div class="rankboard-filter-grid">
          ${select("Scope", scopes, scope, "scope=this.value;ranking()")}
          ${select("Graph", metrics, graph, "metric=this.value.toLowerCase();ranking()")}
          <label for="rankboard-task">Task
            <select id="rankboard-task" onchange="taskKey=this.value;ranking()">${taskOptions()}</select>
          </label>
        </div>
        <p>Scope chooses the players. Graph sets the bar measure. A task filter ranks finishers by fastest time.</p>
      </section>

      <div id="ranking" class="rankboard-results" aria-live="polite"></div>
    </section>`;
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
  const board = $("#ranking");
  if (!board) return;

  const players = Object.values(state.players)
    .filter(inScope)
    .filter((player) => !taskKey || player.results[taskKey])
    .sort(comparePlayers);

  if (!players.length) {
    const message = inScope(me)
      ? "Nobody in this group has finished this task. Try All tasks or another scope."
      : "Set your country and region in Profile to see local rankings.";
    update(
      board,
      `<section class="rankboard-empty"><h2>No scores to show</h2><p>${message}</p></section>`,
    );
    return;
  }

  const summary = taskKey
    ? "Ranked by fastest completion. Rivals are lifetime totals."
    : "Ranked by points, then tasks, then shortest total best time. Words count unique discoveries.";
  const max = Math.max(
    1,
    ...players.map((player) => rankStats(player)[metric]),
  );
  let html = `
    <div class="rankboard-summary">
      <p>${summary}</p>
      <span>${players.length} ${players.length === 1 ? "player" : "players"}</span>
    </div>
    <ol class="rankboard-list">`;
  for (const [index, player] of players.entries()) {
    const stats = rankStats(player);
    const name = escapeHTML(player.name);
    html += `
      <li class="rank-card rank ${index === 0 ? "rank-leader" : ""}">
        <span class="rank-position" aria-label="Rank ${index + 1}">${index + 1}</span>
        <div class="rank-player">
          ${avatar(player)}
          <div class="rank-player-name">
            <strong>${name}${player.id === me.id ? " (you)" : ""}</strong>
            <small>Level ${player.level}</small>
          </div>
        </div>
        <div class="rank-value">
          <strong>${stats[metric]}</strong>
          <span>${metric}</span>
        </div>
        <progress class="rank-progress" aria-label="${name}, ${metric}"
                  value="${stats[metric]}" max="${max}"></progress>
        <div class="rank-breakdown">
          <span><strong>${stats.points}</strong> points</span>
          <span><strong>${stats.tasks}</strong> tasks</span>
          <span><strong>${stats.seconds}s</strong> time</span>
          <span><strong>${stats.words}</strong> words</span>
          <span><strong>${stats.rivals}</strong> rivals</span>
        </div>
      </li>`;
  }
  html += "</ol>";
  update(board, html);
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

