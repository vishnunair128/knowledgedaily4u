// Hotspot centers in the cropped artwork's 195 × 346 coordinate space.
const front = {
  "Shoulders": [63, 70],
  "Chest": [121, 89],
  "Biceps": [54, 108],
  "Core": [100, 138],
  "Quads": [77, 202],
};
const back = {
  "Shoulders": [129, 78],
  "Upper back": [94, 91],
  "Triceps": [53, 116],
  "Lower back": [99, 142],
  "Glutes": [120, 169],
  "Hamstrings": [81, 214],
  "Calves": [118, 275],
};

const form = document.querySelector("#muscle-controls");
const map = document.querySelector("#muscle-map");
const muscles = document.querySelector("#muscle-options");
const equipment = document.querySelector("#muscle-equipment");
const muscleFilter = document.createElement("label");
muscleFilter.className = "muscles-phone-filter";
muscleFilter.textContent = "Muscle";
const muscleSelect = document.createElement("select");
muscleFilter.append(muscleSelect);
muscles.after(muscleFilter);

const results = document.querySelector("#muscle-results-title");
const status = document.querySelector("#muscle-count");
const cards = [...document.querySelectorAll("#exercise-list details")];
const views = [...document.querySelectorAll("[data-muscle-view]")];
const groups = [...new Set([...Object.keys(front), ...Object.keys(back)])];
let side = "front";
let selected = "";

function button(name, position) {
  const element = document.createElement("button");
  element.type = "button";
  element.dataset.muscle = name;
  element.setAttribute("aria-pressed", "false");
  if (position) {
    const [x, y] = position;
    element.style.left = `${x / 195 * 100}%`;
    element.style.top = `${y / 346 * 100}%`;
    element.setAttribute("aria-label", name);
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
  muscleSelect.value = selected;
  results.textContent = selected ? `${selected} exercises` : "All exercises";
  status.textContent = count === 0 ? "No matches. Try a different equipment filter."
    : `${count} ${count === 1 ? "exercise" : "exercises"}`;
}

function drawMap() {
  map.querySelectorAll("button").forEach(element => element.remove());
  const regions = side === "front" ? front : back;
  map.setAttribute("aria-label", `Body map, ${side} view`);
  for (const image of map.querySelectorAll("[data-anatomy-view]")) {
    image.hidden = image.dataset.anatomyView !== side;
  }
  for (const [name, position] of Object.entries(regions)) map.append(button(name, position));
  for (const view of views) view.setAttribute("aria-pressed", String(view.dataset.muscleView === side));
}

function selectMuscle(name) {
  selected = name;
  if (selected && !(selected in (side === "front" ? front : back))) {
    side = selected in front ? "front" : "back";
    drawMap();
  }
  showResults();
}

muscles.append(...["", ...groups].map(name => button(name)));
muscleSelect.append(...["", ...groups].map(name => new Option(name || "All muscles", name)));
muscleSelect.addEventListener("change", () => selectMuscle(muscleSelect.value));
form.addEventListener("click", event => {
  const choice = event.target.closest("button");
  if (!choice) return;
  if (choice.dataset.muscleView) {
    side = choice.dataset.muscleView;
    if (selected && !(selected in (side === "front" ? front : back))) selected = "";
    drawMap();
    showResults();
  } else if ("muscle" in choice.dataset) {
    selectMuscle(choice.dataset.muscle);
  }
});
equipment.addEventListener("change", showResults);
drawMap();
showResults();
form.hidden = false;
status.hidden = false;
