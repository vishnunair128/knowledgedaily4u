(() => {
  const page = document.body.dataset.p;
  const desktop = window.matchMedia("(min-width: 1000px)");
  const sharedOnSmallScreens = page === "index" || page === "food";
  const menu = document.getElementById("menud");
  const menuGroups = menu.querySelector(".mg");
  const headerActions = document.querySelector(".wrap > nav .navr");
  const main = document.getElementById("top");
  const originalMenu = [...menuGroups.children];
  const menuTitle = menu.querySelector(".mh span");
  const originalTitleId = menuTitle.getAttribute("id");
  const originalMenuLabel = menu.getAttribute("aria-labelledby");

  function updateMenuLabel(shared) {
    if (shared) {
      menuTitle.id = "website-menu-title";
      menu.setAttribute("aria-labelledby", menuTitle.id);
    } else {
      if (originalTitleId === null) menuTitle.removeAttribute("id");
      else menuTitle.id = originalTitleId;
      if (originalMenuLabel === null) menu.removeAttribute("aria-labelledby");
      else menu.setAttribute("aria-labelledby", originalMenuLabel);
    }
  }

  if (sharedOnSmallScreens) updateMenuLabel(true);

  const sections = [
    ["Track", [
      ["Overview", "index.html"],
      ["Food log", "food.html"],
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
      ["Meal plans", "meals.html"],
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
  const policies = ["Policies", [
    ["Privacy policy", "privacy-policy.html"],
    ["Terms and conditions", "terms-and-conditions.html"],
    ["Cancellation and refund", "cancellation-and-refund.html"],
    ["Shipping and exchange", "shipping-and-exchange.html"],
  ]];
  const actions = {
    "check-in": () => window.LPcheckin(),
    theme: () => document.getElementById("tg").click(),
    "sign-out": () => window.dispatchEvent(new Event("lp-signout")),
  };

  function sectionElements(fromMenu = false) {
    const visibleSections = desktop.matches ? [...sections, policies] : sections;
    return visibleSections.map(([title, destinations]) => {
      const group = document.createElement("div");
      const heading = document.createElement("h2");
      heading.textContent = title;
      group.append(heading);
      for (const [label, destination] of destinations) {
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
  const scrollHint = document.createElement("p");
  scrollHint.className = "website-sidebar-hint";
  scrollHint.id = "website-sidebar-hint";
  scrollHint.textContent = "Scroll for more navigation";
  navigation.setAttribute("aria-describedby", scrollHint.id);
  sidebar.append(navigation, scrollHint);
  main.before(sidebar);

  function updateCurrentPage() {
    const hash = page === "progress" && ["#steps", "#body-measurements"].includes(location.hash)
      ? location.hash
      : "";
    const destination = page + ".html" + hash;
    for (const root of [navigation, menuGroups]) {
      for (const link of root.querySelectorAll("a")) {
        if (link.getAttribute("href") === destination) {
          link.setAttribute("aria-current", hash ? "location" : "page");
        } else {
          link.removeAttribute("aria-current");
        }
      }
    }
  }

  let active = false;
  let wasDesktop = desktop.matches;
  const sidebarScrollKey = "leanplate.desktopSidebarScroll";

  function saveSidebarScroll() {
    if (!active || !desktop.matches) return;
    try {
      sessionStorage.setItem(sidebarScrollKey, String(navigation.scrollTop));
    } catch {
      // The sidebar still works when browser storage is unavailable.
    }
  }

  function restoreSidebarScroll() {
    if (!active || !desktop.matches) return;
    try {
      const position = Number(sessionStorage.getItem(sidebarScrollKey));
      if (Number.isFinite(position) && position >= 0) navigation.scrollTop = position;
    } catch {
      // Keep the current scroll position when browser storage is unavailable.
    }
  }

  function update() {
    const wide = desktop.matches;
    const next = !!window.__lpUser && document.documentElement.dataset.shell !== "app" &&
      (sharedOnSmallScreens || wide);
    if (active === next && (!next || wasDesktop === wide)) return;
    active = next;
    wasDesktop = wide;
    document.body.classList.toggle("website-member", active);
    account.hidden = sidebar.hidden = !active;
    const restoreMenuFocus = menu.open && menuGroups.contains(document.activeElement);
    updateMenuLabel(sharedOnSmallScreens || active);
    if (active) navigation.replaceChildren(...sectionElements());
    menuGroups.replaceChildren(...(active ? sectionElements(true) : originalMenu));
    if (restoreMenuFocus) menu.querySelector("[data-close]").focus();
    if (active) {
      updateCurrentPage();
      restoreSidebarScroll();
    }
  }

  navigation.addEventListener("scroll", saveSidebarScroll, { passive: true });
  window.addEventListener("pagehide", saveSidebarScroll);
  window.addEventListener("pageshow", event => {
    if (event.persisted) restoreSidebarScroll();
  });
  window.addEventListener("lp-auth", update);
  window.addEventListener("lp-shell-changed", update);
  window.addEventListener("hashchange", () => {
    if (active) updateCurrentPage();
  });
  desktop.addEventListener("change", update);
  update();
})();
