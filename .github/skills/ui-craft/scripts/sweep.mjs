#!/usr/bin/env node
// Route × viewport × scheme render sweep with in-page measurements and a keyboard pass.
// Usage:
//   node sweep.mjs --config audit.config.mjs --out <evidence-dir> [--from <dir with playwright>]
//                  [--viewports m360,d1440] [--only routes|interactions] [--no-keys] [--latency <ms>]
// Loading pass: for each route (at loadingViewports, light), API requests are held for latencyMs
// (config, default 1500; --latency 0 turns it off) so spinners, skeletons, flashes and the
// loading → loaded shift are measured mid-load (loadingAtMs, default 600) and once settled.
// Results go to loading.json and loading shots to shots/loading-*.png.
// Uses the project's own Playwright (resolved from --from, default: cwd); installs nothing.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { AUDIT, KEYPASS, DEFAULT_VIEWPORTS, LOADING_INIT, delayApi, loadingPass, loadPlaywright, parseArgs } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
if (!args.config || !args.out) {
  console.error("usage: node sweep.mjs --config <file> --out <dir> [--from <dir>] [--viewports a,b] [--only routes|interactions] [--no-keys] [--latency <ms>]");
  process.exit(2);
}
const cfg = (await import(pathToFileURL(path.resolve(args.config)).href)).default;
const { chromium } = loadPlaywright(args.from || process.cwd(), createRequire);
const OUT = path.resolve(args.out);
fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });

let viewports = cfg.viewports || DEFAULT_VIEWPORTS;
if (args.viewports) viewports = viewports.filter((v) => args.viewports.split(",").includes(v.name));
const darkAt = cfg.darkAt || ["m390", "d1440"];
const settle = cfg.settleMs ?? 400;
const latencyMs = Number(args.latency ?? cfg.latencyMs ?? 1500);
const loadingAt = viewports.filter((v) => (cfg.loadingViewports || ["m390", "d1440"]).includes(v.name));

const browser = await chromium.launch();
const session = cfg.setup ? (await cfg.setup({ browser, baseUrl: cfg.baseUrl })) || {} : {};
const vars = session.vars || {};
const routes = typeof cfg.routes === "function" ? cfg.routes(vars) : cfg.routes || [];
const interactions = typeof cfg.interactions === "function" ? cfg.interactions(vars) : cfg.interactions || [];
const fullPage = cfg.fullPage || (() => true);

const results = [];
async function run(vp, scheme, name, url, action, signedOut = false) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    hasTouch: !!vp.touch,
    isMobile: !!vp.touch && vp.width < 700,
    colorScheme: scheme,
    deviceScaleFactor: 1,
    ...(signedOut ? {} : session.storageState ? { storageState: session.storageState } : {}),
  });
  if (!signedOut && session.cookies) await ctx.addCookies(session.cookies);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  const file = `shots/${vp.name}-${scheme}-${name}.png`;
  try {
    await page.goto(cfg.baseUrl + url, { waitUntil: "networkidle" });
    await page.waitForTimeout(settle);
    const before = page.url();
    if (action) await action(page, vp, vars);
    await page.waitForTimeout(settle);
    const overlayOpen = action ? await page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],[aria-modal="true"]')].some((d) => d.getBoundingClientRect().height > 0)) : false;
    const overlayNotInUrl = overlayOpen && page.url() === before;
    const audit = await page.evaluate(AUDIT, { touch: !!vp.touch });
    const keys = !args["no-keys"] && scheme === "light" && !action ? await KEYPASS(page, cfg.keyboardSteps ?? 40) : null;
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT, file), fullPage: !!fullPage(name) });
    results.push({ vp: vp.name, width: vp.width, touch: !!vp.touch, scheme, name, url, file, errors: [...new Set(errors)], ...audit, keys, overlayOpen, overlayNotInUrl });
  } catch (e) {
    await page.screenshot({ path: path.join(OUT, file) }).catch(() => {});
    results.push({ vp: vp.name, width: vp.width, touch: !!vp.touch, scheme, name, url, file, failed: String(e).split("\n")[0].slice(0, 300), errors });
  }
  await ctx.close();
}

const loading = [];
async function runLoading(vp, name, url) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch && vp.width < 700, deviceScaleFactor: 1,
    ...(session.storageState ? { storageState: session.storageState } : {}),
  });
  if (session.cookies) await ctx.addCookies(session.cookies);
  const page = await ctx.newPage();
  await page.addInitScript(LOADING_INIT);
  const counter = await delayApi(page, latencyMs, cfg.apiMatch);
  const file = `shots/loading-${vp.name}-${name}.png`;
  try {
    const r = await loadingPass(page, cfg.baseUrl + url, { atMs: cfg.loadingAtMs ?? 600, shot: path.join(OUT, file), settleMs: settle });
    loading.push({ vp: vp.name, name, url, file, latencyMs, delayed: counter.delayed, ...r });
  } catch (e) { loading.push({ vp: vp.name, name, url, file, latencyMs, failed: String(e).split("\n")[0].slice(0, 300) }); }
  await ctx.close();
}

for (const vp of viewports) {
  const schemes = darkAt.includes(vp.name) ? ["light", "dark"] : ["light"];
  for (const scheme of schemes) {
    if (args.only !== "interactions") for (const [name, url] of routes) await run(vp, scheme, name, url);
    if (args.only !== "routes" && scheme === "light") for (const [name, url, act] of interactions) await run(vp, scheme, name, url, act);
  }
  console.error("done", vp.name);
}
for (const url of cfg.signedOut || []) {
  for (const vp of [viewports[0], viewports[viewports.length - 2] || viewports[0]]) {
    await run(vp, "light", "signed-out" + url.replace(/[^a-z0-9]+/gi, "-"), url, null, true);
  }
}

if (latencyMs > 0 && args.only !== "interactions") {
  for (const vp of loadingAt) for (const [name, url] of routes) await runLoading(vp, name, url);
  fs.writeFileSync(path.join(OUT, "loading.json"), JSON.stringify(loading, null, 1));
  console.error(`loading pass: ${loading.length} states at ${latencyMs}ms latency → ${OUT}/loading.json`);
}
fs.writeFileSync(path.join(OUT, "sweep.json"), JSON.stringify(results, null, 1));
await cfg.teardown?.({ browser, vars });
await browser.close();
console.error(`states: ${results.length}, failed: ${results.filter((r) => r.failed).length} → ${OUT}/sweep.json`);
