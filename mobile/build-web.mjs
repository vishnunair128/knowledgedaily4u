import { access, mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

const sourceDirectory = process.argv[2];
const source = sourceDirectory
  ? pathToFileURL(resolve(sourceDirectory) + sep)
  : new URL("../", import.meta.url);
const output = new URL("./www/", import.meta.url);
const pages = [
  "account", "calculator", "cancellation-and-refund", "contact-us", "faq",
  "food", "guide", "index", "macros", "meals", "move", "myths", "performance",
  "privacy-policy", "progress", "setup", "shipping-and-exchange", "suggestions",
  "terms-and-conditions",
];
const anatomyAssets = ["muscles.css", "muscles.js", "anatomy-front.svg", "anatomy-back.svg"];
const siteArtwork = ["lean-plate-icon.png", "lean-plate-logo.jpg", "meal-hero.jpg", "wave-field.png"];
const hasMuscleExplorer = await access(new URL("muscles.html", source)).then(
  () => true,
  error => {
    if (error.code === "ENOENT") return false;
    throw error;
  },
);
if (hasMuscleExplorer) pages.push("muscles");

function replaceRequired(source, pattern, replacement) {
  const result = source.replace(pattern, replacement);
  if (result === source) throw new Error(`The website template changed: ${pattern}`);
  return result;
}

const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'">`;

const tabs = [
  ["index", "Home", "M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z"],
  ["food", "Food", "M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-4 0-5 4-5 8h5"],
  ["move", "Move", "M7 8v8m-3-6v4m13-6v8m3-6v4M7 12h10"],
  ["progress", "Progress", "M4 4v16h16M8 15l4-5 3 2 5-6"],
];

function preparePage(html, page) {
  html = replaceRequired(html, '<meta charset="utf-8">', '<meta charset="utf-8">' + policy);
  html = replaceRequired(html, /<script type="module" src="firebase-sync\.js(?:\?[^"]*)?"><\/script>/, "")
    .replace(/<link\b[^>]*href="https:\/\/fonts\.[^"]+"[^>]*>/g, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
  html = replaceRequired(html, "</head>", '<link rel="stylesheet" href="app-preview.css"></head>');
  if (page === "progress" && html.includes('id="health-connect-steps"')) {
    html = replaceRequired(html, "</body>", '<script src="android-steps.js"></script></body>');
  }
  if (page === "setup") return html;

  const links = tabs.map(([slug, label, path]) => {
    const current = slug === page || (slug === "progress" && page === "performance");
    return `<a href="${slug}.html"${current ? ' aria-current="page"' : ""}>\
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${label}</span></a>`;
  }).join("");
  return replaceRequired(html, /<\/(body)>/i, `<nav class="app-tabs" aria-label="App navigation">${links}</nav></$1>`);
}

await mkdir(output, { recursive: true });
const assets = new Map();
for (const page of pages) {
  const filename = page + ".html";
  let html = preparePage(await readFile(new URL(filename, source), "utf8"), page);
  if (page === "index") {
    html = replaceRequired(html, /<section id="bandsec">[\s\S]*?<\/section>/, "");
    html = replaceRequired(html, "</main>", `<section class="card app-plan"><h2>Make a plan that fits</h2>
<p>Your answers and logs stay on this device.</p><a class="add" href="setup.html">Set up your plan</a></section></main>`);
  }
  if (page === "account") {
    assets.set("plus.html", replaceRequired(html, /<main\b[^>]*>[\s\S]*?<\/main>/,
      '<main id="top"><h1>Lean Plate Plus</h1><p class="lead">Purchases are unavailable in this preview.</p></main>')
      .replace(/<title>[^<]*<\/title>/, "<title>Lean Plate Plus</title>"));
    html = replaceRequired(html, /<main\b[^>]*>[\s\S]*?<\/main>/, `<main id="top"><h1>Your plan</h1>
<p class="lead">Your setup and logs are stored on this device.</p><div class="action-row">
<a class="add" href="setup.html">Set up your plan</a><a class="text-link" href="performance.html">View performance</a><a class="text-link" href="progress.html#steps">Track steps</a></div></main>`);
  }
  assets.set(filename, html.replaceAll("My account", "Your plan"));
}

let app = await readFile(new URL("app.js", source), "utf8");
app = replaceRequired(app, /^const plusExp=\(\)=>\{[^]*?^function gate\(\)/m, "const plusExp = () => 0;\nfunction gate()");
app = replaceRequired(app, /else if\(!inn&&GUEST\.includes\(slug\)\)\{[^\n]*\n[^\n]*\n/, "");
app = replaceRequired(app, /,GUEST=\[[^\n]*\];/, ";");
app = replaceRequired(app, /^function an\(\)\{const u=window\.__lpUser;\$\("authnote"\)[^\n]*$/m,
  'function an(){$("authnote").textContent="Your history is saved on this device."}');
app = replaceRequired(app, /  const user=window\.__lpUser;\n(?:  hero\.classList\.toggle[^\n]*\n)?  \$\("bandsec"\)\.hidden=!!user;/,
  '  const activePlan=S.onboarding==="complete" || S.onboarding==="skipped";\n  hero.classList.toggle("signed-in-dashboard",activePlan);');
app = app.replace("for(const section of tools)section.hidden=!!user;", "for(const section of tools)section.hidden=activePlan;")
  .replace("if(tools)tools.hidden=!!user;", "if(tools)tools.hidden=activePlan;")
  .replace("if(!user){hero.innerHTML=welcome;return}", "if(!activePlan){hero.innerHTML=welcome;return}")
  .replace('  const name=esc((user.displayName||"there").split(" ")[0]);\n', "")
  .replace("Welcome, ${name}.", "Your week")
  .replace("My account", "Your plan")
  .replaceAll("Unlock this with a Plus plan, from ₹9 for a month.", "This feature is part of Lean Plate Plus.")
  .replace(/^const UNL=.*\nconst hh=.*\n/m, "")
  .replace(/^\$\("pgo"\)\.addEventListener[^\n]*\n/m, "");
assets.set("app.js", app);

const extras = await readFile(new URL("extras.js", source), "utf8");
assets.set("extras.js", extras.split("/* ---------- automatic upgrade after payment ---------- */")[0]);
assets.set("style.css", await readFile(new URL("style.css", source), "utf8"));
assets.set("app-preview.css", await readFile(new URL("./app-preview.css", import.meta.url), "utf8"));
for (const name of ["health-screen.js", "steps.js"]) {
  if ([...assets.values()].some(page => typeof page === "string" && page.includes(`src="${name}`))) {
    assets.set(name, await readFile(new URL(name, source), "utf8"));
  }
}
for (const name of ["android-steps.js", "steps-privacy.html"]) {
  assets.set(name, await readFile(new URL(name, import.meta.url), "utf8"));
}

let setup = await readFile(new URL("setup.js", source), "utf8");
setup = replaceRequired(setup, /let setupAccount = null;\n/, "")
  .replace(/function setupAuth\(\) \{[\s\S]*?  if \(S\.onboarding/, `function initializeSetup() {
  document.body.classList.add("setup-active");
  document.getElementById("setup-content").hidden = false;
  document.getElementById("setup-auth").hidden = true;
  if (S.onboarding`)
  .replace("!setupAccount || ", "")
  .replace("setupForm.onsubmit = async event => {", "setupForm.onsubmit = event => {")
  .replace("!window.__lpUser || ", "")
  .replace(/  const account = window\.__lpUser;\n/, "")
  .replace(/  const synced = await window\.LPsaveSetup\?\.\(\);[\s\S]*?setupFeedback\.hidden = false;/, '  location.assign("index.html");')
  .replace(/window\.addEventListener\("lp-auth", setupAuth\);\nif \("__lpUser" in window\) setupAuth\(\);/, "initializeSetup();");
assets.set("setup.js", setup);

if (hasMuscleExplorer) {
  for (const name of anatomyAssets) assets.set(name, await readFile(new URL(name, source)));
}
for (const name of siteArtwork) {
  const referenced = [...assets.values()].some(page => typeof page === "string" && page.includes(name));
  if (referenced) assets.set(name, await readFile(new URL(name, source)));
}

for (const [name, body] of assets) {
  if (typeof body === "string" && /razorpay\.com|rzp\.io|workers\.dev|firebase-sync\.js|id="paycode"/i.test(body)) {
    throw new Error(`Unexpected website payment or account integration in ${name}`);
  }
}

const staleAssets = (await readdir(output)).filter(name => !assets.has(name));
for (const name of staleAssets) {
  if (![...siteArtwork, ...anatomyAssets, "muscles.html"].includes(name)) {
    throw new Error(`Remove the unexpected generated asset www/${name} before syncing`);
  }
}
await Promise.all(staleAssets.map(name => unlink(new URL(name, output))));

await Promise.all([...assets].map(([name, body]) => writeFile(new URL(name, output), body)));
