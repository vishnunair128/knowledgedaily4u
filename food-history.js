(() => {
  "use strict";

  const daySelect = document.getElementById("food-history-day");
  const result = document.getElementById("food-history-result");
  const download = document.getElementById("food-history-export");
  const number = new Intl.NumberFormat(undefined, {maximumFractionDigits: 2});
  const dates = new Intl.DateTimeFormat(undefined, {dateStyle: "medium"});
  const nutrients = ["k", "p", "c", "f"];

  function dailyData() {
    const rows = {...ld("lp2_h")};
    const items = D.log;
    const date = dkey();
    delete rows[date];
    if (items.length) rows[date] = {...tot(), t: cur.k};
    return Object.entries(rows)
      .filter(([key, row]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(row?.k) && row.k > 0)
      .sort(([a], [b]) => b.localeCompare(a));
  }

  function show(entries) {
    const date = daySelect.value;
    const row = entries.find(([key]) => key === date)?.[1];
    if (!row) {
      result.textContent = "Your food history will appear after you log food.";
      return;
    }
    const heading = document.createElement("p");
    heading.textContent = [
      [row.k, "kcal"], [row.p, "g protein"], [row.c, "g carbs"], [row.f, "g fat"],
    ].filter(([value]) => Number.isFinite(value)).map(([value, unit]) => number.format(value) + " " + unit).join(" · ");
    if (date !== dkey()) {
      result.replaceChildren(heading);
      return;
    }
    const items = document.createElement("ul");
    for (const item of D.log) {
      const li = document.createElement("li");
      li.textContent = item.n + " · " + number.format(item.q * item.k) + " kcal";
      items.append(li);
    }
    result.replaceChildren(heading, items);
  }

  function refresh() {
    const selected = daySelect.value;
    const entries = dailyData();
    daySelect.replaceChildren(...entries.map(([key]) => {
      const date = new Date(key + "T12:00:00");
      return new Option(key === dkey() ? "Today" : dates.format(date), key);
    }));
    if (entries.some(([key]) => key === selected)) daySelect.value = selected;
    daySelect.disabled = download.disabled = entries.length === 0;
    show(entries);
  }

  function csvNumber(value) {
    return Number.isFinite(value) ? String(Number(value.toFixed(6))) : "";
  }

  daySelect.addEventListener("change", () => show(dailyData()));
  download.addEventListener("click", () => {
    const header = ["Date", "Calories (kcal)", "Protein (g)", "Carbohydrates (g)", "Fat (g)", "Calorie target (kcal)"];
    const rows = dailyData().map(([date, row]) => [date, ...nutrients.map(key => csvNumber(row[key])), csvNumber(row.t)]);
    if (!rows.length) return;
    const csv = [header, ...rows].map(row => row.join(",")).join("\r\n") + "\r\n";
    const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "lean-plate-daily-nutrition.csv";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });

  window.addEventListener("lp-render", refresh);
  window.addEventListener("lp-synced", refresh);
  refresh();
})();
