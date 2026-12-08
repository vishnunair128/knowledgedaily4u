"use strict";

(() => {
  const form = document.getElementById("manual-step-form");
  if (!form) return;

  const day = form.elements.namedItem("day");
  const count = form.elements.namedItem("steps");
  const save = form.querySelector('button[type="submit"]');
  const remove = document.getElementById("remove-manual-steps");
  const status = document.getElementById("manual-step-status");
  const storageNote = document.getElementById("manual-step-storage");
  const history = document.getElementById("manual-step-history");
  const more = document.getElementById("manual-step-more");
  const pageSize = 7;
  let visibleCount = pageSize;
  const key = "lp_manual_steps";
  const number = new Intl.NumberFormat();
  const formatDay = new Intl.DateTimeFormat(undefined, {month:"short", day:"numeric", year:"numeric"});
  let owner;
  let records = {};
  let operation = 0;
  let pending = false;
  let ready = false;

  function today() {
    const date = new Date();
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map(value => String(value).padStart(2, "0")).join("-");
  }

  function message(text) {
    status.textContent = text;
  }

  function updateControls() {
    save.disabled = pending || !ready;
    remove.disabled = pending || !ready || !Number.isSafeInteger(records[day.value]);
  }

  function updateField() {
    count.value = records[day.value] ?? "";
    updateControls();
  }

  function renderHistory() {
    const entries = Object.entries(records);
    const rows = entries
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, visibleCount)
      .map(([date, value]) => {
        const item = document.createElement("li");
        const label = document.createElement("button");
        label.type = "button";
        label.className = "step-history-day";
        label.textContent = formatDay.format(new Date(date + "T12:00:00"));
        label.addEventListener("click", () => {
          day.value = date;
          updateField();
          count.focus();
        });
        const total = document.createElement("span");
        total.textContent = number.format(value) + " steps";
        item.append(label, total);
        return item;
      });
    history.replaceChildren(...rows);
    history.hidden = rows.length === 0;
    more.hidden = entries.length <= visibleCount;
  }

  function render() {
    updateField();
    renderHistory();
  }

  more.addEventListener("click", () => {
    const firstNewRow = visibleCount;
    visibleCount += pageSize;
    renderHistory();
    history.children[firstNewRow]?.querySelector("button").focus();
  });

  async function load() {
    const current = window.__lpUser?.uid ?? null;
    if (current === owner && ready) return;
    owner = current;
    visibleCount = pageSize;
    const id = ++operation;
    records = {};
    ready = false;
    pending = true;
    render();
    storageNote.textContent = current
      ? "Manual entries are saved to your Lean Plate account."
      : "Manual entries are saved in this browser or app while you’re signed out.";
    message("");
    try {
      const saved = current ? await window.LPmanualSteps.list()
        : JSON.parse(localStorage.getItem(key) || "{}");
      if (id !== operation) return;
      records = saved && typeof saved === "object" && !Array.isArray(saved)
        ? Object.fromEntries(Object.entries(saved).filter(([date, value]) =>
          /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) &&
          Number.isSafeInteger(value) && value >= 0))
        : {};
      ready = true;
    } catch {
      if (id === operation) message("Couldn’t load your step entries. Reopen Progress to try again.");
    } finally {
      if (id === operation) {
        pending = false;
        render();
      }
    }
  }

  async function write(value) {
    day.max = today();
    if (!ready || pending || !day.reportValidity() ||
      (value !== null && (!Number.isSafeInteger(value) || value < 0))) return;
    const date = day.value;
    const id = ++operation;
    pending = true;
    updateControls();
    message("");
    let changed = false;
    try {
      if (owner) {
        await window.LPmanualSteps.write(date, value);
      } else {
        const next = {...records};
        if (value === null) delete next[date];
        else next[date] = value;
        localStorage.setItem(key, JSON.stringify(next));
      }
      if (id !== operation) return;
      if (value === null) delete records[date];
      else records[date] = value;
      changed = true;
      message(value === null ? "Manual entry removed." : "Manual steps saved.");
    } catch {
      if (id === operation) message("Couldn’t save the change. Please try again.");
    } finally {
      if (id === operation) {
        pending = false;
        if (changed) render();
        else updateControls();
      }
    }
  }

  day.max = today();
  day.value = day.max;
  day.onfocus = () => { day.max = today(); };
  day.onchange = () => {
    day.max = today();
    updateField();
    message("");
  };
  form.onsubmit = event => {
    event.preventDefault();
    write(count.valueAsNumber);
  };
  remove.onclick = () => write(null);
  window.addEventListener("lp-auth", load);
  load();
})();
