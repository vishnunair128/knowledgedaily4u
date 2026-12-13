(() => {
  "use strict";

  const panel = document.getElementById("body-measurements");
  const form = document.getElementById("body-measurement-form");
  const note = document.getElementById("body-measurement-note");
  const status = document.getElementById("body-measurement-status");
  const list = document.getElementById("body-measurement-list");
  const fields = new Map(Array.from(form.elements.measurement.options, option => [option.value, option.text]));
  const number = new Intl.NumberFormat(undefined, {maximumFractionDigits: 2});
  const calendar = new Intl.DateTimeFormat(undefined, {dateStyle: "medium"});
  let request = 0;
  let busy = false;
  let loadedFor = null;

  function show(entries) {
    list.replaceChildren();
    for (const entry of [...entries].sort((a, b) => b.day.localeCompare(a.day))) {
      const date = new Date(entry.day + "T12:00:00");
      if (!Number.isFinite(date.getTime())) continue;
      for (const [field, label] of fields) {
        const centimeters = entry[field];
        if (!Number.isFinite(centimeters) || centimeters <= 0) continue;
        const item = document.createElement("li");
        item.textContent = calendar.format(date) + " · " + label + " · " +
          number.format(centimeters) + " cm (" + number.format(centimeters / 2.54) + " in) ";
        const remove = document.createElement("button");
        remove.className = "menu";
        remove.type = "button";
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", "Remove " + label + " measurement from " + calendar.format(date));
        remove.addEventListener("click", () => {
          if (!window.confirm("Remove this measurement?")) return;
          submit(entry.day, field, null);
        });
        const edit = document.createElement("button");
        edit.className = "menu";
        edit.type = "button";
        edit.textContent = "Edit";
        edit.setAttribute("aria-label", "Edit " + label + " measurement from " + calendar.format(date));
        edit.addEventListener("click", () => {
          form.elements.day.value = entry.day;
          form.elements.measurement.value = field;
          form.elements.unit.value = "cm";
          form.elements.amount.value = centimeters;
          form.elements.amount.focus();
        });
        item.append(edit, " ", remove);
        list.append(item);
      }
    }
    if (!list.children.length) note.textContent = "No measurements logged yet.";
    else note.textContent = "For a useful comparison, measure each area the same way each time.";
  }

  async function refresh() {
    const uid = window.__lpUser?.uid;
    const api = window.LPbodyMeasurements;
    const token = ++request;
    form.hidden = !uid || !api;
    if (loadedFor !== uid) {
      loadedFor = null;
      list.replaceChildren();
      status.textContent = "";
    }
    if (!uid || !api) {
      note.textContent = uid ? "Measurements are temporarily unavailable." : "Sign in to save your measurements.";
      return;
    }
    if (!panel.open) {
      note.textContent = "Record common measurements in centimetres or inches.";
      return;
    }
    try {
      const entries = await api.list();
      if (token !== request || uid !== window.__lpUser?.uid) return;
      loadedFor = uid;
      show(entries);
      return true;
    } catch {
      if (token === request) status.textContent = "Could not load your measurements. Close and reopen this section to retry.";
    }
  }

  async function submit(day, field, centimeters) {
    const uid = window.__lpUser?.uid;
    if (!uid || busy) return;
    busy = true;
    const save = form.querySelector('button[type="submit"]');
    save.disabled = true;
    status.textContent = "Saving…";
    try {
      await window.LPbodyMeasurements.save(day, field, centimeters);
      if (uid !== window.__lpUser?.uid) return;
      if (centimeters !== null) form.elements.amount.value = "";
      const refreshed = await refresh();
      if (uid !== window.__lpUser?.uid) return;
      const update = centimeters === null ? "Measurement removed." : "Measurement saved.";
      status.textContent = refreshed || !panel.open ? update : update + " Reopen this section to refresh the list.";
    } catch (error) {
      if (uid === window.__lpUser?.uid) status.textContent = error.code ? "Could not save. Try again." : error.message;
    } finally {
      busy = false;
      save.disabled = false;
    }
  }

  const today = new Date().toLocaleDateString("en-CA");
  form.elements.day.value = today;
  form.elements.day.max = today;
  form.addEventListener("submit", event => {
    event.preventDefault();
    const {day, measurement, amount, unit} = form.elements;
    const centimeters = amount.valueAsNumber * (unit.value === "in" ? 2.54 : 1);
    if (!Number.isFinite(centimeters) || centimeters <= 0 || centimeters > 500) {
      status.textContent = "Enter a measurement up to 500 cm (about 197 inches).";
      return;
    }
    submit(day.value, measurement.value, centimeters);
  });
  if (location.hash === "#body-measurements") panel.open = true;
  panel.addEventListener("toggle", refresh);
  window.addEventListener("lp-auth", refresh);
  refresh();
})();
