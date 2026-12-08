"use strict";

(() => {
  const screen = document.querySelector("[data-health-screen]");
  if (!screen) return;
  const paged = screen.dataset.healthScreen === "onboarding";

  const questions = [
    {
      key: "urgent",
      title: "Are you having urgent symptoms right now?",
      description: "For example, sudden or severe chest pain or pressure, severe trouble breathing, possible stroke symptoms, or fainting without fully recovering.",
    },
    {
      key: "condition",
      title: "Do you have a health condition that could affect changes to eating or exercise?",
      description: "Consider heart or circulation problems, high blood pressure, diabetes or low blood sugar, breathing problems, kidney or liver disease, and other conditions that need monitoring. Include any serious, new, or worsening condition or unexplained symptoms.",
      detail: "Which apply?",
      options: ["Heart or circulation", "Blood pressure", "Blood sugar", "Breathing", "Kidney or liver", "New, worsening, or unexplained symptoms", "Another condition"],
    },
    {
      key: "care",
      title: "Are you pregnant, breastfeeding, or following a clinician-directed nutrition plan?",
      description: "Include current or past eating disorder concerns, which can make calorie tracking or weight targets unsuitable.",
    },
    {
      key: "injury",
      title: "Do you have an injury, ongoing pain, or a recent procedure that affects how you move?",
      description: "Think about head injuries or concussion, recent surgery or fractures, back or joint pain, swelling, instability, and pain with walking, impact, lifting, or overhead movements.",
      detail: "Which issues are you dealing with?",
      options: ["Head injury or concussion", "Recent surgery or fracture", "Back or neck pain", "Joint or muscle pain", "Swelling, weakness, or instability", "Another injury or limitation"],
    },
    {
      key: "medication",
      title: "Do you take medicines that could affect eating, hydration, or exercise?",
      description: "Consider insulin or other blood sugar medicines, blood pressure or heart medicines, diuretics, blood thinners, and weight-loss medicines. Include recent changes or side effects such as dizziness. If you’re unsure what your medicine affects, choose “Unsure.”",
      detail: "Which medicines or changes apply?",
      options: ["Insulin or other blood sugar medicine", "Blood pressure or heart medicine", "Diuretic", "Blood thinner", "Weight-loss medicine", "Recent medication change or side effects", "Another medicine"],
    },
    {
      key: "restrictions",
      title: "Has a healthcare professional told you to avoid or limit anything?",
      description: "For example, running, jumping, heavy lifting, specific movements or exercise intensity, calorie restriction, fasting, certain foods, fluids, or supplements.",
      detail: "What have you been told to avoid or limit?",
      options: ["Running, jumping, or impact", "Lifting or strenuous exercise", "Specific movements", "Calorie restriction or fasting", "Certain foods or supplements", "Fluid intake", "Another activity or diet change"],
    },
  ];
  const advice = {
    urgent: "Call your local emergency number now. Seek emergency care for these symptoms before using Lean Plate.",
    consult: "Please consult a doctor or the clinician managing your care before changing your diet or exercise. Follow the restrictions you were given and take any medication questions to your prescriber or pharmacist.",
  };

  screen.innerHTML = `
    <p>Choose Yes, No, or Unsure for each question. Your answers stay in this page and are cleared when you leave or reload it.</p>
    ${questions.map(({key, title, description, detail, options}) => `
      <fieldset class="health-question" data-health-key="${key}" aria-describedby="health-${key}-description">
        <legend>${title}</legend>
        <p id="health-${key}-description">${description}</p>
        <div class="health-options">
          ${[["yes", "Yes"], ["no", "No"], ["unsure", "Unsure"]].map(([value, label]) =>
            `<label><input type="radio" name="health-${key}" value="${value}" autocomplete="off"> ${label}</label>`).join("")}
        </div>
        ${options ? `<div class="health-details" data-health-detail="${key}" role="group" aria-labelledby="health-${key}-detail" hidden>
          <p id="health-${key}-detail"><strong>${detail}</strong> Select any that apply.</p>
          ${options.map(label => `<label><input type="checkbox" autocomplete="off" disabled> ${label}</label>`).join("")}
        </div>` : ""}
      </fieldset>${key === "urgent" ? '<p class="health-advice health-urgent" role="alert" hidden></p>' : ""}`).join("")}
    <p class="health-advice health-consult" role="alert" hidden></p>
  `;
  if (paged) {
    for (const {key, title} of questions) {
      const fieldset = screen.querySelector(`[data-health-key="${key}"]`);
      const panel = document.createElement("div");
      panel.className = "setup-question";
      panel.dataset.step = "health-" + key;
      panel.hidden = true;
      const heading = document.createElement("h2");
      heading.id = "setup-health-heading-" + key;
      heading.tabIndex = -1;
      heading.textContent = title;
      fieldset.before(panel);
      fieldset.querySelector("legend").remove();
      fieldset.setAttribute("aria-labelledby", heading.id);
      panel.append(heading, fieldset);
    }
    screen.querySelector(".health-urgent").remove();
    screen.querySelector(".health-consult").remove();
  }
  const urgentNotice = screen.querySelector(".health-urgent");
  const consultNotice = screen.querySelector(".health-consult");
  const answer = key => screen.querySelector(`[name="health-${key}"]:checked`)?.value;
  const status = () => {
    if (answer("urgent") === "yes") return "urgent";
    if (questions.some(({key}) => answer(key) === "yes" || answer(key) === "unsure")) return "consult";
    return questions.every(({key}) => answer(key) === "no") ? "continue" : "incomplete";
  };
  const refresh = () => {
    const current = status();
    for (const [outcome, notice] of [["urgent", urgentNotice], ["consult", consultNotice]]) {
      if (!notice) continue;
      const message = current === outcome ? advice[outcome] : "";
      if (message !== notice.textContent) notice.textContent = message;
      notice.hidden = !message;
    }
    if (!paged) screen.querySelectorAll("fieldset:not(:first-of-type)").forEach(fieldset => {
      fieldset.hidden = current === "urgent";
    });
    for (const detail of screen.querySelectorAll("[data-health-detail]")) {
      const response = answer(detail.dataset.healthDetail);
      detail.hidden = current === "urgent" || (response !== "yes" && response !== "unsure");
      for (const input of detail.querySelectorAll("input")) input.disabled = detail.hidden || !!detail.closest(".setup-question[hidden]");
    }
  };
  const validate = key => {
    if (key ? answer(key) : status() !== "incomplete") return true;
    const missing = key || questions.find(question => !answer(question.key)).key;
    const firstOption = screen.querySelector(`[name="health-${missing}"]`);
    firstOption.setCustomValidity("Choose Yes, No, or Unsure.");
    firstOption.reportValidity();
    firstOption.setCustomValidity("");
    return false;
  };
  const clear = () => {
    for (const option of screen.querySelectorAll("input")) option.checked = false;
    refresh();
  };
  screen.addEventListener("change", refresh);
  window.addEventListener("pagehide", clear);
  window.LPhealthScreen = {status, validate, refresh, clear, advice, steps:questions.map(({key}) => "health-" + key)};
})();
