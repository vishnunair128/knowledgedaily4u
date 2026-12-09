(() => {
  const buttons = [...document.querySelectorAll("[data-plan]")];
  const refresh = document.getElementById("prefresh");
  const cancel = document.getElementById("pcancel");
  const note = document.getElementById("paynote");
  const status = document.getElementById("pmsg");
  const availability = document.getElementById("plus-checkout-availability");
  const confirmation = document.getElementById("plus-confirmation");
  const emailForm = document.getElementById("plus-email-form");
  const accountEmail = document.getElementById("plus-account-email");
  const emailInput = document.getElementById("plus-confirm-email");
  const billing = document.getElementById("plus-billing-summary");
  const dialogStatus = document.getElementById("plus-confirm-status");
  const signIn = document.getElementById("plus-confirm-sign-in");
  const checkAvailability = document.getElementById("plus-confirm-retry");
  const continueButton = document.getElementById("plus-confirm-continue");
  const plans = {
    monthly: { firstPeriod: "1 month", renewal: "₹9 every month" },
    quarterly: { firstPeriod: "3 months", renewal: "₹25 every 3 months" },
    yearly: { firstPeriod: "1 year", renewal: "₹79 every year" },
  };
  let selection = null;
  let busy = false;
  let checkoutLibrary;
  let checkingPlan = false;
  let paymentCheck;
  const pendingPaymentKey = "lp_plus_payment_pending";
  const paymentDelays = [0, 2000, 4000, 8000, 12000, 18000];

  function pendingPayment(account) {
    if (!account) return false;
    try {
      const saved = JSON.parse(localStorage.getItem(pendingPaymentKey));
      return saved?.uid === account.uid && saved.until > Date.now();
    } catch {
      return false;
    }
  }

  function rememberPayment(account) {
    try {
      localStorage.setItem(pendingPaymentKey, JSON.stringify({
        uid: account.uid, until: Date.now() + 30 * 60 * 1000,
      }));
    } catch {}
  }

  function clearPendingPayment(account) {
    if (!pendingPayment(account)) return;
    try { localStorage.removeItem(pendingPaymentKey); } catch {}
  }

  function hasActivePlus(account, plan = window.LPplan) {
    return Boolean(account && plan?.uid === account.uid && plan.exp > Date.now());
  }

  function activeMessage(plan) {
    const date = new Date(plan.exp).toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric",
      hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone: "Asia/Kolkata",
    });
    return "Plus is active until " + date + ".";
  }

  function checkoutBlocker(account, plan) {
    if (!account) return "Sign in to start a subscription.";
    if (!account.emailVerified || !account.email) return "Use a Lean Plate account with a verified email to subscribe.";
    if (!plan || plan.uid !== account.uid || checkingPlan) return "Checking your Plus account…";
    if (plan.exp > Date.now()) return "Plus is already active on this account.";
    if (plan.canCancel) return "This account already has a subscription. Check Your plan to manage it.";
    if (plan.unavailable) return "We couldn’t check checkout availability. Try again.";
    if (plan.checkoutEnabled !== true) return "New subscriptions are temporarily unavailable.";
    return "";
  }

  function renderConfirmation() {
    if (!selection || !confirmation.open) return;
    const account = window.__lpUser;
    const plan = window.LPplan;
    const blocker = checkoutBlocker(account, plan);
    accountEmail.textContent = account?.email || "Sign in to see your account email";
    dialogStatus.textContent = blocker;
    dialogStatus.hidden = !blocker;
    signIn.hidden = Boolean(account);
    checkAvailability.hidden = !account?.emailVerified || checkingPlan || !blocker ||
      Boolean(plan?.uid === account.uid && (plan.exp > Date.now() || plan.canCancel));
    emailInput.disabled = continueButton.disabled = Boolean(blocker) || busy;
  }

  function render() {
    const user = window.__lpUser;
    const plan = window.LPplan;
    const available = plan?.uid === user?.uid && plan?.checkoutEnabled === true;
    for (const button of buttons) button.disabled = busy;
    const active = hasActivePlus(user, plan);
    if (active) clearPendingPayment(user);
    availability.textContent = !user ? "Sign in to check whether you can subscribe."
      : active ? activeMessage(plan)
      : pendingPayment(user) ? "If you completed payment, we’ll check for Plus access automatically. You can also select Check Plus status."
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
    renderConfirmation();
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

  async function checkStatus(account, waitForPayment = pendingPayment(account)) {
    if (!account || window.__lpUser !== account) return;
    if (paymentCheck?.account === account) {
      paymentCheck.waitForPayment ||= waitForPayment;
      return;
    }

    const job = { account, waitForPayment };
    paymentCheck = job;
    status.textContent = waitForPayment ? "Checking for your Plus activation…" : "Checking your Plus status…";
    let result;
    try {
      for (const delay of paymentDelays) {
        if (delay && !job.waitForPayment) break;
        if (delay) await new Promise(resolve => setTimeout(resolve, delay));
        if (window.__lpUser !== account || paymentCheck !== job) return;

        try {
          result = await window.LPrefreshPlan?.();
        } catch {
          result = null;
        }
        if (window.__lpUser !== account || paymentCheck !== job) return;
        const active = hasActivePlus(account, result) ? result : window.LPplan;
        if (hasActivePlus(account, active)) {
          clearPendingPayment(account);
          status.textContent = activeMessage(active);
          render();
          return;
        }
      }
      status.textContent = job.waitForPayment
        ? "Plus activation has not appeared yet. If you paid, use Check Plus status again before making another payment."
        : !result || result.unavailable ? "We couldn’t check your plan. Try again shortly."
        : "There’s no active Plus plan on this account.";
    } finally {
      if (paymentCheck === job) paymentCheck = null;
    }
  }

  function resumePaymentCheck() {
    const account = window.__lpUser;
    if (!document.hidden && pendingPayment(account) && !hasActivePlus(account)) checkStatus(account, true);
  }

  async function checkPlanForConfirmation() {
    if (checkingPlan) return;
    const account = window.__lpUser;
    if (!account) return;
    checkingPlan = true;
    renderConfirmation();
    try {
      await window.LPrefreshPlan?.();
    } finally {
      checkingPlan = false;
      renderConfirmation();
    }
  }

  function confirmPlan(plan) {
    if (!plans[plan] || busy || confirmation.open) return;
    const account = window.__lpUser;
    selection = { account, plan };
    const { firstPeriod, renewal } = plans[plan];
    billing.textContent = `Your first paid period is ${firstPeriod} from activation. It renews automatically at ${renewal} unless canceled or the billing term ends.`;
    emailInput.value = "";
    emailInput.setCustomValidity("");
    confirmation.showModal();
    renderConfirmation();
    if (account?.emailVerified && (!window.LPplan || window.LPplan.unavailable)) checkPlanForConfirmation();
    if (!emailInput.disabled) emailInput.focus();
  }

  async function subscribe({ account, plan }, email) {
    if (busy || window.__lpUser !== account || checkoutBlocker(account, window.LPplan)) return;
    busy = true;
    status.textContent = "Opening secure checkout…";
    render();
    let opened = false;
    try {
      const Razorpay = await loadCheckout();
      if (window.__lpUser !== account) return;
      const checkout = await window.LPpayments.subscribe(account, plan, email);
      if (window.__lpUser !== account) return;
      const widget = new Razorpay({
        key: checkout.keyId,
        subscription_id: checkout.subscriptionId,
        name: "Lean Plate",
        description: "Lean Plate Plus",
        prefill: { email: checkout.email || account.email },
        readonly: { email: true },
        handler: () => {
          busy = false;
          render();
          if (window.__lpUser === account) checkStatus(account, true);
        },
        modal: { ondismiss: () => {
          busy = false;
          render();
          if (window.__lpUser === account) checkStatus(account, true);
        } },
      });
      rememberPayment(account);
      status.textContent = "Razorpay checkout is open.";
      widget.open();
      opened = true;
    } catch (error) {
      if (window.__lpUser === account) status.textContent = error.message || "Could not open checkout. Try again later.";
    } finally {
      if (!opened) busy = false;
      render();
    }
  }

  for (const button of buttons) button.addEventListener("click", () => confirmPlan(button.dataset.plan));
  emailInput.addEventListener("input", () => emailInput.setCustomValidity(""));
  document.getElementById("plus-confirm-cancel").addEventListener("click", () => confirmation.close());
  confirmation.addEventListener("close", () => { selection = null; });
  signIn.addEventListener("click", () => {
    confirmation.close();
    window.dispatchEvent(new CustomEvent("lp-open", { detail: "in" }));
  });
  checkAvailability.addEventListener("click", checkPlanForConfirmation);
  emailForm.addEventListener("submit", event => {
    event.preventDefault();
    const current = selection;
    if (!current || current.account !== window.__lpUser || checkoutBlocker(current.account, window.LPplan)) {
      renderConfirmation();
      return;
    }
    const email = emailInput.value.trim().toLowerCase();
    if (email !== current.account.email.trim().toLowerCase()) {
      emailInput.setCustomValidity("Enter the email shown above to continue.");
      emailInput.reportValidity();
      return;
    }
    confirmation.close();
    subscribe(current, email);
  });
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
    if (confirmation.open && selection?.account !== window.__lpUser) confirmation.close();
    status.textContent = "";
    render();
    resumePaymentCheck();
  });
  window.addEventListener("lp-render", render);
  window.addEventListener("pageshow", resumePaymentCheck);
  document.addEventListener("visibilitychange", resumePaymentCheck);
  render();
  resumePaymentCheck();
})();
