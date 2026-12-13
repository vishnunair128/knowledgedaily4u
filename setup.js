"use strict";

const setupForm = document.getElementById("setup-form");
const setupFields = setupForm.elements;
const setupPanels = new Map([...setupForm.querySelectorAll("[data-step]")].map(panel => [panel.dataset.step, panel]));
const setupMeasurements = [...setupForm.querySelectorAll("[data-measurement]")];
const bodyPanel = setupPanels.get("body");
const bodyInputs = [...bodyPanel.querySelectorAll("[data-body-field]")];
const bodySavedLabels = [...bodyPanel.querySelectorAll("[data-saved-body]")];
const bodyUnit = setupFields.bodyUnit;
let bodyDay = "";
let bodySaved = {};
let bodyPreviousUnit = "cm";
let bodyRequest = 0;
const setupBack = document.getElementById("setup-back");
const setupNext = document.getElementById("setup-next");
const setupFeedback = document.getElementById("setup-feedback");
const setupPause = document.getElementById("setup-pause");
const setupLater = document.getElementById("setup-later");
const setupHealth = document.getElementById("setup-health");
const healthScreen = window.LPhealthScreen;
const healthSteps = healthScreen.steps;
const firstSetupStep = "birthDate";
const setupPauseDelay = 30_000;
const setupTones = {
  act: {"1.2":"paper", "1.375":"silver", "1.55":"graphite", "1.725":"ink"},
  goal: {maintain:"paper", lose:"graphite", gain:"silver"},
  style: {bal:"paper", hp:"ink", lc:"silver"},
};
let setupStep = firstSetupStep;
let setupAccount = null;
let setupWaveAnswered = false;
let setupWaveStartedAt = performance.now();
let setupPauseTimer;
let setupOfferedPause = false;
let lastHealthQuestion = healthSteps[0];

function setupPath() {
  const questions = ["birthDate", "ht", "wt", "sex", "act", "goal"];
  if (setupFields.goal.value === "lose" || setupFields.goal.value === "gain") questions.push("gw", "pace");
  questions.push("style", "body", ...healthSteps);
  return questions;
}

function measurementFields(panel) {
  const unit = panel.querySelector("select").value;
  return [...panel.querySelectorAll(`[data-unit="${unit}"] input`)];
}

function writeMeasurement(key, value) {
  const round = (number, digits) => String(Number(number.toFixed(digits)));
  if (key === "ht") {
    const inches = Number((value / 2.54).toFixed(3));
    setupFields.htCm.value = round(value, 2);
    setupFields.htFeet.value = Math.floor(inches / 12);
    setupFields.htInches.value = round(inches % 12, 3);
  } else {
    setupFields[key + "Kg"].value = round(value, 2);
    setupFields[key + "Lb"].value = round(value * LB, 2);
  }
}

function readMeasurement(panel, fields = measurementFields(panel)) {
  if (fields.some(field => !Number.isFinite(field.valueAsNumber) ||
    field.validity.rangeUnderflow || field.validity.rangeOverflow || field.validity.stepMismatch)) return NaN;
  const [first, second] = fields.map(field => field.valueAsNumber);
  const value = second !== undefined ? (first * 12 + second) * 2.54
    : fields[0].name.endsWith("Lb") ? first / LB : first;
  return Math.round(value * 100) / 100;
}

function showMeasurementUnit(panel) {
  const select = panel.querySelector("select");
  select.disabled = panel.hidden;
  for (const group of panel.querySelectorAll("[data-unit]")) {
    group.hidden = group.dataset.unit !== select.value;
    for (const input of group.querySelectorAll("input")) {
      input.disabled = panel.hidden || group.hidden;
    }
  }
}

function bodyFactor(unit) {
  return unit === "in" ? 2.54 : 1;
}

function updateBodyHints() {
  const factor = bodyFactor(bodyUnit.value);
  const format = new Intl.NumberFormat(undefined, {maximumFractionDigits: 2});
  for (const label of bodySavedLabels) {
    const value = bodySaved[label.dataset.savedBody];
    label.textContent = Number.isFinite(value) ? "Saved today: " +
      format.format(value / factor) + " " + bodyUnit.value : "";
  }
}

function resetBodyMeasurements() {
  bodyRequest++;
  bodyDay = "";
  bodySaved = {};
  bodyPreviousUnit = bodyUnit.value;
  for (const input of bodyInputs) input.setCustomValidity("");
  updateBodyHints();
}

function loadBodyMeasurements() {
  if (bodyDay) return;
  bodyDay = new Date().toLocaleDateString("en-CA");
  const request = ++bodyRequest;
  window.LPbodyMeasurements?.forDay?.(bodyDay)?.then(values => {
    if (request !== bodyRequest) return;
    bodySaved = values;
    updateBodyHints();
  }).catch(() => {
    if (request !== bodyRequest) return;
    bodySaved = {};
    updateBodyHints();
  });
}

bodyUnit.addEventListener("change", () => {
  const factor = bodyFactor(bodyPreviousUnit) / bodyFactor(bodyUnit.value);
  for (const input of bodyInputs) {
    if (Number.isFinite(input.valueAsNumber)) {
      input.value = Number((input.valueAsNumber * factor).toFixed(6));
    }
    input.setCustomValidity("");
  }
  bodyPreviousUnit = bodyUnit.value;
  updateBodyHints();
});

document.getElementById("setup-skip-body").onclick = () => {
  for (const input of bodyInputs) {
    input.value = "";
    input.setCustomValidity("");
  }
  setupForm.requestSubmit();
};

function measurementCentimeters(input) {
  return Number((input.valueAsNumber * bodyFactor(bodyUnit.value)).toFixed(4));
}

function bodyEntries() {
  return Object.fromEntries(bodyInputs.filter(input => input.value !== "").map(input => [
    input.dataset.bodyField, measurementCentimeters(input),
  ]));
}

function setupAuth() {
  const current = window.__lpUser;
  const status = document.getElementById("setup-auth");
  document.body.classList.toggle("setup-active", !!current);
  document.getElementById("setup-content").hidden = !current;
  status.hidden = !!current;
  if (!current) {
    clearTimeout(setupPauseTimer);
    setupPause.hidden = true;
    setupAccount = null;
    setupForm.reset();
    resetBodyMeasurements();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "add";
    button.textContent = "Sign in to set up your plan";
    button.onclick = () => window.dispatchEvent(new CustomEvent("lp-open", {detail:"in"}));
    status.replaceChildren(button);
    return;
  }
  if (setupAccount === current.uid) return;
  setupAccount = current.uid;
  setupForm.reset();
  bodyUnit.value = S.units === "imperial" ? "in" : "cm";
  resetBodyMeasurements();
  healthScreen.clear();
  for (const panel of setupMeasurements) {
    panel.querySelector("select").value = S.units === "imperial" ? "imperial" : "metric";
    for (const field of panel.querySelectorAll("input")) field.setCustomValidity("");
  }
  setupFields.birthDate.setCustomValidity("");
  if (S.onboarding === "complete") {
    for (const key of ["sex", "act", "goal", "pace", "style"]) {
      setupFields[key].value = String(S[key]);
    }
    for (const key of ["ht", "wt", "gw"]) writeMeasurement(key, S[key]);
  }
  showSetupQuestion(firstSetupStep, false);
}

function refreshSetupPresentation() {
  const path = setupPath();
  const position = path.indexOf(setupStep) + 1;
  const tone = path.slice(0, position).reduce((current, key) => setupTones[key]?.[setupFields[key].value] || current, "");
  setupForm.dataset.tone = tone;
  const isGuidance = setupStep === "health-guidance";
  const healthIndex = healthSteps.indexOf(setupStep);
  const basicCount = path.length - healthSteps.length;
  document.getElementById("setup-counter").textContent = isGuidance ? "Health and safety"
    : healthIndex >= 0 ? `Health and safety · ${healthIndex + 1} of ${healthSteps.length}`
      : `About you · ${position} of ${basicCount}`;
  const progress = document.getElementById("setup-progress");
  progress.max = path.length;
  progress.value = isGuidance ? path.indexOf(lastHealthQuestion) + 1 : position;
  setupBack.hidden = position === 1;
  setupNext.hidden = isGuidance;
  setupNext.textContent = position !== path.length ? "Continue"
    : healthScreen.status() === "consult" ? "Review guidance" : "Save and open dashboard";
}

function showSetupQuestion(key, focus = true) {
  setupStep = key;
  setupWaveStartedAt = performance.now();
  setupWaveAnswered = false;
  setupOfferedPause = false;
  setupPause.hidden = true;
  setupLater.hidden = true;
  setupHealth.hidden = !healthSteps.includes(key);
  for (const [name, panel] of setupPanels) {
    const active = name === key;
    panel.hidden = !active;
    if (panel.hasAttribute("data-measurement")) showMeasurementUnit(panel);
    else for (const field of panel.querySelectorAll("input")) field.disabled = !active;
  }
  bodyUnit.disabled = key !== "body";
  if (key === "body") loadBodyMeasurements();
  healthScreen.refresh();
  if (key === "gw") {
    document.getElementById("setup-weight-heading").textContent = setupFields.goal.value === "gain"
      ? "What weight would you like to reach?" : "What’s your goal weight?";
  }
  refreshSetupPresentation();
  setupFeedback.hidden = true;
  scheduleSetupPause();
  if (focus) setupPanels.get(key).querySelector("h2").focus();
}

function scheduleSetupPause() {
  clearTimeout(setupPauseTimer);
  if (!setupAccount || setupStep === "body" || (healthSteps.includes(setupStep) || setupStep === "health-guidance") || setupWaveAnswered || setupOfferedPause || document.hidden) return;
  setupPauseTimer = setTimeout(() => {
    setupOfferedPause = true;
    setupPause.hidden = false;
    setupLater.hidden = true;
  }, Math.max(0, setupPauseDelay - (performance.now() - setupWaveStartedAt)));
}

document.getElementById("setup-pause-stay").onclick = () => {
  setupPause.hidden = true;
  setupPanels.get(setupStep).querySelector("h2").focus({preventScroll:true});
};

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !setupWaveAnswered && !setupOfferedPause) setupWaveStartedAt = performance.now();
  scheduleSetupPause();
});

setupBack.onclick = () => {
  const path = setupPath();
  showSetupQuestion(setupStep === "health-guidance" ? lastHealthQuestion : path[path.indexOf(setupStep) - 1]);
};
setupForm.addEventListener("input", event => {
  const field = event.target;
  if (field.hasAttribute("data-body-field")) field.setCustomValidity("");
  if (field.type === "date") {
    const age = birthDateAge(field.value);
    field.setCustomValidity(field.value && !(age >= 18 && age <= 80)
      ? "Enter a date of birth for someone aged 18 to 80." : "");
  }
  const panel = field.closest("[data-measurement]");
  if (panel && field.type === "number") {
    for (const input of panel.querySelectorAll("input")) input.setCustomValidity("");
    if (panel.dataset.step === "wt") {
      for (const input of setupPanels.get("gw").querySelectorAll("input")) input.setCustomValidity("");
    }
    const fields = measurementFields(panel);
    const value = readMeasurement(panel, fields);
    if (panel.dataset.step === "ht" && Number.isFinite(value) && !(value >= 140 && value <= 200)) {
      fields.at(-1).setCustomValidity("Enter a height between 140 and 200 cm (about 4 ft 7 in to 6 ft 7 in).");
    }
  }
  if (field.type === "radio" || field.type === "date" || panel) {
    const inputs = panel ? measurementFields(panel) : [field];
    setupWaveAnswered = inputs.every(input => input.value !== "" && input.validity.valid);
    if (setupWaveAnswered) {
      if (setupPause.contains(document.activeElement)) setupNext.focus({preventScroll:true});
      setupPause.hidden = true;
    } else {
      setupWaveStartedAt = performance.now();
    }
    scheduleSetupPause();
  }
});
setupForm.onchange = event => {
  const field = event.target;
  const panel = field.closest("[data-measurement]");
  if (panel && field === panel.querySelector("select")) {
    const previous = [...panel.querySelectorAll("[data-unit]:not([hidden]) input")];
    const value = readMeasurement(panel, previous);
    if (previous.every(input => input.validity.valid) && Number.isFinite(value)) {
      writeMeasurement(panel.dataset.step, value);
    }
    for (const input of panel.querySelectorAll("input")) input.setCustomValidity("");
    showMeasurementUnit(panel);
  }
  if (field.name === "goal") {
    for (const input of setupPanels.get("gw").querySelectorAll("input")) input.setCustomValidity("");
  }
  if (field.name === "health-urgent" && field.value === "yes") showHealthGuidance("urgent");
  else if (setupTones[field.name] || healthSteps.includes(setupStep)) refreshSetupPresentation();
};

function showHealthGuidance(outcome) {
  lastHealthQuestion = setupStep;
  document.getElementById("setup-guidance-heading").textContent =
    outcome === "urgent" ? "Get emergency help now" : "Speak with a healthcare professional";
  document.getElementById("setup-guidance").textContent = healthScreen.advice[outcome];
  showSetupQuestion("health-guidance");
}

setupForm.onsubmit = async event => {
  event.preventDefault();
  if (!window.__lpUser || setupNext.disabled) return;

  const {birthDate, sex, act, goal, pace, style} = setupFields;
  if (setupStep === "health-guidance") return;
  if (healthSteps.includes(setupStep)) {
    if (!healthScreen.validate(setupStep.slice("health-".length))) return;
    if (healthScreen.status() === "urgent") {
      showHealthGuidance("urgent");
      return;
    }
  }
  const height = readMeasurement(setupPanels.get("ht"));
  const weight = readMeasurement(setupPanels.get("wt"));
  const goalWeight = readMeasurement(setupPanels.get("gw"));
  if (setupStep === "ht" && !(height >= 140 && height <= 200)) {
    const input = measurementFields(setupPanels.get("ht")).at(-1);
    input.setCustomValidity("Enter a height between 140 and 200 cm (about 4 ft 7 in to 6 ft 7 in).");
    input.reportValidity();
    return;
  }
  if (setupStep === "gw") {
    const gain = goal.value === "gain";
    if (gain ? goalWeight <= weight : goalWeight >= weight) {
      const [input] = measurementFields(setupPanels.get("gw"));
      input.setCustomValidity(`Enter a goal weight ${gain ? "above" : "below"} your current weight.`);
      input.reportValidity();
      return;
    }
  }
  if (setupStep === "body") {
    for (const input of bodyInputs) {
      const centimeters = measurementCentimeters(input);
      if (input.value !== "" && !(centimeters > 0 && centimeters <= 500)) {
        input.setCustomValidity("Enter a measurement up to 500 cm (about 197 inches).");
        input.reportValidity();
        return;
      }
    }
  }
  const path = setupPath();
  const next = path[path.indexOf(setupStep) + 1];
  if (next) {
    showSetupQuestion(next);
    return;
  }
  if (healthScreen.status() !== "continue") {
    showHealthGuidance("consult");
    return;
  }
  const maintain = goal.value === "maintain";
  const profile = {
    age: birthDateAge(birthDate.value), ht: height, wt: weight,
    sex: sex.value, act: Number(act.value), goal: goal.value, style: style.value,
    gw: maintain ? weight : goalWeight,
    pace: maintain ? S.pace : Number(pace.value),
  };
  const account = window.__lpUser;
  setupNext.disabled = setupBack.disabled = true;
  setupFeedback.hidden = true;
  Object.assign(S, profile, {onboarding: "complete"});
  cur = calc();
  save();
  const measurements = bodyEntries();
  const synced = await window.LPsaveSetup?.(bodyDay, measurements);
  setupNext.disabled = setupBack.disabled = false;
  if (window.__lpUser !== account) return;
  if (synced) {
    location.assign("index.html");
    return;
  }
  setupLater.hidden = false;
  setupFeedback.textContent = Object.keys(measurements).length
    ? "Your measurements haven’t synced. Retry here, or edit them later under Progress → Body measurements."
    : "Saved on this device. Your account couldn’t sync right now. You can retry or open the dashboard.";
  setupFeedback.hidden = false;
};

setupLater.addEventListener("click", () => window.LPdeferSetup?.());

startSetupWaves();
showSetupQuestion(firstSetupStep, false);
window.addEventListener("lp-auth", setupAuth);
if ("__lpUser" in window) setupAuth();

function startSetupWaves() {
  const canvas = setupForm.querySelector(".setup-waves");
  const context = canvas.getContext("2d");
  if (!context) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const widthSteps = 164;
  let width = 0;
  let height = 0;
  let phase = 0;
  let intensity = 0;
  let frame = 0;
  let previousTime = 0;
  let ink = "transparent";
  let lastTone;

  function draw() {
    if (lastTone !== setupForm.dataset.tone) {
      lastTone = setupForm.dataset.tone;
      ink = getComputedStyle(canvas).color;
    }
    context.clearRect(0, 0, width, height);
    context.strokeStyle = ink;
    const scale = Math.min(height, width * .88);
    const amplitude = scale * (.075 + intensity * .20);
    const spacing = scale * (.016 + intensity * .006);
    for (const anchor of [.23, .74]) {
      for (let line = 0; line < 14; line++) {
        context.globalAlpha = .24 + intensity * .24 - line * .006;
        context.lineWidth = (line === 5 ? 2.4 : 1.35) + intensity * .7;
        context.beginPath();
        for (let step = 0; step <= widthSteps; step++) {
          const fraction = step / widthSteps;
          const x = width * fraction;
          const offset = line * .095 + anchor * 5.4;
          const angle = fraction * 7.4 + phase + offset;
          const wave = Math.sin(angle) + (.21 + intensity * .56) * Math.sin(angle * 1.8 - phase * .78);
          const chop = intensity * .37 * Math.cos(fraction * 22 + phase * 1.35 + offset * .57);
          const y = height * anchor + (line - 6.5) * spacing + amplitude * (wave + chop);
          if (!step) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      }
    }
  }

  function animate(time) {
    frame = 0;
    const elapsed = previousTime ? Math.min(50, time - previousTime) : 16;
    previousTime = time;
    const urgency = setupWaveAnswered || setupOfferedPause ? 0 : Math.max(0, Math.min(1, (time - setupWaveStartedAt - 2500) / 25000));
    const gradual = urgency * urgency * (3 - 2 * urgency);
    intensity += (gradual - intensity) * Math.min(1, elapsed / 450);
    phase += elapsed * (.00052 + intensity * .00195);
    draw();
    frame = requestAnimationFrame(animate);
  }

  function update() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    if (!width || !height || document.hidden) return;
    if (reducedMotion.matches) {
      intensity = 0;
      phase = 0;
      draw();
    } else {
      draw();
      frame = requestAnimationFrame(animate);
    }
  }

  new ResizeObserver(([entry]) => {
    const bounds = entry.contentRect;
    width = bounds.width;
    height = bounds.height;
    if (width && height) {
      const density = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      context.setTransform(density, 0, 0, density, 0, 0);
    }
    update();
  }).observe(canvas);

  reducedMotion.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  const redrawStaticFrame = () => {
    lastTone = undefined;
    if (reducedMotion.matches && width && height) draw();
  };
  const paletteObserver = new MutationObserver(redrawStaticFrame);
  paletteObserver.observe(setupForm, {attributes:true,attributeFilter:["data-tone"]});
  paletteObserver.observe(document.documentElement, {attributes:true,attributeFilter:["data-theme"]});
}
