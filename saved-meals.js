(() => {
  "use strict";

  const panel = document.getElementById("saved-meals");
  const form = document.getElementById("saved-meal-form");
  const source = document.getElementById("saved-meal-foods");
  const empty = document.getElementById("saved-meal-empty");
  const list = document.getElementById("saved-meal-list");
  const numbers = new Intl.NumberFormat(undefined, {maximumFractionDigits: 2});
  const key = () => "lp2_saved_meals:" + (window.__lpUser?.uid || "guest");
  const meals = () => ld(key()) || [];

  function store(next) {
    try {
      localStorage.setItem(key(), JSON.stringify(next));
      return true;
    } catch {
      toast("This browser could not save the meal.");
      return false;
    }
  }

  let displayedFoods = [];

  function showChoices() {
    const selected = new Set([...source.querySelectorAll("input:checked")].map(input => displayedFoods[Number(input.value)]));
    displayedFoods = D.log.slice();
    source.replaceChildren();
    for (const [index, food] of displayedFoods.entries()) {
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = "food";
      checkbox.value = String(index);
      checkbox.checked = selected.has(food);
      label.append(checkbox, " " + food.n + " · " + numbers.format(food.q * food.k) + " kcal");
      const row = document.createElement("div");
      row.append(label);
      source.append(row);
    }
    form.hidden = !D.log.length;
    empty.hidden = Boolean(D.log.length);
  }

  function useMeal(meal) {
    const before = tot();
    const updated = D.log.map(item => ({...item}));
    for (const item of meal.items) {
      const current = updated.find(food =>
        ["n", "k", "p", "c", "f"].every(field => food[field] === item[field]) &&
        (food.butterPerServing || 0) === (item.butterPerServing || 0) &&
        food.measure?.unit === item.measure?.unit && food.measure?.amount === item.measure?.amount);
      if (!current) {
        updated.push({...item});
        continue;
      }
      const amount = Number((current.q + item.q).toPrecision(15));
      if (!Number.isFinite(amount) || !["k", "p", "c", "f"].every(field => Number.isFinite(amount * item[field]))) {
        toast("This meal would make the logged quantity too large.");
        return;
      }
      current.q = amount;
    }
    D.log = updated;
    renderDay();
    toast(meal.name + " added to today’s food log");
    showFoodLogCheck(before);
  }

  function renderMeals() {
    list.replaceChildren();
    for (const meal of meals()) {
      const article = document.createElement("article");
      article.className = "card";
      article.innerHTML = '<h3></h3><p class="small"></p><div class="food-quantity">' +
        '<button class="add" type="button">Log meal</button><button class="menu" type="button">Remove meal</button></div>';
      article.querySelector("h3").textContent = meal.name;
      const calories = meal.items.reduce((total, item) => total + item.k * item.q, 0);
      article.querySelector("p").textContent =
        numbers.format(calories) + " kcal · " + meal.items.map(item => item.n).join(", ");
      const [log, remove] = article.querySelectorAll("button");
      log.onclick = () => {
        if (meals().some(saved => saved.id === meal.id)) useMeal(meal);
      };
      remove.onclick = () => {
        if (window.confirm("Remove this saved meal?") && store(meals().filter(saved => saved.id !== meal.id))) {
          renderMeals();
          panel.querySelector("summary").focus();
        }
      };
      list.append(article);
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = form.elements.mealName.value.trim();
    const items = [...source.querySelectorAll("input:checked")].map(input => displayedFoods[Number(input.value)]).filter(Boolean);
    if (!name || !items.length) {
      toast("Enter a meal name and select at least one food.");
      return;
    }
    if (!store([...meals(), {id: crypto.randomUUID(), name, items}])) return;
    form.reset();
    renderMeals();
    toast("Saved " + name);
  });
  window.addEventListener("lp-render", showChoices);
  window.addEventListener("lp-auth", () => {showChoices();renderMeals();});
  showChoices();
  renderMeals();
})();
