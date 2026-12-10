const CAMPAIGN = "homemade_meal_signup";
const ENDPOINT = "https://leanplate-campaigns.vishnunair128-99e.workers.dev";
const VISIT_KEY = "lp_facebook_campaign";
const PENDING_KEY = "lp_facebook_campaign_pending";
const VARIANTS = new Set(["walkthrough", "feature_teaser"]);
const MAX_AGE = 7 * 86400000;
let visitRequest;
let signupRequest;
const memory = new Map();

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) ?? memory.get(key) ?? null; }
  catch { return memory.get(key) ?? null; }
}

function write(key, value) {
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function campaignVisit() {
  const saved = read(VISIT_KEY);
  if (saved && Date.now() - saved.arrived < MAX_AGE) return saved;
  const params = new URLSearchParams(location.search);
  const variant = params.get("utm_content");
  if (params.get("utm_source") !== "facebook" || params.get("utm_medium") !== "organic_social" ||
      params.get("utm_campaign") !== CAMPAIGN || !VARIANTS.has(variant)) return null;
  if (typeof globalThis.crypto?.randomUUID !== "function") return null;
  const result = {visitId: crypto.randomUUID(), variant, test: params.get("lp_qa") === "1", arrived: Date.now()};
  write(VISIT_KEY, result);
  return result;
}

const visit = campaignVisit();

function report(path, payload, token) {
  return fetch(ENDPOINT + path, {
    method: "POST",
    headers: {"Content-Type": "application/json", ...(token ? {Authorization: "Bearer " + token} : {})},
    body: JSON.stringify({campaign: CAMPAIGN, ...payload}),
    keepalive: true,
  });
}

function registerVisit() {
  if (!visit) return Promise.resolve(false);
  if (!visitRequest) {
    const {visitId, variant, test} = visit;
    visitRequest = report("/visit", {visitId, variant, test}).then(reply => reply.ok, () => false);
    visitRequest.then(ok => { if (!ok) visitRequest = null; });
  }
  return visitRequest;
}

export function resumeCampaignSignup(account) {
  const pending = read(PENDING_KEY);
  if (!visit || !pending || !account || pending.uid !== account.uid || pending.visitId !== visit.visitId) return;
  if (!signupRequest) {
    signupRequest = (async () => {
      if (!await registerVisit()) return;
      const token = await account.getIdToken();
      const response = await report("/signup", {visitId: visit.visitId}, token);
      if (response.ok || [400, 401, 409].includes(response.status)) write(PENDING_KEY, null);
    })().catch(() => {}).finally(() => { signupRequest = null; });
  }
  return signupRequest;
}

export async function recordCampaignSignup(account) {
  if (!visit) return;
  write(PENDING_KEY, {uid: account.uid, visitId: visit.visitId});
  let timer;
  await Promise.race([
    resumeCampaignSignup(account),
    new Promise(resolve => { timer = setTimeout(resolve, 2000); }),
  ]);
  clearTimeout(timer);
}

void registerVisit();
