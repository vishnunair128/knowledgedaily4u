"use strict";

const setupForm = document.getElementById("setup-form");
const setupFields = setupForm.elements;
const setupPanels = new Map([...setupForm.querySelectorAll("[data-step]")].map(panel => [panel.dataset.step, panel]));
const setupBack = document.getElementById("setup-back");
const setupNext = document.getElementById("setup-next");
const setupFeedback = document.getElementById("setup-feedback");
const setupPause = document.getElementById("setup-pause");
const setupLater = document.getElementById("setup-later");
const setupPauseDelay = 30_000;
const setupTones = {
  health: {continue:"paper", skip:"ink"},
  act: {"1.2":"paper", "1.375":"silver", "1.55":"graphite", "1.725":"ink"},
  goal: {maintain:"paper", lose:"graphite", gain:"silver"},
  style: {bal:"paper", hp:"ink", lc:"silver"},
};
let setupStep = "health";
let setupAccount = null;
let setupWaveAnswered = false;
let setupWaveStartedAt = performance.now();
let setupPauseTimer;
let setupOfferedPause = false;

function setupPath() {
  const questions = ["health", "age", "ht", "wt", "sex", "act", "goal"];
  if (setupFields.goal.value === "lose" || setupFields.goal.value === "gain") questions.push("gw", "pace");
  questions.push("style");
  return questions;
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
  if (S.onboarding === "complete") {
    for (const key of ["age", "ht", "wt", "gw", "sex", "act", "goal", "pace", "style"]) {
      setupFields[key].value = String(S[key]);
    }
  }
  showSetupQuestion("health", false);
}

function refreshSetupPresentation() {
  const path = setupPath();
  const position = path.indexOf(setupStep) + 1;
  const tone = path.slice(0, position).reduce((current, key) => setupTones[key]?.[setupFields[key].value] || current, "");
  setupForm.dataset.tone = tone;
  document.getElementById("setup-counter").textContent = `Question ${position} of ${path.length}`;
  const progress = document.getElementById("setup-progress");
  progress.max = path.length;
  progress.value = position;
  setupBack.hidden = position === 1;
  setupNext.textContent = setupStep === "health" && setupFields.health.value === "skip" ? "Skip estimate"
    : setupStep === "style" ? "Save and open dashboard" : "Continue";
}

function showSetupQuestion(key, focus = true) {
  setupStep = key;
  setupWaveStartedAt = performance.now();
  setupWaveAnswered = false;
  setupOfferedPause = false;
  setupPause.hidden = true;
  setupLater.hidden = false;
  for (const [name, panel] of setupPanels) {
    const active = name === key;
    panel.hidden = !active;
    for (const field of panel.querySelectorAll("input")) field.disabled = !active;
  }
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
  if (!setupAccount || setupWaveAnswered || setupOfferedPause || document.hidden) return;
  setupPauseTimer = setTimeout(() => {
    setupOfferedPause = true;
    setupPause.hidden = false;
    setupLater.hidden = true;
  }, Math.max(0, setupPauseDelay - (performance.now() - setupWaveStartedAt)));
}

document.getElementById("setup-pause-stay").onclick = () => {
  setupPause.hidden = true;
  setupLater.hidden = false;
  setupPanels.get(setupStep).querySelector("h2").focus({preventScroll:true});
};

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !setupWaveAnswered && !setupOfferedPause) setupWaveStartedAt = performance.now();
  scheduleSetupPause();
});

setupBack.onclick = () => {
  const path = setupPath();
  showSetupQuestion(path[path.indexOf(setupStep) - 1]);
};
setupForm.addEventListener("input", event => {
  if (event.target.type === "radio" || event.target.type === "number") {
    setupWaveAnswered = event.target.value !== "" && event.target.validity.valid;
    if (setupWaveAnswered) {
      if (setupPause.contains(document.activeElement)) setupNext.focus({preventScroll:true});
      setupPause.hidden = true;
      setupLater.hidden = false;
    } else {
      setupWaveStartedAt = performance.now();
    }
    scheduleSetupPause();
  }
});
setupForm.onchange = event => {
  if (event.target.name === "goal") setupFields.gw.setCustomValidity("");
  if (setupTones[event.target.name]) refreshSetupPresentation();
};
setupFields.gw.oninput = () => setupFields.gw.setCustomValidity("");
setupFields.wt.oninput = () => setupFields.gw.setCustomValidity("");

setupForm.onsubmit = async event => {
  event.preventDefault();
  if (!window.__lpUser || setupNext.disabled) return;

  const {age, ht, wt, sex, act, goal, gw, pace, style, health} = setupFields;
  const skipped = health.value === "skip";
  if (setupStep === "gw") {
    const gain = goal.value === "gain";
    if (gain ? Number(gw.value) <= Number(wt.value) : Number(gw.value) >= Number(wt.value)) {
      gw.setCustomValidity(`Enter a goal weight ${gain ? "above" : "below"} your current weight.`);
      gw.reportValidity();
      return;
    }
  }
  if (!skipped && setupStep !== "style") {
    const path = setupPath();
    showSetupQuestion(path[path.indexOf(setupStep) + 1]);
    return;
  }
  const maintain = goal.value === "maintain";
  const profile = skipped ? {} : {
    age: Number(age.value), ht: Number(ht.value), wt: Number(wt.value),
    sex: sex.value, act: Number(act.value), goal: goal.value, style: style.value,
    gw: maintain ? Number(wt.value) : Number(gw.value),
    pace: maintain ? S.pace : Number(pace.value),
  };
  const account = window.__lpUser;
  setupNext.disabled = setupBack.disabled = true;
  setupFeedback.hidden = true;
  Object.assign(S, profile, {onboarding: skipped ? "skipped" : "complete"});
  cur = calc();
  save();
  const synced = await window.LPsaveSetup?.();
  setupNext.disabled = setupBack.disabled = false;
  if (window.__lpUser !== account) return;
  if (synced) {
    location.assign("index.html");
    return;
  }
  setupLater.textContent = "Open dashboard";
  setupFeedback.textContent = "Saved on this device. Your account couldn’t sync right now. You can retry or open the dashboard.";
  setupFeedback.hidden = false;
};

startSetupWaves();
showSetupQuestion("health", false);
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
