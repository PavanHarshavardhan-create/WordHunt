/* Solo journey. The server owns the level order and checks each unlock.
   The app calls journey() to draw the map and focusLevel(false) to position it. */

// Match each topic from the server to a pair of WebP files in images/.
// For example, Space uses space2.webp on desktop and space2-tall.webp on phones.
const scenes = {
  Everyday: "breakfast",
  Community: "town",
  Animals: "jungle",
  Mammals: "savanna",
  Earth: "volcano",
  Maths: "geometry",
  Physics: "space",
  Chemistry: "lab",
  Games: "chess",
  "Prompt engineering": "studio",
  Space: "space2",
  Biology: "cell",
  Geography: "world",
  History: "ancient",
  Literature: "book",
  Music: "notes",
  Art: "painting",
  Technology: "circuit",
  Medicine: "hospital",
  Law: "gavel",
  Business: "building",
  Psychology: "mind",
  Economics: "money",
  Philosophy: "thought",
  Environment: "nature",
  Sports: "ball",
  Cooking: "pot",
  Fashion: "dress",
  Architecture: "blueprint",
  Transportation: "car",
  Communication: "talk",
  Education: "school",
  Finance: "bank",
  Agriculture: "farm",
  Manufacturing: "factory",
  Energy: "power",
  Water: "ocean",
  Air: "wind",
  Fire: "flame",
  Metal: "gear",
  Glass: "window",
  Plastic: "plastic",
  Textile: "fabric",
  Wood: "tree",
  Stone: "rock",
  Paper: "paper",
  Ink: "pen",
  Adhesive: "glue",
  Coating: "paint",
  Lubricant: "oil-can",
  Cleaning: "soap",
};

// Move a level and its trail together by editing [left %, top %].
const stops = [
  [17, 30],
  [44, 32],
  [71, 29],
  [85, 44],
  [64, 54],
  [39, 51],
  [15, 60],
  [23, 79],
  [50, 82],
  [79, 79],
];

// "s-4-7" records a win on solo level 7 of the 4 × 4 board.
// Each size unlocks levels in order, so the count gives the last cleared level.
function soloCleared(boardSize) {
  const prefix = `s-${boardSize}-`;
  return Object.keys(state.records).filter((key) => key.startsWith(prefix))
    .length;
}

// Each topic is a world with ten levels. Save keys always use level numbers.
function soloTotal() {
  return topics.length * stops.length;
}

function journey() {
  const cleared = soloCleared(n);
  const total = soloTotal();
  const current = Math.min(cleared + 1, total);
  const options = topics.map(
    (topic, i) => `<option>${i + 1}. ${topic}</option>`,
  );
  const maps = topics.map((topic, i) => world(topic, i, cleared, current));

  return `
    <div class="map-tools">
      ${size()}
      <label>World
        <select id="world-select" onchange="jumpWorld(this.selectedIndex)">
          ${options.join("")}
        </select>
      </label>
      <div class="map-total">${icon("star")} <b>${cleared} / ${total}</b> <span>levels cleared</span></div>
      <button class="primary" onclick="focusLevel(true)">
        ${icon("target")} ${cleared === total ? "Final level" : "Level " + current}
      </button>
    </div>
    <div id="worlds">${maps.join("")}</div>`;
}

function world(topic, index, cleared, current) {
  const start = index * 10 + 1;
  const worldCleared = Math.max(0, Math.min(10, cleared - index * 10));
  const image = scenes[topic];

  // Mirror every other world so each trail starts near the previous finish.
  const points = index % 2 ? stops.map(([x, y]) => [100 - x, y]) : stops;
  const trail = points.map(([x, y]) => `${x},${y}`).join(" ");
  const buttons = points.map((point, step) =>
    levelButton(start + step, step, point, cleared, current),
  );

  return `
    <section class="world" id="world-${index}" aria-label="World ${index + 1}, ${topic}">
      <picture>
        <source media="(max-width: 740px)" srcset="images/${image}-tall.webp">
        <img class="landscape" loading="lazy" src="images/${image}.webp" alt="">
      </picture>
      <div class="world-sign">
        <span>World ${index + 1}</span>
        <h2>${topic}</h2>
      </div>
      <div class="route">
        <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points="${trail}"/>
          <polyline class="dashes" points="${trail}"/>
        </svg>
        ${buttons.join("")}
      </div>
      <div class="world-score">
        ${icon("star")} ${worldCleared} / 10 cleared · ${icon("crown")} Hard finale
      </div>
    </section>`;
}

// Labels match the four Easy, five Medium and one Hard level in server.py.
function levelButton(number, step, [x, y], cleared, current) {
  const done = number <= cleared;
  const locked = number > current;
  const finale = step === 9;
  const status = done ? "Cleared, replay" : locked ? "Locked" : "Play";
  const difficulty = finale ? "Hard" : step < 4 ? "Easy" : "Medium";
  const label = `Level ${number} · ${difficulty} · ${status}`;
  const badge = done ? "star" : locked ? "lock" : "play";

  return `
    <button class="stop ${done ? "cleared" : ""} ${finale ? "finale" : ""}"
      style="left:${x}%; top:${y}%"
      ${locked ? "disabled" : ""}
      ${number === current ? 'id="current" aria-current="step"' : ""}
      aria-label="${label}" title="${label}"
      onclick="api('solo', {n, number: ${number}})">
      ${number}
      ${number === current ? `<span class="map-pin" aria-hidden="true">${avatars[me.avatar]}</span>` : ""}
      ${finale ? `<span class="map-crown">${icon("crown")}</span>` : ""}
      <span class="stop-badge">${icon(badge)}</span>
    </button>`;
}

// All scroll positions leave space for the sticky board and world controls.
function worldTop(section) {
  return (
    section.getBoundingClientRect().top + scrollY - $(".map-tools").offsetHeight
  );
}

function jumpWorld(index) {
  // Jump directly so previewing a distant world doesn't load every scene en route.
  window.scrollTo({
    top: worldTop($("#world-" + index)),
    behavior: "instant",
  });
}

function focusLevel(requested) {
  const level = $("#current");
  const section = level.closest(".world");
  let top = section.id === "world-0" ? 0 : worldTop(section);

  // Show the whole scene when possible. Center low levels on shorter screens.
  const box = level.getBoundingClientRect();
  if (box.bottom + scrollY - top > innerHeight - 24) {
    top = box.top + scrollY - (innerHeight + $(".map-tools").offsetHeight) / 2;
  }

  window.scrollTo({
    top,
    behavior: requested && motion ? "smooth" : "instant",
  });
  if (requested) level.focus({ preventScroll: true });
  syncWorld();
}

// Keep the dropdown in step when the player scrolls by hand.
function syncWorld() {
  if (!$("#worlds")) return;
  const line = $(".map-tools").getBoundingClientRect().bottom + innerHeight / 4;
  const sections = all(".world");
  const index = sections.findIndex(
    (section) => section.getBoundingClientRect().bottom > line,
  );
  if (index === -1) return;

  $("#world-select").selectedIndex = index;
  const previous = $(".active-world");
  if (previous !== sections[index]) {
    previous?.classList.remove("active-world");
    sections[index].classList.add("active-world");
  }
}

window.addEventListener("scroll", syncWorld, { passive: true });
window.addEventListener("resize", syncWorld);
