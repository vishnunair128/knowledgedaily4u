(() => {
  const buttons = [...document.querySelectorAll("[data-plan]")];
  const refresh = document.getElementById("prefresh");
  const cancel = document.getElementById("pcancel");
  const note = document.getElementById("paynote");
  const status = document.getElementById("pmsg");
  const availability = document.getElementById("plus-checkout-availability");
  let busy = false;
  let checkoutLibrary;

  function render() {
    const user = window.__lpUser;
    const plan = window.LPplan;
    const active = plan?.exp > Date.now();
    const available = plan?.uid === user?.uid && plan?.checkoutEnabled === true;
    for (const button of buttons) {
      button.disabled = !available || busy || active || plan?.canCancel === true;
    }
    availability.textContent = !user ? "Sign in to check whether you can subscribe."
      : !plan ? "Checking whether checkout is available…"
      : plan.unavailable ? "Checkout status is unavailable. Check again shortly."
      : available ? "Plans renew automatically until canceled or the billing term ends."
      : "New subscriptions are temporarily unavailable.";
    note.hidden = true;
    refresh.hidden = !user;
    refresh.disabled = busy;
    cancel.hidden = !user || !plan?.canCancel || plan.cancelsAtEnd;
    cancel.disabled = busy;
    if (plan?.cancelsAtEnd) {
      note.hidden = false;
      note.textContent = "Auto-renewal is off. Plus continues through the paid period.";
    }
  }

  function loadCheckout() {
    if (!checkoutLibrary) {
      checkoutLibrary = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        const failure = () => {
          clearTimeout(timeout);
          script.remove();
          reject(new Error("Razorpay checkout did not load. Try again."));
        };
        const timeout = setTimeout(failure, 15000);
        script.onload = () => {
          if (typeof window.Razorpay !== "function") return failure();
          clearTimeout(timeout);
          resolve(window.Razorpay);
        };
        script.onerror = failure;
        document.head.append(script);
      }).catch(error => {
        checkoutLibrary = undefined;
        throw error;
      });
    }
    return checkoutLibrary;
  }

  async function checkStatus(account) {
    if (window.__lpUser !== account) return;
    const plan = await window.LPrefreshPlan();
    if (window.__lpUser !== account) return;
    status.textContent = !plan ? "We could not check your plan. Try again shortly."
      : plan.exp > Date.now() ? "Your Plus membership is active."
      : "No active Plus payment yet. If you completed checkout, wait and check again before retrying.";
  }

  async function subscribe(plan) {
    if (busy || window.LPplan?.checkoutEnabled !== true) return;
    const account = window.__lpUser;
    if (!account || window.LPplan?.uid !== account.uid) {
      window.dispatchEvent(new CustomEvent("lp-open", { detail: "in" }));
      return;
    }
    busy = true;
    status.textContent = "Opening secure checkout…";
    render();
    let opened = false;
    try {
      const Razorpay = await loadCheckout();
      if (window.__lpUser !== account) return;
      const checkout = await window.LPpayments.subscribe(account, plan);
      if (window.__lpUser !== account) return;
      const widget = new Razorpay({
        key: checkout.keyId,
        subscription_id: checkout.subscriptionId,
        name: "Lean Plate",
        description: "Lean Plate Plus",
        handler: async () => {
          if (window.__lpUser === account) status.textContent = "Checking for payment confirmation…";
          await checkStatus(account);
          busy = false;
          render();
        },
        modal: { ondismiss: () => {
          busy = false;
          if (window.__lpUser === account) status.textContent = "Checkout closed. Check your payment status if you already paid.";
          render();
        } },
      });
      widget.open();
      opened = true;
      status.textContent = "";
    } catch (error) {
      if (window.__lpUser === account) status.textContent = error.message || "Could not open checkout. Try again later.";
    } finally {
      if (!opened) busy = false;
      render();
    }
  }

  for (const button of buttons) button.addEventListener("click", () => subscribe(button.dataset.plan));
  refresh.addEventListener("click", () => checkStatus(window.__lpUser));
  cancel.addEventListener("click", async () => {
    const account = window.__lpUser;
    if (!account || busy || !window.confirm("Turn off auto-renewal? You will keep Plus through the paid period.")) return;
    busy = true;
    render();
    try {
      await window.LPpayments.cancel(account);
      if (window.__lpUser === account) {
        await window.LPrefreshPlan();
        if (window.__lpUser === account) status.textContent = "Auto-renewal is off.";
      }
    } catch (error) {
      if (window.__lpUser === account) status.textContent = error.message || "Could not turn off auto-renewal.";
    } finally {
      busy = false;
      render();
    }
  });
  window.addEventListener("lp-auth", () => {
    status.textContent = "";
    render();
  });
  window.addEventListener("lp-render", render);
  render();
})();
