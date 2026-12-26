#!/usr/bin/env node
// Probes for what users feel: space budget, cross-page stability, layout shift, density.
// Usage: node probe.mjs --config audit.config.mjs --out <evidence-dir> [--from <dir with playwright>]
// Config keys used: baseUrl, setup, viewports, probes: { spaceBudget, stability, shift, scrollRestore, stickyColumns }.
//   spaceBudget: [{ name, path, firstContent: "<selector>", action?: async (page, vp, vars) => {} }]
//   stability:   [{ group, pages: [[name, path], ...], landmarks: { heading: "h1", tabs: "[role=tablist]", ... } }]
//   shift:       [[name, path], ...]  (defaults to config.routes)
//   scrollRestore: [{ name, path, scrollTo?: px, open?: async (page, vp, vars) => {} }]
//                  open defaults to clicking the first visible same-origin link in <main>.
//   stickyColumns: [{ name, path, identity?: "<cell selector>", action?: async (page, vp, vars) => {} }]
//                  one entry per table variant (plain, selectable, with row actions...). identity defaults to
//                  th[scope=row], then the first body cell that is not just a checkbox/button/handle.
// Each list may also be a function (vars) => list.
// latencyMs (config, default 1500; --latency 0 turns it off) holds API requests (apiMatch, default fetch/xhr)
// during the shift probe, so its CLS includes the loading → loaded change, not just a cached render.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { DEFAULT_VIEWPORTS, delayApi, loadPlaywright, parseArgs } from "./lib.mjs";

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
const out = { spaceBudget: [], stability: [], shift: [], scrollRestore: [], stickyColumns: [] };

const latencyMs = Number(args.latency ?? cfg.latencyMs ?? 1500);
async function open(vp, url, { latency = 0 } = {}) {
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
  const counter = await delayApi(page, latency, cfg.apiMatch);
  await page.goto(cfg.baseUrl + url, { waitUntil: "networkidle" });
  await page.waitForTimeout(cfg.settleMs ?? 600);
  return { ctx, page, delayed: counter.delayed };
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
    const { ctx, page, delayed } = await open(vp, url, { latency: latencyMs });
    const shifts = await page.evaluate(() => window.__shifts || []);
    const cls = shifts.reduce((a, s) => a + s.value, 0);
    out.shift.push({ vp: vp.name, name, latencyMs, delayed, cls: +cls.toFixed(3), sources: [...new Set(shifts.flatMap((s) => s.sources))].slice(0, 6), docHeight: await page.evaluate(() => document.documentElement.scrollHeight) });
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

// 5. Sticky identity column: scroll every sideways-scrolling table fully across and check that the
//    row-identifying cell keeps its left edge and is not covered.
for (const vp of pick(probes.stickyColumnsViewports || ["m360"])) {
  for (const t of list(probes.stickyColumns)) {
    const { ctx, page } = await open(vp, t.path);
    try {
      if (t.action) { await t.action(page, vp, vars); await page.waitForTimeout(cfg.settleMs ?? 600); }
      const tables = await page.evaluate(async (identitySel) => {
        const desc = (el) => el ? `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/)[0] : ""}` : "none";
        // A control cell (checkbox, expand, drag handle, row actions) has no text once its controls are removed.
        const isControl = (c) => {
          const x = c.cloneNode(true);
          x.querySelectorAll("input,button,[role=button],[role=checkbox],[role=menu],svg,[draggable=true],[aria-hidden=true]").forEach((n) => n.remove());
          return !x.textContent.trim();
        };
        const scrollers = [...document.querySelectorAll("*")].filter((el) => {
          const ox = getComputedStyle(el).overflowX;
          return (ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1 && el.querySelector("table,[role=grid],[role=table],[role=treegrid]");
        }).filter((el, _, all) => !all.some((o) => o !== el && el.contains(o)));
        const res = [];
        for (const [i, sc] of scrollers.entries()) {
          const row = sc.querySelector("tbody tr, [role=rowgroup]:last-of-type [role=row], [role=row]:has([role=gridcell])");
          const cells = row ? [...row.children] : [];
          const cell = (identitySel && sc.querySelector(identitySel)) || sc.querySelector("th[scope=row]") || cells.find((c) => !isControl(c));
          if (!cell) { res.push({ table: i, failed: "no identity cell found; pass identity" }); continue; }
          const controlCols = cells.indexOf(cell) > 0 ? cells.slice(0, cells.indexOf(cell)).filter(isControl).length : 0;
          sc.scrollLeft = 0; await new Promise((r) => setTimeout(r, 150));
          const before = Math.round(cell.getBoundingClientRect().left);
          sc.scrollLeft = sc.scrollWidth; await new Promise((r) => setTimeout(r, 300));
          const r = cell.getBoundingClientRect(), box = sc.getBoundingClientRect();
          const after = Math.round(r.left);
          const hit = document.elementFromPoint(Math.min(r.left + 8, r.right - 1), r.top + r.height / 2);
          const covered = !!hit && !cell.contains(hit) ? desc(hit) : null;
          res.push({ table: i, scroller: desc(sc), identity: cell.textContent.trim().slice(0, 30), controlCols, before, after, moved: after - before, covered, visible: r.right > box.left + 1 && r.left >= box.left - 1 });
          sc.scrollLeft = 0;
        }
        return res;
      }, t.identity || null);
      if (!tables.length) out.stickyColumns.push({ vp: vp.name, name: t.name, note: "no table scrolls sideways at this width" });
      for (const r of tables) out.stickyColumns.push({ vp: vp.name, name: t.name, ...r });
    } catch (e) { out.stickyColumns.push({ vp: vp.name, name: t.name, failed: String(e).split("\n")[0] }); }
    await ctx.close();
  }
}

fs.writeFileSync(path.join(OUT, "probe.json"), JSON.stringify(out, null, 1));
await cfg.teardown?.({ browser, vars });
await browser.close();
console.error(`probe → ${OUT}/probe.json`);
