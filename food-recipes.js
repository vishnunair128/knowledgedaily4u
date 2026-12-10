(() => {
  "use strict";

  const form = document.getElementById("recipe-form");
  const ingredients = document.getElementById("recipe-ingredients");
  const list = document.getElementById("recipe-list");
  const addIngredient = document.getElementById("recipe-add-ingredient");
  const catalogue = new Map([...ALL].sort((a, b) => a.n.localeCompare(b.n)).map(food => [food.n, food]));
  const nutrients = ["k", "p", "c", "f"];
  const format = new Intl.NumberFormat(undefined, {maximumFractionDigits: 2});
  const ingredientFormat = new Intl.NumberFormat(undefined, {maximumSignificantDigits: 6});

  const storageKey = () => "lp2_recipes:" + (window.__lpUser?.uid || "guest");
  const recipes = () => ld(storageKey()) || [];

  function storeRecipes(value) {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(value));
      return true;
    } catch {
      toast("This browser could not save the recipe.");
      return false;
    }
  }

  function addRow() {
    const row = document.createElement("fieldset");
    row.className = "food-quantity";
    row.innerHTML = '<label>Ingredient <select name="ingredient" required></select></label>' +
      '<label>Amount <input name="amount" type="number" min="0.01" max="1000000" step="any" inputmode="decimal" value="1" required></label>' +
      '<label>Unit <select name="unit"></select></label><button type="button" class="menu">Remove ingredient</button>';
    const [food, amount, unit] = row.querySelectorAll("select,input");
    food.append(new Option("Choose a food", ""));
    for (const name of catalogue.keys()) food.append(new Option(name, name));

    function updateUnits() {
      const ingredient = catalogue.get(food.value);
      const measure = servingMeasure(ingredient?.s || "");
      unit.replaceChildren(new Option(ingredient ? "Servings (" + ingredient.s + ")" : "Servings", "servings"));
      if (measure) unit.append(new Option(measure.unit, measure.unit));
      amount.value = "1";
    }

    food.addEventListener("change", updateUnits);
    row.querySelector("button").addEventListener("click", () => {
      row.remove();
      if (!ingredients.children.length) addRow();
    });
    ingredients.append(row);
    updateUnits();
    return food;
  }

  function recipeScale(recipe) {
    const scale = document.createElement("details");
    scale.innerHTML = '<summary>Scale recipe</summary><label>Servings to make ' +
      '<input type="number" min="0.01" max="10000" step="any" inputmode="decimal"></label><ul aria-live="polite"></ul>';
    const amount = scale.querySelector("input");
    const ingredients = scale.querySelector("ul");
    amount.value = String(recipe.yield);
    function update() {
      const servings = amount.valueAsNumber;
      ingredients.replaceChildren();
      if (!amount.validity.valid || !Number.isFinite(servings)) return;
      for (const ingredient of recipe.ingredients) {
        const li = document.createElement("li");
        const quantity = ingredient.amount * servings / recipe.yield;
        li.textContent = ingredient.name + " · " + ingredientFormat.format(quantity) + " " + ingredient.unit;
        ingredients.append(li);
      }
    }
    amount.addEventListener("input", update);
    update();
    return scale;
  }

  function render() {
    list.replaceChildren();
    for (const recipe of recipes()) {
      const item = document.createElement("form");
      item.className = "card";
      item.innerHTML = '<h3></h3><p class="small"></p><p class="small"></p><div class="food-quantity">' +
        '<label>Servings eaten <input name="servings" type="number" min="0.01" max="1000" step="any" inputmode="decimal" value="1" required></label>' +
        '<button class="add" type="submit">Log serving</button>' +
        '<button class="menu" type="button">Remove recipe</button></div>';
      item.querySelector("h3").textContent = recipe.name;
      const [nutrition, contents] = item.querySelectorAll("p");
      nutrition.textContent = "Per serving · " + [
        [recipe.k, "kcal"], [recipe.p, "g protein"], [recipe.c, "g carbs"], [recipe.f, "g fat"],
      ].map(([value, label]) => format.format(value) + " " + label).join(" · ");
      contents.textContent = "Makes " + format.format(recipe.yield) + " servings · " +
        recipe.ingredients.map(({name, amount, unit}) => name + " (" + format.format(amount) + " " + unit + ")").join(", ");
      item.addEventListener("submit", event => {
        event.preventDefault();
        if (!recipes().some(saved => saved.id === recipe.id)) return;
        const before = tot();
        if (addItem(recipe.name + " (recipe)", recipe.k, recipe.p, recipe.c, recipe.f, item.elements.servings.valueAsNumber)) {
          showFoodLogCheck(before);
        }
      });
      item.querySelector('button[type="button"]').addEventListener("click", () => {
        if (!window.confirm("Remove this saved recipe? Foods you already logged will stay in your diary.")) return;
        if (!storeRecipes(recipes().filter(saved => saved.id !== recipe.id))) return;
        render();
        addIngredient.focus();
      });
      const card = document.createElement("div");
      card.append(item, recipeScale(recipe));
      list.append(card);
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = form.elements.recipeName.value.trim();
    const yieldCount = form.elements.yield.valueAsNumber;
    if (!name || !Number.isFinite(yieldCount) || yieldCount < 0.01) {
      toast("Enter a recipe name and the number of servings it makes.");
      return;
    }
    const totals = {k: 0, p: 0, c: 0, f: 0};
    const rows = [];
    for (const row of ingredients.children) {
      const [ingredient, amount, unit] = row.querySelectorAll("select,input");
      const food = catalogue.get(ingredient.value);
      if (!food) return;
      const servings = toServings(amount.valueAsNumber, unit.value, servingMeasure(food.s));
      if (!Number.isFinite(servings) || servings <= 0) return;
      for (const key of nutrients) totals[key] += food[key] * servings;
      rows.push({name: food.n, amount: amount.valueAsNumber, unit: unit.value});
    }
    if (!rows.length) return;
    for (const key of nutrients) totals[key] /= yieldCount;
    const saved = recipes();
    if (!storeRecipes([...saved, {id: crypto.randomUUID(), name, yield: yieldCount, ingredients: rows, ...totals}])) return;
    form.reset();
    ingredients.replaceChildren();
    addRow();
    render();
    toast("Saved " + name);
  });
  addIngredient.addEventListener("click", () => addRow().focus());
  window.addEventListener("lp-auth", render);
  addRow();
  render();
})();
