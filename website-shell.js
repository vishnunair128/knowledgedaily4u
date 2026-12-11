(() => {
  const page = document.body.dataset.p;
  const desktop = window.matchMedia("(min-width: 1000px)");
  const menu = document.getElementById("menud");
  const menuGroups = menu.querySelector(".mg");
  const headerActions = document.querySelector(".wrap > nav .navr");
  const main = document.getElementById("top");
  const originalMenu = [...menuGroups.children];
  const menuTitle = menu.querySelector(".mh span");
  menuTitle.id = "website-menu-title";
  menu.setAttribute("aria-labelledby", menuTitle.id);

  const sections = [
    ["Track", [
      ["Overview", "index.html", "index"],
      ["Food log", "food.html", "food"],
      ["Daily check-in", "check-in"],
      ["Workouts", "move.html"],
      ["Steps", "progress.html#steps"],
      ["Measurements", "progress.html#body-measurements"],
      ["Progress", "progress.html"],
      ["Performance", "performance.html"],
      ["Muscle Explorer", "muscles.html"],
    ]],
    ["Plan", [
      ["Calorie calculator", "calculator.html"],
      ["Meal plans", "meals.html", "meals"],
      ["Lean Plate Plus", "plus.html"],
    ]],
    ["Learn", [
      ["How-to guides", "guide.html"],
      ["Macros", "macros.html"],
      ["Myths and facts", "myths.html"],
      ["FAQ", "faq.html"],
    ]],
    ["Account and settings", [
      ["My account", "account.html"],
      ["Switch theme", "theme"],
      ["Sign out", "sign-out"],
      ["Support", "contact-us.html"],
      ["Suggestions", "suggestions.html"],
      ["Instagram", "https://www.instagram.com/leanplateapp/"],
    ]],
  ];
  const actions = {
    "check-in": () => window.LPcheckin(),
    theme: () => document.getElementById("tg").click(),
    "sign-out": () => window.dispatchEvent(new Event("lp-signout")),
  };

  function sectionElements(fromMenu = false) {
    return sections.map(([title, destinations]) => {
      const group = document.createElement("div");
      const heading = document.createElement("h2");
      heading.textContent = title;
      group.append(heading);
      for (const [label, destination, currentPage] of destinations) {
        const action = actions[destination];
        const control = document.createElement(action ? "button" : "a");
        control.textContent = label;
        if (action) {
          control.type = "button";
          control.addEventListener("click", () => {
            if (fromMenu) menu.close();
            action();
          });
        } else {
          control.href = destination;
          if (destination.startsWith("https:")) {
            control.target = "_blank";
            control.rel = "noopener noreferrer";
          }
          if (page === currentPage) control.setAttribute("aria-current", "page");
        }
        group.append(control);
      }
      return group;
    });
  }

  const account = document.createElement("a");
  account.href = "account.html";
  account.className = "add website-account";
  account.textContent = "My account";
  account.hidden = true;
  headerActions.prepend(account);

  const sidebar = document.createElement("aside");
  sidebar.className = "website-sidebar";
  sidebar.hidden = true;
  const navigation = document.createElement("nav");
  navigation.setAttribute("aria-label", "Lean Plate");
  navigation.tabIndex = 0;
  navigation.append(...sectionElements());
  const scrollHint = document.createElement("p");
  scrollHint.className = "website-sidebar-hint";
  scrollHint.id = "website-sidebar-hint";
  scrollHint.textContent = "Scroll for more navigation";
  navigation.setAttribute("aria-describedby", scrollHint.id);
  sidebar.append(navigation, scrollHint);
  main.before(sidebar);

  let active = false;
  function update() {
    const next = !!window.__lpUser && document.documentElement.dataset.shell !== "app" &&
      (page !== "meals" || desktop.matches);
    if (active === next) return;
    active = next;
    document.body.classList.toggle("website-member", active);
    account.hidden = sidebar.hidden = !active;
    menuGroups.replaceChildren(...(active ? sectionElements(true) : originalMenu));
  }

  window.addEventListener("lp-auth", update);
  window.addEventListener("lp-shell-changed", update);
  if (page === "meals") desktop.addEventListener("change", update);
  update();
})();
