const front = {
  "Shoulders": [
    "28% 24%, 40% 20%, 35% 32%, 24% 37%, 25% 30%",
    "72% 24%, 60% 20%, 65% 32%, 76% 37%, 75% 30%",
  ],
  "Chest": ["41% 21%, 50% 24%, 59% 21%, 64% 35%, 55% 38%, 45% 38%, 36% 35%"],
  "Biceps": [
    "23% 39%, 33% 34%, 28% 44%, 24% 51%, 18% 50%",
    "77% 39%, 67% 34%, 72% 44%, 76% 51%, 82% 50%",
  ],
  "Core": ["42% 40%, 58% 40%, 63% 52%, 55% 59%, 50% 61%, 45% 59%, 37% 52%"],
  "Quads": [
    "36% 55%, 47% 61%, 46% 73%, 43% 81%, 38% 80%, 34% 67%",
    "64% 55%, 53% 61%, 54% 73%, 57% 81%, 62% 80%, 66% 67%",
  ],
  "Calves": [
    "39% 83%, 45% 83%, 44% 94%, 41% 94%",
    "61% 83%, 55% 83%, 56% 94%, 59% 94%",
  ],
};
const back = {
  "Shoulders": front.Shoulders,
  "Upper back": ["43% 18%, 50% 16%, 57% 18%, 65% 34%, 56% 41%, 44% 41%, 35% 34%"],
  "Triceps": front.Biceps,
  "Lower back": ["39% 39%, 45% 43%, 55% 43%, 61% 39%, 62% 50%, 50% 54%, 38% 50%"],
  "Glutes": ["36% 52%, 50% 55%, 64% 52%, 66% 61%, 56% 65%, 50% 63%, 44% 65%, 34% 61%"],
  "Hamstrings": [
    "34% 64%, 46% 67%, 44% 79%, 39% 81%, 36% 76%",
    "66% 64%, 54% 67%, 56% 79%, 61% 81%, 64% 76%",
  ],
  "Calves": front.Calves,
};
const form = document.querySelector("#muscle-controls");
const map = document.querySelector("#muscle-map");
const muscles = document.querySelector("#muscle-options");
const equipment = document.querySelector("#muscle-equipment");
const results = document.querySelector("#muscle-results-title");
const status = document.querySelector("#muscle-count");
const cards = [...document.querySelectorAll("#exercise-list details")];
const views = [...document.querySelectorAll("[data-muscle-view]")];
const groups = [...new Set([...Object.keys(front), ...Object.keys(back)])];
let side = "front";
let selected = "";

function button(name, extra = {}) {
  const element = document.createElement("button");
  element.type = "button";
  element.dataset.muscle = name;
  element.setAttribute("aria-pressed", "false");
  if (extra.points) {
    const vertices = extra.points.split(",").map(point => point.match(/\d+/g).map(Number));
    const xs = vertices.map(([x]) => x);
    const ys = vertices.map(([, y]) => y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const width = Math.max(...xs) - left;
    const height = Math.max(...ys) - top;
    Object.assign(element.style, {
      inset: "auto",
      left: left + "%",
      top: top + "%",
      width: width + "%",
      height: height + "%",
      clipPath: `polygon(${vertices.map(([x, y]) => `${(x - left) / width * 100}% ${(y - top) / height * 100}%`).join(",")})`,
    });
    element.setAttribute("aria-label", name);
    if (extra.duplicate) {
      element.tabIndex = -1;
      element.setAttribute("aria-hidden", "true");
    }
  } else {
    element.textContent = name || "All muscles";
  }
  return element;
}

function showResults() {
  const gear = equipment.value;
  let count = 0;
  for (const card of cards) {
    card.hidden = Boolean(selected && !card.dataset.groups.split("|").includes(selected)) ||
      Boolean(gear && card.dataset.equipment !== gear);
    if (!card.hidden) count++;
  }
  for (const choice of form.querySelectorAll("[data-muscle]")) {
    choice.setAttribute("aria-pressed", String(choice.dataset.muscle === selected));
  }
  results.textContent = selected ? `${selected} exercises` : "All exercises";
  status.textContent = count === 0 ? "No matches. Try a different equipment filter."
    : `${count} ${count === 1 ? "exercise" : "exercises"}`;
}

function drawMap() {
  map.querySelectorAll("button").forEach(element => element.remove());
  const regions = side === "front" ? front : back;
  map.setAttribute("aria-label", `Body map, ${side} view`);
  for (const [name, shapes] of Object.entries(regions)) {
    map.append(...shapes.map((points, index) => button(name, { points, duplicate: index > 0 })));
  }
  for (const view of views) view.setAttribute("aria-pressed", String(view.dataset.muscleView === side));
}

muscles.append(...["", ...groups].map(name => button(name)));
form.addEventListener("click", event => {
  const choice = event.target.closest("button");
  if (!choice) return;
  if (choice.dataset.muscleView) {
    side = choice.dataset.muscleView;
    if (selected && !(selected in (side === "front" ? front : back))) selected = "";
    drawMap();
  } else if ("muscle" in choice.dataset) {
    selected = choice.dataset.muscle;
    if (selected && !(selected in (side === "front" ? front : back))) {
      side = selected in front ? "front" : "back";
      drawMap();
    }
  }
  showResults();
});
equipment.addEventListener("change", showResults);
drawMap();
showResults();
form.hidden = false;
status.hidden = false;
