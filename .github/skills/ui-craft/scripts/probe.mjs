#!/usr/bin/env node
// Probes for what users feel: space budget, cross-page stability, layout shift, density.
// Usage: node probe.mjs --config audit.config.mjs --out <evidence-dir> [--from <dir with playwright>]
// Config keys used: baseUrl, setup, viewports, probes: { spaceBudget, stability, shift, scrollRestore }.
//   spaceBudget: [{ name, path, firstContent: "<selector>", action?: async (page, vp, vars) => {} }]
//   stability:   [{ group, pages: [[name, path], ...], landmarks: { heading: "h1", tabs: "[role=tablist]", ... } }]
//   shift:       [[name, path], ...]  (defaults to config.routes)
//   scrollRestore: [{ name, path, scrollTo?: px, open?: async (page, vp, vars) => {} }]
//                  open defaults to clicking the first visible same-origin link in <main>.
// Each list may also be a function (vars) => list.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { DEFAULT_VIEWPORTS, loadPlaywright, parseArgs } from "./lib.mjs";

const args = parseArgs(process.argv.slice(2));
if (!args.config || !args.out) { console.error("usage: node probe.mjs --config <file> --out <dir> [--from <dir>]"); process.exit(2); }
const cfg = (await import(pathToFileURL(path.resolve(args.config)).href)).default;
const { chromium } = loadPlaywright(args.from || process.cwd(), createRequire);
const OUT = path.resolve(args.out);
fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });

const browser = await chromium.launch();
const session = cfg.setup ? (await cfg.setup({ browser, baseUrl: cfg.baseUrl })) || {} : {};
const vars = session.vars || {};
const list = (v) => (typeof v === "function" ? v(vars) : v || []);
const probes = cfg.probes || {};
const viewports = cfg.viewports || DEFAULT_VIEWPORTS;
const pick = (names) => viewports.filter((v) => names.includes(v.name));
const out = { spaceBudget: [], stability: [], shift: [], scrollRestore: [] };

async function open(vp, url) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, isMobile: !!vp.touch && vp.width < 700, deviceScaleFactor: 1,
    ...(session.storageState ? { storageState: session.storageState } : {}),
  });
  if (session.cookies) await ctx.addCookies(session.cookies);
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__shifts = [];
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) {
          if (e.hadRecentInput) continue;
          window.__shifts.push({ value: e.value, sources: (e.sources || []).map((s) => {
            const n = s.node; const d = n && n.nodeType === 1 ? `${n.tagName.toLowerCase()}.${String(n.className || "").split(" ")[0]}` : "text";
            return `${d} dy=${Math.round(s.currentRect.y - s.previousRect.y)}`;
          }) });
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {}
  });
  await page.goto(cfg.baseUrl + url, { waitUntil: "networkidle" });
  await page.waitForTimeout(cfg.settleMs ?? 600);
  return { ctx, page };
}

// 1. Space budget: chrome above first content, bottom bars, % of first screen.
for (const vp of pick(probes.spaceBudgetViewports || ["m360", "m390", "d1440"])) {
  for (const p of list(probes.spaceBudget)) {
    const { ctx, page } = await open(vp, p.path);
    try {
      if (p.action) await p.action(page, vp, vars);
      await page.waitForTimeout(300);
      const m = await page.evaluate((sel) => {
        const vh = innerHeight;
        const first = document.querySelector(sel);
        const top = first ? Math.round(first.getBoundingClientRect().top) : null;
        let bottomBars = 0;
        for (const el of document.querySelectorAll("body *")) {
          const s = getComputedStyle(el); if (s.position !== "fixed" && s.position !== "sticky") continue;
          const r = el.getBoundingClientRect(); if (!r.height || r.width < innerWidth * 0.5) continue;
          if (r.bottom >= vh - 1 && r.top > vh / 2) bottomBars = Math.max(bottomBars, Math.round(vh - r.top));
        }
        return { viewportH: vh, firstContentTop: top, bottomBars, chromePct: top == null ? null : Math.round(((top + bottomBars) / vh) * 100) };
      }, p.firstContent);
      await page.screenshot({ path: path.join(OUT, `shots/probe-${vp.name}-${p.name}.png`) });
      out.spaceBudget.push({ vp: vp.name, name: p.name, ...m });
    } catch (e) { out.spaceBudget.push({ vp: vp.name, name: p.name, failed: String(e).split("\n")[0] }); }
    await ctx.close();
  }
}

// 2. Stability across sibling pages: landmark boxes per page, drift per landmark.
for (const vp of pick(probes.stabilityViewports || ["m390", "d1440"])) {
  for (const g of list(probes.stability)) {
    const rows = [];
    for (const [name, url] of g.pages) {
      const { ctx, page } = await open(vp, url);
      const boxes = await page.evaluate((landmarks) => {
        const o = {};
        for (const [k, sel] of Object.entries(landmarks)) {
          const el = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().height > 0);
          if (el) { const r = el.getBoundingClientRect(); o[k] = { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), text: (el.textContent || "").trim().slice(0, 30) }; }
          else o[k] = null;
        }
        return o;
      }, g.landmarks);
      rows.push({ name, boxes });
      await ctx.close();
    }
    const drift = {};
    for (const k of Object.keys(g.landmarks)) {
      const present = rows.filter((r) => r.boxes[k]);
      if (present.length < 2) { drift[k] = present.length ? "only on " + present.map((r) => r.name).join(",") : "absent"; continue; }
      const span = (f) => Math.max(...present.map((r) => r.boxes[k][f])) - Math.min(...present.map((r) => r.boxes[k][f]));
      drift[k] = { dx: span("x"), dy: span("y"), dw: span("w"), dh: span("h"), heights: present.map((r) => `${r.name}=${r.boxes[k].h}`).join(" "), missingOn: rows.filter((r) => !r.boxes[k]).map((r) => r.name) };
    }
    out.stability.push({ vp: vp.name, group: g.group, drift, pages: rows });
  }
}

// 3. Layout shift per route.
const shiftRoutes = list(probes.shift).length ? list(probes.shift) : list(cfg.routes);
for (const vp of pick(probes.shiftViewports || ["m390", "d1440"])) {
  for (const [name, url] of shiftRoutes) {
    const { ctx, page } = await open(vp, url);
    const shifts = await page.evaluate(() => window.__shifts || []);
    const cls = shifts.reduce((a, s) => a + s.value, 0);
    out.shift.push({ vp: vp.name, name, cls: +cls.toFixed(3), sources: [...new Set(shifts.flatMap((s) => s.sources))].slice(0, 6), docHeight: await page.evaluate(() => document.documentElement.scrollHeight) });
    await ctx.close();
  }
}

// 4. Scroll restoration: scroll a list, open an item, go Back, compare scroll position.
for (const vp of pick(probes.scrollRestoreViewports || ["m390", "d1440"])) {
  for (const s of list(probes.scrollRestore)) {
    const { ctx, page } = await open(vp, s.path);
    try {
      const target = s.scrollTo ?? 1500;
      await page.evaluate((y) => window.scrollTo(0, y), target);
      await page.waitForTimeout(400);
      const before = await page.evaluate(() => Math.round(scrollY));
      const listUrl = page.url();
      if (s.open) await s.open(page, vp, vars);
      else {
        const href = await page.evaluate(() => {
          const a = [...document.querySelectorAll("main a[href], [role=main] a[href]")].find((el) => {
            const r = el.getBoundingClientRect();
            return r.top >= 0 && r.bottom <= innerHeight && r.width > 0 && el.origin === location.origin && !el.hash && el.target !== "_blank";
          });
          if (a) a.setAttribute("data-scroll-probe", "1");
          return a ? a.href : null;
        });
        if (!href) throw new Error("no visible in-app link in main at that scroll position; pass open()");
        await page.click("[data-scroll-probe]");
      }
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.waitForTimeout(cfg.settleMs ?? 600);
      const opened = page.url();
      await page.goBack({ waitUntil: "networkidle" }).catch(() => {});
      await page.waitForTimeout(cfg.settleMs ?? 600);
      const after = await page.evaluate(() => Math.round(scrollY));
      out.scrollRestore.push({ vp: vp.name, name: s.name, before, after, lost: Math.abs(before - after), opened, backTo: page.url(), sameUrl: page.url() === listUrl });
    } catch (e) { out.scrollRestore.push({ vp: vp.name, name: s.name, failed: String(e).split("\n")[0] }); }
    await ctx.close();
  }
}

fs.writeFileSync(path.join(OUT, "probe.json"), JSON.stringify(out, null, 1));
await cfg.teardown?.({ browser, vars });
await browser.close();
console.error(`probe → ${OUT}/probe.json`);
