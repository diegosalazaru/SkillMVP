import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";

// Use the browser and driver already on the hosted runner; never download one.
function executable(names) {
  for (const name of names) {
    try { return execFileSync("which", [name], { encoding: "utf8" }).trim(); }
    catch { /* try next known binary */ }
  }
  throw new Error("Missing required executable: " + names.join(" or "));
}
function version(path) {
  const output = execFileSync(path, ["--version"], { encoding: "utf8", timeout: 10000 }).trim();
  const number = output.match(/\b\d+\.\d+\.\d+\.\d+\b/)?.[0];
  assert.ok(number, "Unrecognized version: " + output);
  return number;
}
const chrome = executable(["google-chrome", "google-chrome-stable", "chromium"]);
const chromedriver = executable(["chromedriver"]);
const browserVersion = version(chrome);
const driverVersion = version(chromedriver);
console.log("Browser " + chrome + " " + browserVersion + "; driver " + chromedriver + " " + driverVersion);
assert.equal(browserVersion.split(".").slice(0, 3).join("."),
  driverVersion.split(".").slice(0, 3).join("."), "Chrome and ChromeDriver build versions differ");

async function freePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}
function start(command, args, label) {
  const proc = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
  proc.on("error", error => console.error(label + " process:", error.message));
  proc.stdout.on("data", chunk => process.stdout.write(label + ": " + chunk));
  proc.stderr.on("data", chunk => process.stderr.write(label + ": " + chunk));
  return proc;
}
async function stop(proc) {
  if (!proc || proc.exitCode !== null || proc.signalCode !== null) return;
  const closed = once(proc, "close").catch(() => {});
  proc.kill();
  await Promise.race([closed, delay(3000)]);
  if (proc.exitCode === null && proc.signalCode === null) {
    proc.kill("SIGKILL");
    await Promise.race([closed, delay(3000)]);
  }
}
async function waitFor(label, check, timeout = 15000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) { last = error; }
    await delay(150);
  }
  throw new Error("Timed out: " + label + (last ? " (" + last.message + ")" : ""));
}

const elementKey = "element-6066-11e4-a52e-4f735466cecf";
let driver, server;
const appOrigin = "http://127.0.0.1:" + await freePort();
const driverOrigin = "http://127.0.0.1:" + await freePort();
assert.notEqual(appOrigin, driverOrigin, "Local service ports collided");

async function request(method, path, body) {
  const response = await fetch(driverOrigin + path, {
    method,
    ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(20000),
    redirect: "error"
  });
  const payload = await response.json();
  if (!response.ok || payload.value?.error) {
    throw new Error(method + " " + path + ": " + (payload.value?.message ?? response.status));
  }
  return payload.value;
}
const titles = [
  "Google Data Analytics Professional Certificate",
  "Get started with Microsoft data analytics",
  "IBM Data Analyst Professional Certificate"
];
async function journey(width, height) {
  const profile = await mkdtemp(join(tmpdir(), "skillcompare-browser-"));
  let sessionId;
  try {
    const created = await request("POST", "/session", {
      capabilities: { alwaysMatch: {
        browserName: "chrome",
        "goog:chromeOptions": {
          binary: chrome,
          args: ["--headless=new", "--disable-dev-shm-usage", "--no-first-run", "--no-default-browser-check",
            "--disable-background-networking", "--no-proxy-server",
            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
            "--user-data-dir=" + profile, "--window-size=" + width + "," + height],
          ...(width < 500 ? { mobileEmulation: { deviceMetrics: { width, height, pixelRatio: 1, mobile: true, touch: true } } } : {})
        }
      } }
    });
    sessionId = created.sessionId;
    assert.ok(sessionId, "Missing WebDriver session ID");
    const call = (method, path, body) => request(method, "/session/" + sessionId + path, body);
    const js = (script, args = []) => call("POST", "/execute/sync", { script, args });
    const find = (selector) => call("POST", "/element", { using: "css selector", value: selector });
    const xpath = (selector) => call("POST", "/element", { using: "xpath", value: selector });
    async function click(element) {
      await js("arguments[0].scrollIntoView({block:'center',inline:'nearest'});", [element]);
      await call("POST", "/element/" + element[elementKey] + "/click", {});
    }
    const status = () => js("return [...document.querySelectorAll('[role=status]')].map(e => e.textContent.trim());");
    async function assertLayout(stage) {
      const layout = await js("return {width:innerWidth, html:document.documentElement.scrollWidth, body:document.body.scrollWidth, origin:location.origin};");
      assert.equal(layout.origin, appOrigin, stage + " navigated outside the local app");
      assert.equal(layout.width, width, stage + " unexpected viewport");
      assert.ok(Math.max(layout.html, layout.body) <= width, stage + " horizontal overflow: " + JSON.stringify(layout));
    }
    async function choose(label, value) {
      const select = await xpath("//label[starts-with(normalize-space(.),'" + label + "')]/select");
      await js("arguments[0].scrollIntoView({block:'center'});", [select]);
      const option = await xpath("//label[starts-with(normalize-space(.),'" + label + "')]/select/option[@value='" + value + "']");
      await call("POST", "/element/" + option[elementKey] + "/click", {});
      await waitFor(label + " selected " + value, () => js("return arguments[0].value === arguments[1];", [select, value]));
    }
    const courseButton = title => xpath("//article[.//h3[normalize-space(.)='" + title + "']]//button[@aria-pressed]");
    const pressed = element => js("return arguments[0].getAttribute('aria-pressed') === 'true';", [element]);

    await call("POST", "/url", { url: appOrigin + "/" });
    const search = await waitFor("home search", () => find('input[aria-label="Search available skills"]'));
    await assertLayout("home");
    await call("POST", "/element/" + search[elementKey] + "/value", { text: "Power BI" });
    await click(await xpath("//button[normalize-space(.)='Search skills']"));
    await waitFor("Data Analysis route", () => js("return location.pathname === '/skills/data-analysis' && !!document.querySelector('#course-discovery-filters');"));
    const count = await waitFor("initial course summary", async () => {
      const match = (await status()).join(" ").match(/(\d+) of (\d+) courses shown\./);
      return match && +match[1] === +match[2] && +match[2] > 2 ? +match[2] : 0;
    });
    await assertLayout("skill");

    const expectedProvider = [
      "https://www.coursera.org/professional-certificates/google-data-analytics",
      "https://learn.microsoft.com/en-us/training/paths/data-analytics-microsoft/"
    ];
    const plus = "https://www.coursera.org/courseraplus";
    const detailPaths = [
      "/courses/google-data-analytics-google",
      "/courses/data-analytics-microsoft-learn",
      "/courses/ibm-data-analyst-ibm"
    ];
    const scopedActions = (title = null) => js(
      "const root=arguments[0]===null?document:[...document.querySelectorAll('article')].find(e=>e.querySelector('h3')?.textContent.trim()===arguments[0]); " +
      "return [...(root?.querySelectorAll('a')??[])].filter(a=>['Open provider page','Open verified pricing path'].includes(a.textContent.trim())).map(a=>({href:a.href,label:a.textContent.trim(),target:a.target,rel:a.rel,visible:a.getClientRects().length>0}));",
      [title]);
    async function assertActions(index, title = null) {
      const actions = await scopedActions(title);
      const provider = actions.filter(a => a.label === "Open provider page");
      const price = actions.filter(a => a.label === "Open verified pricing path");
      assert.deepEqual(provider.map(a => a.href), [expectedProvider[index]], "single provider CTA");
      assert.deepEqual(price.map(a => a.href), index === 0 ? [plus] : [], "distinct pricing CTA only");
      assert.ok(actions.every(a => a.visible && a.target === "_blank" && a.rel.includes("noopener") && a.rel.includes("noreferrer")),
        "provider/pricing action must be visible and isolated");
    }
    await assertActions(0, titles[0]);
    await assertActions(1, titles[1]);

    await choose("Platform", "Coursera");
    await choose("Price", "subscription");
    await waitFor("nonempty reduced Coursera subscription results", async () => {
      const match = (await status()).join(" ").match(/(\d+) of (\d+) courses shown with current filters/);
      return match && +match[1] > 0 && +match[1] < count && +match[2] === count;
    });
    await choose("Platform", "Microsoft Learn");
    await waitFor("empty Microsoft Learn subscription results", async () =>
      (await status()).some(value => value.startsWith("0 of " + count + " courses shown with current filters"))
      && await js("return document.body.innerText.includes('No courses match these filters.');"));
    await assertLayout("empty filters");
    const clear = await xpath("//button[normalize-space(.)='Clear filters']");
    // Activate the focused control through the keyboard, then check focus recovery.
    await call("POST", "/element/" + clear[elementKey] + "/value", { text: "\uE007" });
    await waitFor("clear filters restores results and summary focus", async () =>
      (await status()).includes(count + " of " + count + " courses shown.")
      && await js("return document.activeElement.matches('p[role=status]') && [...document.querySelectorAll('#course-discovery-filters select')].every(e=>e.value==='All');"));

    for (const [index, title] of titles.slice(0, 2).entries()) {
      const button = await courseButton(title);
      assert.ok(!(await pressed(button)), title + " appeared preselected");
      await click(button);
      await waitFor("selected " + title, async () => await pressed(await courseButton(title))
        && (await status()).some(value => value.startsWith((index + 1) + " of 2 courses selected.")));
      await assertLayout("selection " + (index + 1));
    }
    const third = await courseButton(titles[2]);
    assert.ok(await js("return arguments[0].disabled && arguments[0].textContent.trim()==='Comparison full' && arguments[0].getAttribute('aria-pressed')==='false';", [third]),
      "Third course must be visibly disabled and not selected");
    await click(await xpath("//button[normalize-space(.)='Compare courses']"));
    await waitFor("exact comparison URL and heading", () => js(
      "return location.pathname==='/compare' && new URLSearchParams(location.search).get('ids')==='google-data-analytics-google,data-analytics-microsoft-learn' && document.querySelector('h1')?.textContent.trim()===arguments[0];",
      [titles[0] + " vs " + titles[1]]
    ));
    await assertLayout("comparison");
    // Inspect destinations and their labels without following any outbound anchors.
    const expectedPair = "google-data-analytics-google,data-analytics-microsoft-learn";
    for (const [index, path] of detailPaths.slice(0, 2).entries()) {
      await call("POST", "/url", { url: appOrigin + path });
      await waitFor("exact course detail and restored selection", () => js(
        "return location.pathname===arguments[0] && document.querySelector('h1')?.textContent.trim()===arguments[1] && [...document.querySelectorAll('button')].filter(e=>e.textContent.trim()==='Remove from compare' && e.getAttribute('aria-pressed')==='true' && !e.disabled).length===2;",
        [path,titles[index]]));
      await assertActions(index);
      await assertLayout("course detail " + index);
    }
    // Both detail controls must expose and enforce the same selection cap as cards.
    await call("POST", "/url", { url: appOrigin + detailPaths[2] });
    await waitFor("third-course detail and full pair restored", () => js(
      "return location.pathname===arguments[0] && document.querySelector('h1')?.textContent.trim()===arguments[1] && [...document.querySelectorAll('a')].some(a=>a.textContent.trim()==='Open comparison' && new URL(a.href).searchParams.get('ids')===arguments[2]);",
      [detailPaths[2],titles[2],expectedPair]));
    const fullControls = await js("return [...document.querySelectorAll('button')].filter(e=>['Add to compare','Comparison full'].includes(e.textContent.trim())).map(e=>({label:e.textContent.trim(),disabled:e.disabled,pressed:e.getAttribute('aria-pressed')}));");
    assert.deepEqual(fullControls, Array.from({length:2},()=>({label:"Comparison full",disabled:true,pressed:"false"})), "both third-course detail controls must be disabled and announce full");
    await assertLayout("full third-course detail");
    await click(await xpath("//a[normalize-space(.)='Open comparison']"));
    await waitFor("original comparison pair preserved", () => js("return location.pathname==='/compare' && new URLSearchParams(location.search).get('ids')===arguments[0];", [expectedPair]));
    await assertLayout("comparison after detail");
    console.log("PASS: " + width + "px home/search, filters/empty/reset focus, card/detail CTA destinations, two-course cap on cards and detail, exact comparison, no horizontal overflow");
  } finally {
    try { if (sessionId) await request("DELETE", "/session/" + sessionId); }
    finally { await rm(profile, { recursive: true, force: true, maxRetries: 3 }); }
  }
}
try {
  server = start(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", new URL(appOrigin).port], "Next");
  driver = start(chromedriver, ["--port=" + new URL(driverOrigin).port, "--allowed-ips=127.0.0.1"], "ChromeDriver");
  await waitFor("local application ready", async () =>
    (await fetch(appOrigin, { signal: AbortSignal.timeout(2000), redirect: "error" })).ok, 30000);
  await waitFor("local driver ready", async () => (await request("GET", "/status"))?.ready, 10000);
  for (const [width, height] of [[320, 800], [390, 844], [1366, 900]]) {
    await journey(width, height);
  }
} finally {
  await stop(driver);
  await stop(server);
}
