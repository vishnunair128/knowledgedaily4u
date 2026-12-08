"use strict";

(() => {
  const platform = window.Capacitor;
  if (!platform?.isPluginAvailable("LeanPlateSteps")) return;

  const panel = document.getElementById("health-connect-steps");
  if (!panel) return;
  const tracker = platform.Plugins.LeanPlateSteps;
  const status = panel.querySelector("[role=status]");
  const primary = panel.querySelector("[data-step-action]");
  const disconnect = panel.querySelector("[data-step-disconnect]");
  const number = new Intl.NumberFormat();
  let busy = false;
  let state = "loading";
  panel.hidden = false;

  function show(result, denied = false) {
    state = result.status;
    primary.hidden = false;
    disconnect.hidden = state !== "connected";
    if (state === "connected") {
      status.textContent = Number.isSafeInteger(result.steps) && result.steps >= 0
        ? number.format(result.steps) + " steps today"
        : "Health Connect hasn’t reported any steps for today yet.";
      primary.textContent = "Refresh steps";
    } else if (state === "disconnected") {
      status.textContent = denied
        ? "Step permission wasn’t granted. You can try again or enter your steps manually below."
        : "Connect to see today’s steps from compatible apps and devices.";
      primary.textContent = "Connect Health Connect";
    } else if (state === "updateRequired") {
      status.textContent = "Install or update Health Connect to connect a tracker. You can also enter your steps below.";
      primary.textContent = "Open Health Connect listing";
    } else {
      status.textContent = "Health Connect is unavailable on this phone. You can enter your steps manually below.";
      primary.hidden = true;
    }
  }

  async function run(action) {
    if (busy) return;
    busy = true;
    primary.disabled = disconnect.disabled = true;
    try {
      if (action === "disconnect") {
        show(await tracker.disconnect());
      } else if (action === "connect") {
        const result = await tracker.connect();
        show(result.status === "connected" ? await tracker.getToday() : result,
          result.status === "disconnected");
      } else if (action === "install") {
        await tracker.openProviderListing();
      } else {
        show(await tracker.getToday());
      }
    } catch {
      if (state === "loading") {
        primary.hidden = false;
        primary.textContent = "Try again";
      }
      status.textContent = "Couldn’t check Health Connect. Try again or enter your steps manually below.";
    } finally {
      busy = false;
      primary.disabled = disconnect.disabled = false;
    }
  }

  primary.onclick = () => run(state === "disconnected" ? "connect"
    : state === "updateRequired" ? "install" : "check");
  disconnect.onclick = () => run("disconnect");
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) run("check");
  });
  run("check");
})();
