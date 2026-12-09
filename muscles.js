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

function addExerciseDemos(cards) {
  let activeDemo;
  for (const card of cards) {
    const videoId = card.dataset.video;
    if (!videoId) continue;
    const summary = card.querySelector("summary");
    const title = summary.firstChild.textContent.trim();
    const section = document.createElement("div");
    section.className = "exercise-demo";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu";
    button.textContent = "Play demo";
    button.setAttribute("aria-label", "Play " + title + " demo");
    button.setAttribute("aria-pressed", "false");
    const media = document.createElement("div");
    media.className = "exercise-demo-media";
    media.hidden = true;
    const link = document.createElement("a");
    link.className = "small";
    link.href = "https://www.youtube.com/watch?v=" + videoId;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Watch on YouTube";
    link.setAttribute("aria-label", "Watch " + title + " on YouTube (opens in a new tab)");
    media.append(link);
    section.append(button,media);
    summary.after(section);

    function stop() {
      media.hidden = true;
      media.querySelector("iframe")?.remove();
      button.textContent = "Play demo";
      button.setAttribute("aria-label", "Play " + title + " demo");
      button.setAttribute("aria-pressed", "false");
      if (activeDemo === stop) activeDemo = null;
    }
    button.addEventListener("click", () => {
      if (activeDemo === stop) {
        stop();
        return;
      }
      activeDemo?.();
      activeDemo = stop;
      media.hidden = false;
      if (media.clientWidth >= 200) {
        const player = document.createElement("iframe");
        player.title = title + " form demonstration";
        player.src = "https://www.youtube-nocookie.com/embed/" + videoId + "?autoplay=1";
        player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        player.allowFullscreen = true;
        player.referrerPolicy = "strict-origin-when-cross-origin";
        media.prepend(player);
      }
      button.textContent = "Stop demo";
      button.setAttribute("aria-label", "Stop " + title + " demo");
      button.setAttribute("aria-pressed", "true");
    });
    card.addEventListener("toggle", () => {
      if (!card.open && activeDemo === stop) stop();
    });
  }
}

function initMuscles(root, onLog) {
  const form = root.querySelector("#muscle-controls");
  const map = root.querySelector("#muscle-map");
  const muscles = root.querySelector("#muscle-options");
  const equipment = root.querySelector("#muscle-equipment");
  const muscleFilter = document.createElement("label");
  muscleFilter.className = "muscles-phone-filter";
  muscleFilter.textContent = "Muscle";
  const muscleSelect = document.createElement("select");
  muscleFilter.append(muscleSelect);
  muscles.after(muscleFilter);

  const results = root.querySelector("#muscle-results-title");
  const status = root.querySelector("#muscle-count");
  const cards = [...root.querySelectorAll("#exercise-list details")];
  addExerciseDemos(cards);
  const views = [...root.querySelectorAll("[data-muscle-view]")];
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

  if (onLog) {
    for (const card of cards) {
      const title = card.querySelector("summary").firstChild.textContent.trim();
      const log = document.createElement("form");
      log.className = "muscle-log";
      log.innerHTML = '<label>Minutes<input type="number" inputmode="numeric" min="1" max="120" step="1" required></label>'
        + '<button type="submit" class="add">Log exercise</button>'
        + '<p class="small">Calories use the strength-training estimate.</p>';
      const duration = log.querySelector("input");
      duration.setAttribute("aria-label", "Minutes for " + title);
      log.addEventListener("submit", event => {
        event.preventDefault();
        if (onLog(title, duration.valueAsNumber)) log.reset();
      });
      card.append(log);
    }
  }
}

const explorer = document.getElementById("home-muscle-explorer");
if (explorer) {
  const content = document.getElementById("home-muscle-results");
  const message = document.getElementById("home-muscle-status");
  let loading = false;
  explorer.addEventListener("toggle", async () => {
    if (!explorer.open || loading || content.firstElementChild) return;
    loading = true;
    message.hidden = false;
    message.textContent = "Loading exercises…";
    try {
      const response = await fetch("muscles.html?v=filmed-demos");
      if (!response.ok) throw new Error("Exercises unavailable");
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const layout = page.querySelector(".muscles-layout");
      if (!layout) throw new Error("Exercise list missing");
      content.append(layout);
      initMuscles(layout, (name, minutes) => {
        const plan = homePlan();
        const uid = window.__lpUser?.uid;
        if (!uid || plan?.uid !== uid || plan.exp <= Date.now()) return false;
        return logWorkout(name, minutes, ACT.find(([activity]) => activity === "Strength training")[1]);
      });
      const picker = layout.querySelector(".muscles-picker");
      const map = document.createElement("details");
      map.className = "home-body-map";
      const label = document.createElement("summary");
      label.textContent = "Show body map";
      const view = picker.querySelector('[role="group"][aria-label="Body view"]');
      map.append(label, view, picker.querySelector("#muscle-map"), picker.querySelector(".muscles-art-credit"));
      picker.querySelector("#muscle-picker-title").parentElement.remove();
      picker.removeAttribute("aria-labelledby");
      picker.setAttribute("aria-label", "Exercise filters");
      picker.append(map);
      message.hidden = true;
    } catch {
      content.replaceChildren();
      message.textContent = "Couldn’t load exercises. Close and reopen Muscle Explorer to retry.";
    } finally {
      loading = false;
    }
  });
} else if (document.getElementById("muscle-controls")) {
  initMuscles(document);
}
