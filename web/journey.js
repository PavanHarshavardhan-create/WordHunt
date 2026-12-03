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
const worldHues = [0, 32, -26, 58, -58, 98, 155, 190, 242, 285];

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
 style="left:${point[0]}%;top:${point[1]}%" ${locked ? "disabled" : ""}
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
  return `<section class="world" id="world-${index}" aria-label="World ${index + 1}, ${topic}" style="--hue:${worldHues[index]}deg">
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
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  const index = i < 0 || atEnd ? topics.length - 1 : i;
  $("#world-select").selectedIndex = index;
  const active = $("#world-" + index);
  if (!active.classList.contains("active-world")) {
    $(".active-world")?.classList.remove("active-world");
    active.classList.add("active-world");
  }
}
window.addEventListener("scroll", syncWorld, { passive: true });
window.addEventListener("resize", syncWorld);
