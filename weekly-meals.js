(() => {
  "use strict";

  const nutrients = ["k", "p", "c", "f"];
  const mealNames = ["Breakfast", "Lunch", "Snack", "Dinner"];
  const goalNames = {lose: "Lose weight", maintain: "Maintain weight", gain: "Gain weight"};
  // Templates use the same portions and nutrition estimates as the Food Log.
  const breakfast = [
    [["Oats porridge with milk", 1.5], ["Banana", 1], ["Curd", 1]],
    [["Idli", 1.5], ["Sambar", 1.5], ["Orange", 1]],
    [["Moong dal chilla", 2], ["Curd", 1], ["Guava", 1]],
    [["Poha", 1], ["Curd", 1], ["Roasted chana", 1]],
    [["Besan chilla", 2], ["Curd", 1], ["Papaya", 1]],
    [["Plain dosa", 2], ["Sambar", 1], ["Orange", 1]],
    [["Upma", 1], ["Milk, toned", 1], ["Guava", 1]],
  ];
  const lunch = [
    [["Roti / chapati", 2], ["Dal", 1.5], ["Mixed veg curry", 1], ["Curd", 1]],
    [["Brown rice", 1], ["Rajma", 1.5], ["Cucumber salad", 1], ["Curd", 1]],
    [["Roti / chapati", 2], ["Chole", 1], ["Mixed veg salad", 1], ["Curd", 1]],
    [["White rice", 1], ["Soya chunks", 1.5], ["Mixed veg curry", 1], ["Curd", 1]],
    [["Roti / chapati", 2], ["Palak paneer", 1], ["Cucumber salad", 1], ["Curd", 1]],
    [["Brown rice", 1], ["Dal", 1.5], ["Bhindi fry", 1], ["Curd", 1]],
    [["Roti / chapati", 2], ["Tofu", 2], ["Mixed veg curry", 1], ["Buttermilk", 1]],
  ];
  const snack = [
    [["Apple", 1], ["Roasted chana", 1]], [["Papaya", 1], ["Almonds", 1], ["Curd", 1]],
    [["Banana", 1], ["Milk, toned", 1]], [["Orange", 1], ["Roasted makhana", 1], ["Curd", 1]],
    [["Guava", 1], ["Peanuts", 1]], [["Apple", 1], ["Buttermilk", 1], ["Roasted chana", 1]],
    [["Papaya", 1], ["Milk, toned", 1], ["Almonds", 1]],
  ];
  const dinner = [
    [["Brown rice", 1], ["Tofu", 2], ["Bhindi fry", 1], ["Mixed veg salad", 1]],
    [["Roti / chapati", 2], ["Palak paneer", 1], ["Mixed veg salad", 1], ["Curd", 1]],
    [["White rice", 1], ["Sambar", 1.5], ["Tofu", 1.5], ["Cucumber salad", 1]],
    [["Roti / chapati", 2], ["Rajma", 1], ["Bhindi fry", 1], ["Tofu", 1]],
    [["Brown rice", 1], ["Soya chunks", 1.5], ["Mixed veg curry", 1], ["Cucumber salad", 1]],
    [["Roti / chapati", 2], ["Tofu", 1.5], ["Aloo gobi", 1], ["Curd", 1]],
    [["White rice", 1], ["Chole", 1], ["Mixed veg salad", 1], ["Soya chunks", 1]],
  ];
  const mixedDinner = [
    ["Fish curry", 1], ["Chicken curry", 1], ["Grilled chicken breast", 1.25],
    ["Egg curry", 1], ["Fish curry", 1], ["Tandoori chicken", 1], ["Grilled chicken breast", 1.25],
  ];

  const zero = () => ({k: 0, p: 0, c: 0, f: 0});
  function totals(items) {
    const result = zero();
    for (const {food, quarters} of items) {
      for (const key of nutrients) result[key] += food[key] * quarters / 4;
    }
    return result;
  }

  function fitPortions(foods, templates, target) {
    const groups = templates.map(meal => meal.map(([name, servings]) => ({
      food: foods.get(name), base: servings * 4, quarters: servings * 4,
    })));
    const items = groups.flat();
    const weights = [12, 1.5, 1, 1];
    function score() {
      const actual = totals(items);
      const error = nutrients.reduce((sum, key, i) => {
        const difference = (actual[key] - target[key]) / Math.max(target[key], 15);
        return sum + weights[i] * difference ** 2;
      }, 0);
      return error + items.reduce((sum, item) => sum + .009 * ((item.quarters - item.base) / item.base) ** 2, 0);
    }
    for (let step = 0; step < 160; step++) {
      let best = score() - 1e-9;
      let change = null;
      for (const item of items) {
        for (const direction of [-1, 1]) {
          const next = item.quarters + direction;
          if (next < Math.max(2, item.base / 2) || next > Math.max(12, item.base * 2)) continue;
          item.quarters = next;
          const candidate = score();
          item.quarters -= direction;
          if (candidate < best) {
            best = candidate;
            change = [item, direction];
          }
        }
      }
      if (!change) break;
      change[0].quarters += change[1];
    }
    return {meals: groups.map((items, i) => ({name: mealNames[i], items, totals: totals(items)})), totals: totals(items)};
  }

  function mealTemplate(meal, slot, preference) {
    if (meal !== 3 || preference !== "mixed") return [breakfast, lunch, snack, dinner][meal][slot];
    const items = [...dinner[slot]];
    items[items[1][0] === "Sambar" ? 2 : 1] = mixedDinner[slot];
    return items;
  }

  function buildWeek(foods, target, preference, start, swaps = {}) {
    return Array.from({length: 7}, (_, i) => {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      const slot = (date.getDay() + 6) % 7;
      const original = mealNames.map((_, meal) => mealTemplate(meal, slot, preference));
      const plan = fitPortions(foods, original, target);
      const meals = plan.meals.map((meal, index) => {
        const alternative = swaps[i]?.[index];
        if (!Number.isInteger(alternative) || alternative < 0 || alternative >= 7 || alternative === slot) return meal;
        const replacement = fitPortions(foods, [mealTemplate(index, alternative, preference)], meal.totals).meals[0];
        return {...replacement, name: meal.name};
      });
      return {date, slot, meals, totals: totals(meals.flatMap(meal => meal.items))};
    });
  }

  function shoppingItems(days) {
    const items = new Map();
    for (const day of days) for (const meal of day.meals) for (const {food, quarters} of meal.items) {
      const saved = items.get(food.n);
      items.set(food.n, {food, quarters: (saved?.quarters || 0) + quarters});
    }
    return [...items.values()].sort((a, b) => a.food.n.localeCompare(b.food.n));
  }

  const panel = document.getElementById("weekly-meals");
  if (!panel) return;
  if (location.hash === "#weekly-meals") panel.open = true;
  const form = document.getElementById("weekly-meal-form");
  const notice = document.getElementById("weekly-meal-notice");
  const trialInfo = document.getElementById("meal-trial-info");
  const result = document.getElementById("weekly-meal-result");
  const dateSelect = document.getElementById("weekly-meal-date");
  const dayView = document.getElementById("weekly-meal-day");
  const shoppingList = document.getElementById("weekly-shopping-list");
  const foodMap = new Map(ALL.map(food => [food.n, food]));
  const num = new Intl.NumberFormat(undefined, {maximumFractionDigits: 1});
  const portions = new Intl.NumberFormat(undefined, {maximumFractionDigits: 2});
  const dateFormat = new Intl.DateTimeFormat(undefined, {weekday: "long", month: "short", day: "numeric"});
  const midnight = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let activePlan = null;
  let week = [];
  let owner = null;

  let trialState = null;
  let trialRequest = 0;
  let trialTimer = 0;
  let dayAccess = null;

  function activePlus(uid) {
    const live = window.LPplan?.uid === uid ? window.LPplan : null;
    const cached = window.LPcachedHomePlan?.uid === uid ? window.LPcachedHomePlan : null;
    if (live && !live.unavailable) return live.exp > Date.now();
    if (live?.exp > Date.now() || cached?.exp > Date.now()) return true;
    return live || cached ? false : null;
  }

  function eligibility() {
    if (!("__lpUser" in window)) return "Checking your plan…";
    const uid = window.__lpUser?.uid;
    if (!uid) return 'Sign in to plan your week. <button type="button" class="add" data-week-signin>Sign in</button>';
    if (S.onboarding !== "complete") return 'Complete your profile to use your current targets. <a href="setup.html">Open setup</a>';
    const height = S.ht / 100;
    if (S.age < 18 || (S.goal === "lose" && Math.min(S.wt, S.gw) / height ** 2 < 18.5)) {
      return "Ask a doctor or registered dietitian for help setting an appropriate meal plan.";
    }
    const paid = activePlus(uid);
    if (paid || (window.LPmealTrial?.uid === uid && window.LPmealTrial.expiresAt > Date.now())) return "";
    if (paid === null || trialState === "checking") return "Checking your meal plan access…";
    if (trialState === "error") return 'Couldn’t check your trial. <button type="button" class="add" data-trial-retry>Try again</button>';
    if (trialState === "starting") return "Starting your meal planning trial…";
    if (window.LPmealTrial?.uid === uid && window.LPmealTrial.expiresAt > 0) {
      return 'Your 14-day meal planning trial has ended. <a href="plus.html">See Plus plans</a>';
    }
    return 'Try full-day and 7-day meal plans free for 14 days. No card or automatic renewal. <button type="button" class="add" data-trial-start>Start 14-day trial</button>';
  }

  async function syncTrial(start = false) {
    const uid = window.__lpUser?.uid;
    const request = ++trialRequest;
    clearTimeout(trialTimer);
    if (!uid) {
      window.LPmealTrial = null;
      trialState = null;
      refresh();
      return;
    }
    if (window.LPmealTrial?.uid !== uid) window.LPmealTrial = null;
    trialState = start ? "starting" : "checking";
    refresh();
    try {
      const trial = await (start ? window.LPmealTrialApi.start(uid) : window.LPmealTrialApi.get(uid));
      if (request !== trialRequest || window.__lpUser?.uid !== uid) return;
      window.LPmealTrial = trial;
      trialState = "ready";
    } catch {
      if (request !== trialRequest || window.__lpUser?.uid !== uid) return;
      trialState = "error";
    }
    const remaining = (window.LPmealTrial?.expiresAt || 0) - Date.now();
    if (remaining > 0) trialTimer = setTimeout(refresh, remaining + 25);
    refresh();
  }

  function progress() {
    const cutoff = midnight(new Date());
    cutoff.setDate(cutoff.getDate() - 28);
    const entries = W.map(entry => ({date: new Date(entry.d + "T00:00:00"), weight: entry.w}))
      .filter(entry => Number.isFinite(entry.weight) && entry.date >= cutoff && entry.date <= new Date())
      .sort((a, b) => a.date - b.date);
    if (!entries.length) return "Based on your profile. Log weight in Progress to refresh your calorie target.";
    const latest = entries.at(-1);
    const first = entries[0];
    const span = latest.date - first.date;
    return "Latest logged weight " + fK(latest.weight) + " on " + dateFormat.format(latest.date) +
      (span >= 7 * 86400000 ? " · " + fD(latest.weight - first.weight) + " over the last " + Math.round(span / 86400000) + " days." : ".");
  }

  function weeklyGoal() {
    const goalReached = (S.goal === "lose" && S.wt <= S.gw) || (S.goal === "gain" && S.wt >= S.gw);
    return goalReached ? "maintain" : S.goal;
  }

  function planKey(uid) {
    return "lp2_weekly_meals:" + uid;
  }

  function showDay() {
    const day = week[Number(dateSelect.value)];
    if (!day) return;
    document.getElementById("weekly-day-heading").textContent = dateFormat.format(day.date);
    document.getElementById("weekly-day-totals").textContent = nutrition(day.totals);
    dayView.innerHTML = day.meals.map((meal, i) => `<section class="weekly-meal">
      <h4>${meal.name}</h4><p class="small">${nutrition(meal.totals)}</p>
      <ul>${meal.items.map(({food, quarters}) => `<li>${esc(food.n)} <span>${portions.format(quarters / 4)} × ${esc(fS(food.s))}</span></li>`).join("")}</ul>
      <button type="button" class="menu weekly-swap" data-meal="${i}" aria-label="Swap ${meal.name.toLowerCase()}">Swap</button>
      <button type="button" class="menu" data-log-meal="${i}" aria-label="Log ${meal.name.toLowerCase()} to Today">Log to Today</button>
    </section>`).join("");
  }

  function paintTotals(plan) {
    const average = zero();
    for (const day of week) for (const key of nutrients) average[key] += day.totals[key] / week.length;
    document.getElementById("weekly-plan-target").textContent =
      `${goalNames[plan.goal]} · ${plan.preference === "veg" ? "Vegetarian" : "Includes eggs, fish and chicken"} · Daily target ${nutrition(plan.target)}`;
    document.getElementById("weekly-plan-average").textContent = "Planned daily average " + nutrition(average);
    shoppingList.innerHTML = shoppingItems(week).map(({food, quarters}) =>
      `<li><label><input type="checkbox" value="${esc(food.n)}" data-quarters="${quarters}" ${plan.checked?.[food.n] === quarters ? "checked" : ""}> ${esc(food.n)}</label>
      <span>${portions.format(quarters / 4)} × ${esc(fS(food.s))}</span></li>`).join("");
  }

  function nutrition({k, p, c, f}) {
    return `${num.format(Math.round(k))} kcal · ${num.format(p)} g protein · ${num.format(c)} g carbs · ${num.format(f)} g fat`;
  }

  function showPlan(plan) {
    const start = new Date(plan.start);
    week = buildWeek(foodMap, plan.target, plan.preference, start, plan.swaps);
    dateSelect.replaceChildren(...week.map(({date}, i) => new Option(dateFormat.format(date), i)));
    const today = midnight(new Date()).getTime();
    const day = week.findIndex(item => item.date.getTime() === today);
    dateSelect.value = String(Math.max(0, day));
    paintTotals(plan);
    result.hidden = false;
    showDay();
  }

  function refresh() {
    const uid = window.__lpUser?.uid || null;
    const message = eligibility();
    if (uid !== owner) {
      owner = uid;
      week = [];
      activePlan = uid ? ld(planKey(uid)) : null;
      const start = activePlan?.start;
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      if (!start || !Number.isFinite(end.getTime()) || end <= midnight(new Date()) ||
        !nutrients.every(key => Number.isFinite(activePlan?.target?.[key])) ||
        !["veg", "mixed"].includes(activePlan?.preference) || !goalNames[activePlan?.goal]) activePlan = null;
      if (activePlan) form.elements.preference.value = activePlan.preference;
      if (!activePlan) form.reset();
    }
    if (notice.innerHTML !== message) notice.innerHTML = message;
    notice.hidden = !message;
    const currentTrial = uid && window.LPmealTrial?.uid === uid ? window.LPmealTrial : null;
    const trialActive = currentTrial?.expiresAt > Date.now() && !activePlus(uid);
    trialInfo.hidden = !trialActive;
    if (trialActive) {
      const cutoff = new Intl.DateTimeFormat(undefined, {dateStyle: "medium", timeStyle: "short"}).format(currentTrial.expiresAt);
      trialInfo.textContent = "Your free meal planning trial ends " + cutoff + ".";
    }
    const access = mealPlanningAccess();
    if (dayAccess !== access) {
      dayAccess = access;
      renderPlan();
    }
    form.hidden = !!message;
    result.hidden = !!message || !activePlan || form.elements.medical.value === "yes";
    if (message) return;
    document.getElementById("weekly-meal-progress").textContent = progress() +
      (weeklyGoal() !== S.goal ? " You’ve reached your goal weight. New weekly plans use your estimated maintenance target." : "");
    if (activePlan && result.hidden === false && !week.length) showPlan(activePlan);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (eligibility()) return;
    const feedback = document.getElementById("weekly-meal-feedback");
    if (form.elements.medical.value === "yes") {
      activePlan = null;
      week = [];
      result.hidden = true;
      try { localStorage.removeItem(planKey(owner)); } catch {}
      feedback.textContent = "Ask a doctor or registered dietitian for a meal plan that fits your allergy or prescribed diet.";
      feedback.hidden = false;
      return;
    }
    feedback.hidden = true;
    const goal = weeklyGoal();
    const estimate = calc(goal);
    const target = Object.fromEntries(nutrients.map(key => [key, estimate[key]]));
    if (!nutrients.every(key => Number.isFinite(target[key])) || target.k <= 0) return;
    activePlan = {start: midnight(new Date()).getTime(), preference: form.elements.preference.value, target, goal};
    sv(planKey(owner), activePlan);
    showPlan(activePlan);
    document.getElementById("weekly-plan-heading").focus();
  });

  function logWeeklyMeals(meals, description) {
    for (const meal of meals) addMeal({items: meal.items.map(({food, quarters}) => [food, quarters / 4])});
    renderDay();
    toast(description + " added to today’s food log");
  }

  document.getElementById("weekly-log-day").addEventListener("click", () => {
    const day = week[Number(dateSelect.value)];
    if (!day || eligibility()) return;
    logWeeklyMeals(day.meals, "Full day");
  });

  shoppingList.addEventListener("change", event => {
    const checkbox = event.target;
    if (!activePlan || eligibility() || checkbox.type !== "checkbox") return;
    const checked = activePlan.checked ||= {};
    if (checkbox.checked) checked[checkbox.value] = Number(checkbox.dataset.quarters);
    else delete checked[checkbox.value];
    sv(planKey(owner), activePlan);
  });

  document.getElementById("weekly-copy-shopping").addEventListener("click", async () => {
    if (!week.length || eligibility()) return;
    const lines = shoppingItems(week).map(({food, quarters}) =>
      food.n + " — " + portions.format(quarters / 4) + " × " + fS(food.s));
    try {
      await navigator.clipboard.writeText(["Lean Plate shopping and prep list", ...lines].join("\n"));
      toast("Shopping list copied");
    } catch {
      toast("Clipboard unavailable. You can select the shopping list and copy it.");
    }
  });

  dateSelect.addEventListener("change", showDay);
  dayView.addEventListener("click", event => {
    const logButton = event.target.closest("[data-log-meal]");
    if (logButton) {
      const day = week[Number(dateSelect.value)];
      const meal = day?.meals[Number(logButton.dataset.logMeal)];
      if (meal && !eligibility()) logWeeklyMeals([meal], meal.name);
      return;
    }
    const button=event.target.closest("[data-meal]");
    if (!button || eligibility() || !activePlan) return;
    const dayIndex=Number(dateSelect.value), mealIndex=Number(button.dataset.meal);
    const day=week[dayIndex];
    const swaps=activePlan.swaps ||= {};
    const daySwaps=swaps[dayIndex] ||= {};
    const slot=daySwaps[mealIndex] ?? day.slot;
    daySwaps[mealIndex]=(slot+1)%7;
    sv(planKey(owner),activePlan);
    week=buildWeek(foodMap,activePlan.target,activePlan.preference,new Date(activePlan.start),swaps);
    paintTotals(activePlan);
    showDay();
    dayView.querySelector(`[data-meal="${mealIndex}"]`)?.focus();
    toast(mealNames[mealIndex]+" swapped");
  });
  notice.addEventListener("click", event => {
    if (event.target.closest("[data-week-signin]")) window.dispatchEvent(new CustomEvent("lp-open", {detail: "in"}));
    if (event.target.closest("[data-trial-start]") && trialState === "ready") syncTrial(true);
    if (event.target.closest("[data-trial-retry]")) syncTrial();
  });
  form.elements.medical.addEventListener("change", () => {
    const feedback = document.getElementById("weekly-meal-feedback");
    if (form.elements.medical.value !== "yes") feedback.hidden = true;
    refresh();
  });
  window.addEventListener("lp-auth", () => syncTrial());
  window.addEventListener("lp-render", refresh);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && window.__lpUser && trialState !== "starting") syncTrial();
  });
  if (window.LPmealTrialApi) syncTrial();
  else refresh();
})();
