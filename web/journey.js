// Percent coordinates drive both the SVG road and the real, focusable buttons.
const stops = [
  [17, 29],
  [43, 31],
  [70, 28],
  [85, 44],
  [64, 54],
  [39, 51],
  [15, 60],
  [23, 79],
  [50, 84],
  [79, 79],
];
// The topic selects the artwork and effect independently of the unlock order.
const scenes = {
  Everyday: [
    "breakfast",
    "#ad4826",
    '<path fill="#fff9aa" stroke="#eda42b" d="M24 1Q27 21 44 24Q27 27 24 47Q21 27 4 24Q21 21 24 1"/>',
  ],
  Community: [
    "town",
    "#be3846",
    '<path fill="none" stroke="#70405e" d="M24 26q-6 5 0 10t0 10"/><path fill="currentColor" stroke="#fff" d="M24 29C7 22 8 2 24 2S41 22 24 29l3 3h-6Z"/><path stroke="white" stroke-width="3" d="M17 11l2-3"/>',
  ],
  Animals: [
    "jungle",
    "#137049",
    '<g class="wings" fill="currentColor" stroke="#563354" stroke-width="2"><path d="M24 25C4 -10 -6 19 13 27C3 38 17 45 24 30C31 45 45 38 35 27C54 19 44 -10 24 25Z"/><path fill="none" stroke="#fff" d="M8 16l6 5m26-5-6 5"/></g><path fill="none" stroke="#493047" stroke-width="3" d="M20 14l4 7 4-7m-4 7v12"/>',
  ],
  Mammals: [
    "savanna",
    "#994a20",
    '<g fill="#794321" stroke="#ffe3a0" stroke-width="2"><ellipse cx="10" cy="18" rx="5" ry="7"/><ellipse cx="19" cy="10" rx="5" ry="7"/><ellipse cx="30" cy="10" rx="5" ry="7"/><ellipse cx="39" cy="18" rx="5" ry="7"/><path d="M24 20C15 20 1 39 13 41Q24 39 35 41C47 39 33 20 24 20Z"/></g>',
  ],
  Earth: [
    "volcano",
    "#ae3e26",
    '<path fill="#ff7028" d="M24 45Q0 37 23 2Q22 22 34 16Q45 38 24 45"/><path fill="#fff79d" d="M24 42Q14 38 26 23Q35 37 24 42"/>',
  ],
  Maths: [
    "geometry",
    "#086a84",
    '<path fill="currentColor" stroke="#fff" stroke-width="2" d="M24 3 44 14V34L24 45 4 34V14Z"/><path fill="#fff8" d="M24 3 44 14 24 25 4 14Z"/><path fill="#39135a50" d="M44 14 24 25V45L44 34Z"/>',
  ],
  Physics: [
    "space",
    "#5333ac",
    '<path fill="#b7efff" d="M3 44 46 2 10 46Z"/><circle fill="white" cx="7" cy="42" r="5"/>',
  ],
  Chemistry: [
    "lab",
    "#007381",
    '<circle fill="#86ffff55" stroke="#e5ffff" stroke-width="2" cx="24" cy="24" r="20"/><path fill="none" stroke="white" stroke-width="4" d="M10 21Q11 13 20 10"/><path fill="none" stroke="#ffb8ff" stroke-width="3" d="M38 28Q36 36 28 38"/>',
  ],
  Games: [
    "chess",
    "#9e2441",
    '<rect fill="#db2446" stroke="#8b173c" stroke-width="3" x="5" y="5" width="38" height="38" rx="9"/><g fill="white"><circle cx="14" cy="14" r="4"/><circle cx="24" cy="24" r="4"/><circle cx="34" cy="34" r="4"/></g>',
  ],
  "Prompt engineering": [
    "studio",
    "#47339b",
    '<path fill="#26366f" stroke="#62fcff" stroke-width="2" d="M3 14Q3 8 10 8H38Q45 8 45 14V29Q45 35 38 35H22L12 42V35Q3 35 3 29Z"/><g fill="#80ffff"><circle cx="14" cy="22" r="3"/><circle cx="24" cy="22" r="3"/><circle cx="34" cy="22" r="3"/></g>',
  ],
};

function scenery(name, motif) {
  return `<picture aria-hidden="true">
  <source media="(max-width:740px)" srcset="${name}-tall.webp">
  <img class="landscape" loading="lazy" src="${name}.webp" alt="">
  </picture>
  <div class="effects" aria-hidden="true">
  ${Array.from({ length: 4 }, () => `<svg viewBox="0 0 48 48">${motif}</svg>`).join("")}
  </div>`;
}

// A cubic through each pair of stops, tangent to the neighbouring pairs.
function road(points) {
  let d = "M" + points[0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      before = points[i - 2] || a,
      after = points[i + 1] || b;
    const start = a.map((v, j) => v + (b[j] - before[j]) / 6);
    const end = b.map((v, j) => v - (after[j] - a[j]) / 6);
    d += " C" + start + " " + end + " " + b;
  }
  return d;
}
function levelButton(number, step, point, completed) {
  const done = number <= completed,
    locked = number > completed + 1,
    finale = step === 9;
  const current = number === Math.min(completed + 1, 100);
  const status = done ? "Cleared, replay" : locked ? "Locked" : "Play";
  const difficulty = finale ? "Hard" : step < 4 ? "Easy" : "Medium";
  const label = "Level " + number + " · " + difficulty + " · " + status;
  return `<button class="stop ${done ? "cleared" : ""} ${finale ? "finale" : ""}"
 style="left:${point[0]}%;top:${point[1]}%;--i:${step}" ${locked ? "disabled" : ""}
 ${current ? 'id="current" aria-current="step"' : ""}
 aria-label="${label}" title="${label}" onclick="api('solo',{n,number:${number}})">
 ${number}
 ${current ? `<span class="map-pin" aria-hidden="true">${avatars[me.avatar]}</span>` : ""}
 ${finale ? `<span class="map-crown">${icon("crown")}</span>` : ""}
 <span class="stop-badge">${icon(done ? "star" : locked ? "lock" : "play")}</span></button>`;
}
function world(topic, index, completed) {
  const start = index * 10 + 1;
  const points = stops.map(([x, y]) => [index % 2 ? 100 - x : x, y]);
  const d = road(points);
  const cleared = Math.max(0, Math.min(10, completed - index * 10));
  const [name, ink, motif] = scenes[topic];
  return `<section class="world ${name}${index % 2 ? " odd" : ""}" id="world-${index}" aria-label="World ${index + 1}, ${topic}" style="--ink:${ink}">
 ${scenery(name, motif)}
 <div class="world-sign"><small>World ${index + 1}</small><h2>${topic}</h2></div>
 <div class="route reveal">
 <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 <path class="edge" d="${d}"/><path class="icing" d="${d}"/><path class="dashes" d="${d}"/>
 </svg>
 ${points.map((p, j) => levelButton(start + j, j, p, completed)).join("")}
 </div>
 <div class="world-score">${icon("star")} ${cleared} / 10 cleared <span>·</span> ${icon("crown")} Hard finale</div>
 </section>`;
}
function journey() {
  const completed = Object.keys(state.records).filter((k) =>
    k.startsWith("s-" + n + "-"),
  ).length;
  const current = Math.min(completed + 1, 100);
  return `<div class="map-tools">
 ${size()}
 <label>World<select id="world-select" onchange="jumpWorld(this.selectedIndex)">
 ${topics.map((t, i) => `<option>${i + 1}. ${t}</option>`).join("")}
 </select></label>
 <div class="map-total">${icon("star")} <b>${completed} / 100</b> <span>cleared</span></div>
 <button class="primary" onclick="focusLevel(true)">${icon("target")} ${completed === 100 ? "Final level" : "Level " + current}</button>
 </div>
 <div id="worlds">${topics.map((t, i) => world(t, i, completed)).join("")}</div>`;
}
function jumpWorld(i) {
  $("#world-" + i).scrollIntoView({
    block: "start",
    behavior: motion ? "smooth" : "instant",
  });
}
function focusLevel(requested) {
  const node = $("#current");
  const world = node.closest(".world");
  const top = $(".map-tools").offsetHeight;
  const box = node.getBoundingClientRect();
  // Keep the title and scenery visible when the current button fits on screen.
  const start =
    world === $("#world-0")
      ? 0
      : world.getBoundingClientRect().top + scrollY - top;
  const offset =
    box.bottom + scrollY - start < innerHeight - 22
      ? start
      : box.top + scrollY - (innerHeight + top) / 2;
  window.scrollTo({
    top: offset,
    behavior: requested && motion ? "smooth" : "instant",
  });
  if (requested) node.focus({ preventScroll: true });
  syncWorld();
}
function syncWorld() {
  if (!$("#worlds")) return;
  const line =
    $(".map-tools").getBoundingClientRect().bottom + innerHeight * 0.24;
  const i = all(".world").findIndex(
    (el) => el.getBoundingClientRect().bottom > line,
  );
  const atEnd =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  const index = i < 0 || atEnd ? topics.length - 1 : i;
  $("#world-select").selectedIndex = index;
  const active = $("#world-" + index);
  // The entrance plays once per world, not every time it scrolls back.
  active.classList.add("lit");
  if (!active.classList.contains("active-world")) {
    $(".active-world")?.classList.remove("active-world");
    active.classList.add("active-world");
  }
}
window.addEventListener("scroll", syncWorld, { passive: true });
window.addEventListener("resize", syncWorld);

