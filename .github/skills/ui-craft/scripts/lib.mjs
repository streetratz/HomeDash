// Shared helpers for sweep.mjs and probe.mjs. Browser-side functions must stay self-contained.
import fs from "node:fs";
import path from "node:path";

export const DEFAULT_VIEWPORTS = [
  { name: "m360", width: 360, height: 740, touch: true },
  { name: "m390", width: 390, height: 844, touch: true },
  { name: "t768", width: 768, height: 1024, touch: true },
  { name: "d1024", width: 1024, height: 768, touch: false },
  { name: "d1440", width: 1440, height: 900, touch: false },
  { name: "d1920", width: 1920, height: 1080, touch: false },
];

export function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

// Resolve Playwright from a project that already has it (no installs). Accepts a project
// dir or any dir below it; tries playwright, then @playwright/test.
export function loadPlaywright(fromDir, createRequire) {
  const tried = [];
  for (let dir = path.resolve(fromDir); ; dir = path.dirname(dir)) {
    const pkg = path.join(dir, "package.json");
    if (fs.existsSync(pkg)) {
      const req = createRequire(pkg);
      for (const mod of ["playwright", "@playwright/test"]) {
        try { return req(mod); } catch { tried.push(`${mod} from ${dir}`); }
      }
    }
    if (dir === path.dirname(dir)) break;
  }
  throw new Error(`Playwright not found (tried: ${tried.join("; ")}). Pass --from <dir of a project that has playwright or @playwright/test installed>; browsers must already be cached.`);
}

// In-page audit: measurable defects only.
export const AUDIT = (opts = {}) => {
  const vw = document.documentElement.clientWidth;
  const vh = innerHeight;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const touch = opts.touch ?? coarse;
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false;
    }
    return true;
  };
  const desc = (el) => {
    const id = el.id ? "#" + el.id : "";
    const cls = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || el.getAttribute("placeholder") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `${el.tagName.toLowerCase()}${id}${cls}${name ? ` "${name}"` : ""}`;
  };
  const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage !== "none") return null; // images/gradients: check by eye
      if (!s.backgroundColor.startsWith("rgb")) return null; // non-sRGB (oklch/color()): skip
      const c = parse(s.backgroundColor); const a = c.length > 3 ? c[3] : 1;
      if (a > 0) { layers.push([c[0], c[1], c[2], a]); if (a >= 1) break; }
    }
    let out = getComputedStyle(document.documentElement).colorScheme.includes("dark") ? [0, 0, 0] : [255, 255, 255];
    for (const l of layers.reverse()) out = out.map((v, i) => v * (1 - l[3]) + l[i] * l[3]);
    return out;
  };
  const res = { overflowX: 0, wideEls: [], smallTargets: [], touchSmall: [], unnamed: [], contrast: [], tinyText: [], inputZoom: [], headings: [], h1: 0, imgNoAlt: [], truncatedNoTitle: [], sticky: [], hiddenScrollers: [], wrappedLabels: [], h1Text: [], noPeek: [], modalNoScrim: [], manyChoices: [], vagueErrors: [], noAutocomplete: [], longLines: [], labelBeside: [], noSelectedState: [], destructiveNearPrimary: [], disabledNoReason: [], navMisaligned: [], sortNoState: [], strictFormat: [], chartNoAlt: [], navIconMix: [], docHeight: document.documentElement.scrollHeight, pointerCoarse: coarse };
  res.overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
  for (const el of document.querySelectorAll("body *")) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (r.right > vw + 1 && s.position !== "fixed") {
      let clipped = false;
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).overflowX !== "visible") { clipped = true; break; }
      if (!clipped) res.wideEls.push(`${desc(el)} right=${Math.round(r.right)}`);
    }
    if (el !== document.body && /(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 4 && r.height < vh * 0.6) {
      const hidden = Math.round(el.scrollWidth - el.clientWidth - el.scrollLeft);
      res.hiddenScrollers.push(`${desc(el)} shows ${el.clientWidth}/${el.scrollWidth}px (${hidden}px hidden)`);
      // Closure: is a partly visible item (or an edge fade) hinting that the strip continues?
      let items = [...el.children].filter(shown);
      if (items.length === 1) items = [...items[0].children].filter(shown);
      const peek = items.some((k) => { const kr = k.getBoundingClientRect(); return kr.left < r.right - 8 && kr.right > r.right + 1; });
      const fade = [s.maskImage, s.webkitMaskImage].some((m) => m && m !== "none");
      if (hidden > 0 && !peek && !fade) res.noPeek.push(`${desc(el)} last visible item ends at the edge, no fade`);
    }
    if (el.matches('[role="tab"], nav a, [role="tablist"] a, .tab, button') && /[\s-]/.test((el.innerText || "").trim()) && (el.innerText || "").trim().length <= 40) {
      // Only text lines count (icons stacked above a label are layout, not wrapping).
      const tops = [];
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) {
        if (!tw.currentNode.textContent.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(tw.currentNode);
        for (const q of rg.getClientRects()) if (q.width > 1 && !tops.some((y) => Math.abs(y - q.top) < 4)) tops.push(q.top);
      }
      if (tops.length > 1) res.wrappedLabels.push(`${desc(el)} ${tops.length} lines`);
    }
    if (s.position === "sticky" || s.position === "fixed") res.sticky.push(`${desc(el)} ${s.position} top=${Math.round(r.top)} h=${Math.round(r.height)}`);
  }
  res.wideEls = res.wideEls.slice(0, 8);
  const sel = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="slider"], [role="checkbox"], [role="radio"], [role="switch"], [role="combobox"], [tabindex]:not([tabindex="-1"])';
  for (const el of document.querySelectorAll(sel)) {
    if (!shown(el) || el.disabled) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh * 3) continue;
    // Inline text links inside sentences are exempt from target size (WCAG 2.5.8).
    const inline = el.tagName === "A" && getComputedStyle(el).display === "inline" && el.parentElement && (el.parentElement.textContent || "").trim().length > (el.textContent || "").trim().length + 20;
    const size = `${Math.round(r.width)}x${Math.round(r.height)}`;
    if (!inline && (r.width < 24 || r.height < 24)) res.smallTargets.push(`${desc(el)} ${size}`);
    else if (!inline && touch && (r.width < 44 || r.height < 44)) res.touchSmall.push(`${desc(el)} ${size}`);
    let name = (el.getAttribute("aria-label") || "").trim() || (el.getAttribute("title") || "").trim();
    if (!name && el.getAttribute("aria-labelledby")) name = el.getAttribute("aria-labelledby").split(" ").map((i) => document.getElementById(i)?.textContent || "").join("").trim();
    if (!name && el.labels && el.labels.length) name = [...el.labels].map((l) => l.textContent).join("").trim();
    if (!name && !["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName)) name = (el.innerText || "").trim() || [...el.querySelectorAll("img[alt],svg[aria-label]")].map((i) => i.getAttribute("alt") || i.getAttribute("aria-label")).join("");
    if (!name) res.unnamed.push(desc(el));
    if (touch && ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName) && !["checkbox", "radio", "range", "color", "file"].includes(el.type) && parseFloat(getComputedStyle(el).fontSize) < 16) res.inputZoom.push(`${desc(el)} ${getComputedStyle(el).fontSize}`);
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; const el = t.parentElement;
    if (!el || seen.has(el) || !t.textContent.trim() || !shown(el)) continue;
    seen.add(el);
    const s = getComputedStyle(el); const fsz = parseFloat(s.fontSize);
    if (fsz < 12) res.tinyText.push(`${desc(el)} ${s.fontSize}`);
    if (el.scrollWidth > el.clientWidth + 1 && s.textOverflow === "ellipsis" && !el.closest("[title]") && !el.getAttribute("aria-label")) res.truncatedNoTitle.push(desc(el));
    const bg = bgOf(el); if (!bg || !s.color.startsWith("rgb")) continue;
    const fg = parse(s.color); const a = fg.length > 3 ? fg[3] : 1;
    const eff = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
    const L1 = lum(eff), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const large = fsz >= 24 || (fsz >= 18.66 && +s.fontWeight >= 700);
    if (!el.closest("[disabled],[aria-disabled=true]") && ratio < (large ? 3 : 4.5)) res.contrast.push(`${desc(el)} ${ratio.toFixed(2)}:1 ${s.fontSize}`);
  }
  let last = 0;
  for (const h of document.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading]")) {
    if (!shown(h)) continue;
    const lv = h.getAttribute("aria-level") ? +h.getAttribute("aria-level") : +h.tagName[1] || 2;
    if (lv === 1) { res.h1++; res.h1Text.push(h.textContent.trim().replace(/\s+/g, " ").slice(0, 40)); }
    if (last && lv > last + 1) res.headings.push(`h${last}->h${lv} "${h.textContent.trim().slice(0, 30)}"`);
    last = lv;
  }
  res.imgNoAlt = [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt") && shown(i)).map((i) => (i.currentSrc || i.src || "").split("/").pop().slice(0, 40));
  // --- UX-law detectors (references/ux-laws.md). Heuristic leads: confirm before reporting.
  const vis = (list) => [...list].filter(shown);
  const alpha = (c) => { if (!c || c === "transparent") return 0; const m = parse(c); return m.length > 3 ? m[3] : 1; };
  const labelOf = (b) => (b.innerText || b.value || b.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ");
  // Figure-ground: an open modal needs a scrim that pushes the page back.
  for (const d of vis(document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"]'))) {
    let scrim = false;
    if (d.tagName === "DIALOG" && d.matches(":modal")) { const b = getComputedStyle(d, "::backdrop"); scrim = alpha(b.backgroundColor) >= 0.25 || (b.backdropFilter || "none") !== "none"; }
    if (!scrim) for (const el of document.querySelectorAll("body *")) {
      if (d.contains(el)) continue;
      const s = getComputedStyle(el);
      if (s.position !== "fixed" && s.position !== "absolute") continue;
      const r = el.getBoundingClientRect();
      if (r.width < vw * 0.9 || r.height < vh * 0.9 || !shown(el)) continue;
      if (alpha(s.backgroundColor) >= 0.25 || (s.backdropFilter || "none") !== "none") { scrim = true; break; }
    }
    if (!scrim) res.modalNoScrim.push(desc(d));
  }
  // Hick's law / choice overload: large flat choice sets.
  const radios = new Map();
  for (const r of vis(document.querySelectorAll('input[type="radio"][name]'))) radios.set(r.name, (radios.get(r.name) || 0) + 1);
  for (const [k, n] of radios) if (n > 7) res.manyChoices.push(`radio group "${k}" ${n} options`);
  for (const g of vis(document.querySelectorAll('[role="radiogroup"]'))) { const n = vis(g.querySelectorAll('[role="radio"]')).length; if (n > 7) res.manyChoices.push(`${desc(g)} ${n} options`); }
  for (const g of vis(document.querySelectorAll('[role="tablist"]'))) { const n = vis(g.querySelectorAll('[role="tab"]')).length; if (n > 7) res.manyChoices.push(`${desc(g)} ${n} tabs`); }
  for (const g of vis(document.querySelectorAll('[role="menu"], [role="menubar"]'))) { const n = vis(g.querySelectorAll('[role^="menuitem"]')).length; if (n > 12) res.manyChoices.push(`${desc(g)} ${n} menu items`); }
  for (const g of vis(document.querySelectorAll("nav"))) {
    if (g.closest("footer")) continue;
    const n = vis(g.querySelectorAll("a[href]")).filter((a) => a.closest("nav") === g && !a.closest("ul ul, ol ol")).length;
    if (n > 7) res.manyChoices.push(`${desc(g)} ${n} top-level links`);
  }
  // Errors explain the fix.
  const generic = /^(error|invalid( (input|value|entry|data|format))?|something went wrong|an error (has )?occurred|failed|try again|oops\b.*|not valid)[.!]?$/i;
  for (const e of vis(document.querySelectorAll('[role="alert"], [aria-live="assertive"], [id*="error" i], [class*="error" i], [class*="invalid" i]'))) {
    const tx = (e.innerText || "").trim().replace(/\s+/g, " ");
    if (tx && tx.length < 60 && generic.test(tx)) res.vagueErrors.push(`${desc(e)} (generic message)`);
  }
  for (const f of vis(document.querySelectorAll('[aria-invalid="true"]'))) {
    const ids = (f.getAttribute("aria-describedby") || "") + " " + (f.getAttribute("aria-errormessage") || "");
    const msg = ids.trim().split(/\s+/).filter(Boolean).map((i) => document.getElementById(i)?.innerText || "").join(" ").trim();
    if (!msg) res.vagueErrors.push(`${desc(f)} aria-invalid with no linked message`);
    else if (generic.test(msg)) res.vagueErrors.push(`${desc(f)} linked message is generic: "${msg.slice(0, 40)}"`);
  }
  // Parkinson's law / WCAG 1.3.5: personal-data fields should autofill.
  const pii = /(e-?mail|phone|\btel\b|mobile|first.?name|last.?name|full.?name|surname|given.?name|family.?name|address|street|city|suburb|post.?code|zip|country|\bstate\b|province|card.?number|cc-|cvc|cvv|expir|password|username|birthday|date.?of.?birth)/i;
  for (const f of vis(document.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="search"]), select, textarea'))) {
    if (f.hasAttribute("autocomplete")) continue;
    const hint = [f.name, f.id, f.getAttribute("aria-label"), f.placeholder, ...[...(f.labels || [])].map((l) => l.textContent)].join(" ");
    if (["email", "tel", "password"].includes(f.type) || pii.test(hint)) res.noAutocomplete.push(desc(f));
  }
  // Readable line length: estimated characters per line in running text.
  for (const p of vis(document.querySelectorAll("p, li, dd, blockquote")).slice(0, 300)) {
    if (p.querySelector("p, li, div, ul, ol, table, pre")) continue;
    const tx = (p.innerText || "").trim(); if (tx.length < 160) continue;
    const rg = document.createRange(); rg.selectNodeContents(p);
    const tops = []; for (const q of rg.getClientRects()) if (q.width > 1 && !tops.some((y) => Math.abs(y - q.top) < 4)) tops.push(q.top);
    if (tops.length < 2) continue;
    const cpl = Math.round(tx.length / (tops.length - 0.5));
    if (cpl > 80) res.longLines.push(`${desc(p).slice(0, 60)} ~${cpl} chars/line, ${Math.round(p.getBoundingClientRect().width)}px wide`);
  }
  // Labels above inputs (phones): label text to the left of its field on the same row.
  if (touch && vw < 700) for (const l of vis(document.querySelectorAll("label"))) {
    const f = l.control; if (!f || !shown(f) || ["checkbox", "radio", "range"].includes(f.type) || f.getAttribute("role") === "switch") continue;
    let lr = l.getBoundingClientRect();
    if (l.contains(f)) { const tw = document.createTreeWalker(l, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode()) && !n.textContent.trim()); if (!n) continue; const rg = document.createRange(); rg.selectNodeContents(n); lr = rg.getBoundingClientRect(); }
    const fr = f.getBoundingClientRect();
    if (lr.right <= fr.left + 2 && lr.top < fr.bottom && lr.bottom > fr.top) res.labelBeside.push(`${desc(f)} label left of field (field ${Math.round(fr.width)}px wide)`);
  }
  // Selected states exposed to assistive tech.
  for (const tl of vis(document.querySelectorAll('[role="tablist"]'))) { const tabs = vis(tl.querySelectorAll('[role="tab"]')); if (tabs.length && !tabs.some((x) => x.getAttribute("aria-selected") === "true")) res.noSelectedState.push(`${desc(tl)} no tab has aria-selected=true`); }
  const routeKey = (u) => (u.pathname.replace(/\/$/, "") || "/") + (u.hash.startsWith("#/") ? u.hash : "");
  const here = routeKey(location);
  for (const a of vis(document.querySelectorAll("nav a[href]"))) {
    let u; try { u = new URL(a.href); } catch { continue; }
    if (u.origin !== location.origin || routeKey(u) !== here || (u.hash && !u.hash.startsWith("#/"))) continue;
    if (!a.hasAttribute("aria-current") && !a.closest("[aria-current]")) res.noSelectedState.push(`${desc(a)} links to this page without aria-current`);
  }
  // Destructive actions physically separated from confirm-type actions.
  const btns = vis(document.querySelectorAll('button, [role="button"], input[type="submit"], input[type="button"]'));
  const danger = /^(delete|remove|discard|erase|destroy|reset|clear all|revoke|deactivate|uninstall|leave)\b/i;
  const confirm = /^(save|submit|confirm|ok|okay|apply|continue|done|create|update|send|publish|yes|next)\b/i;
  for (const d of btns.filter((b) => danger.test(labelOf(b)))) {
    const dr = d.getBoundingClientRect();
    for (const c of btns) {
      if (c === d || !confirm.test(labelOf(c))) continue;
      const cr = c.getBoundingClientRect();
      const sameRow = Math.abs((dr.top + dr.bottom) / 2 - (cr.top + cr.bottom) / 2) < Math.min(dr.height, cr.height) / 2;
      const stacked = dr.left < cr.right && dr.right > cr.left;
      const gap = sameRow ? Math.max(cr.left - dr.right, dr.left - cr.right) : stacked ? Math.max(cr.top - dr.bottom, dr.top - cr.bottom) : Infinity;
      if (gap < (sameRow ? 24 : 8)) res.destructiveNearPrimary.push(`${desc(d)} ${Math.max(0, Math.round(gap))}px from ${desc(c)}`);
    }
  }
  // Disabled controls should say why.
  for (const b of vis(document.querySelectorAll('button:disabled, input[type="submit"]:disabled, [role="button"][aria-disabled="true"], button[aria-disabled="true"]'))) {
    if (b.title || b.getAttribute("aria-describedby") || b.closest("[title]")) continue;
    res.disabledNoReason.push(`${desc(b)} (no title/aria-describedby: check for nearby hint)`);
  }
  // Nav group headings start on the icons' left edge, not at the edge of the hover/selected fill.
  const textLeft = (el) => {
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { if (!n.textContent.trim() || !shown(n.parentElement)) continue; const rg = document.createRange(); rg.selectNodeContents(n); const q = [...rg.getClientRects()].find((x) => x.width > 0); if (q) return q.left; }
    return null;
  };
  for (const nav of vis(document.querySelectorAll('nav, aside, [role="navigation"]'))) {
    const items = vis(nav.querySelectorAll('a[href], button, [role="menuitem"], [role="treeitem"]'));
    if (items.length < 2) continue;
    const heads = vis(nav.querySelectorAll('h2, h3, h4, h5, h6, [role="heading"], [class*="heading" i], [class*="group-label" i], [class*="grouplabel" i], [class*="section-title" i], [class*="grouptitle" i], [class*="group-title" i]'))
      .filter((h) => !h.closest('a, button, [role="menuitem"], [role="treeitem"]') && !h.querySelector("a, button, input") && (h.innerText || "").trim().length > 0 && (h.innerText || "").trim().length <= 40);
    for (const h of heads) {
      const item = items.find((i) => !h.contains(i) && h.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (!item || item.getBoundingClientRect().top < h.getBoundingClientRect().bottom - 2) continue;
      const hx = textLeft(h), tx = textLeft(item); if (hx == null || tx == null) continue;
      const icon = vis(item.querySelectorAll('svg, img, [class*="icon" i]')).find((e) => e.getBoundingClientRect().left < tx);
      const ax = icon ? icon.getBoundingClientRect().left : tx, bx = item.getBoundingClientRect().left;
      const dx = Math.round(hx - ax);
      if (Math.abs(dx) > 2) res.navMisaligned.push(`${desc(h)} starts ${dx > 0 ? "+" : ""}${dx}px from the item ${icon ? "icons" : "text"}${Math.abs(hx - bx) <= 2 && Math.abs(bx - ax) > 2 ? " (aligned to the hover/selected fill instead)" : ""}`);
    }
  }
  // Sortable columns expose the sort state.
  for (const t of vis(document.querySelectorAll('table, [role="grid"], [role="table"], [role="treegrid"]'))) {
    const hs = vis(t.querySelectorAll('th, [role="columnheader"]'));
    const sortable = hs.filter((h) => h.querySelector('button, [role="button"]') || getComputedStyle(h).cursor === "pointer" || /sort/i.test(`${typeof h.className === "string" ? h.className : ""} ${h.getAttribute("aria-label") || ""}`));
    if (sortable.length && !hs.some((h) => h.hasAttribute("aria-sort"))) res.sortNoState.push(`${desc(t).slice(0, 60)} ${sortable.length} sortable headers, none has aria-sort (fine only if nothing is sorted)`);
  }
  // Postel's law: phone/card/postcode fields that reject spaces or dashes instead of normalising them.
  for (const f of vis(document.querySelectorAll("input"))) {
    const ac = (f.getAttribute("autocomplete") || "").toLowerCase();
    const hint = [f.name, f.id, f.getAttribute("aria-label"), f.placeholder, ...[...(f.labels || [])].map((l) => l.textContent)].join(" ");
    const kind = f.type === "tel" || /\btel/.test(ac) || /(phone|mobile|\btel\b)/i.test(hint) ? "phone" : /cc-number/.test(ac) || /card.?(number|no)/i.test(hint) ? "card" : /postal-code/.test(ac) || /(post.?code|zip)/i.test(hint) ? "postcode" : null;
    if (!kind) continue;
    const pat = f.getAttribute("pattern"), ml = f.getAttribute("maxlength");
    const sample = { phone: ["0412345678", "0412 345 678"], card: ["4111111111111111", "4111 1111 1111 1111"], postcode: ["SW1A1AA", "SW1A 1AA"] }[kind];
    let strict = false; try { const re = new RegExp(`^(?:${pat})$`, "v"); strict = !!pat && re.test(sample[0]) && !re.test(sample[1]); } catch {}
    if (strict) res.strictFormat.push(`${desc(f)} ${kind} pattern "${pat.slice(0, 30)}" rejects spaces/dashes`);
    else if (ml && kind !== "postcode" && +ml <= (kind === "card" ? 16 : 14)) res.strictFormat.push(`${desc(f)} ${kind} maxlength=${ml} blocks formatted entry`);
  }
  // Charts and data graphics need an accessible name or a text alternative.
  const named = (el) => el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("aria-describedby") || el.getAttribute("title");
  for (const g of vis(document.querySelectorAll("svg, canvas"))) {
    const r = g.getBoundingClientRect();
    if (r.width < 120 || r.height < 80 || g.closest('[aria-hidden="true"], button, a, [role="button"]')) continue;
    if (g.tagName.toLowerCase() === "svg" && (g.parentElement && g.parentElement.closest("svg"))) continue;
    const marks = g.tagName.toLowerCase() === "svg" ? g.querySelectorAll("path, rect, circle, line, polyline, polygon").length : 99;
    if (marks < 3) continue;
    if (named(g) || (g.tagName.toLowerCase() === "svg" ? g.querySelector(":scope > title, :scope > desc") : (g.textContent || "").trim())) continue;
    // Only look inside the chart's own container: stop at the first ancestor that holds another large graphic.
    const big = (x) => [...x.querySelectorAll("svg, canvas")].filter((e) => { const q = e.getBoundingClientRect(); return q.width >= 120 && q.height >= 80 && !(e.parentElement && e.parentElement.closest("svg")); }).length;
    let ok = !!(g.closest("figure") && g.closest("figure").querySelector("figcaption") && big(g.closest("figure")) === 1), a = g.parentElement;
    for (let i = 0; a && i < 4 && !ok && big(a) === 1; i++, a = a.parentElement) {
      if (named(a) || a.querySelector("figcaption, table, caption")) ok = true;
    }
    if (!ok) res.chartNoAlt.push(`${desc(g)} ${Math.round(r.width)}x${Math.round(r.height)} (no name, <title>, caption or table nearby)`);
  }
  // Within one nav, either every link has an icon or none does.
  for (const nav of vis(document.querySelectorAll('nav, aside, [role="navigation"]'))) {
    const links = vis(nav.querySelectorAll('a[href], [role="menuitem"], [role="treeitem"]')).filter((l) => (l.innerText || "").trim() && !l.parentElement.closest('a[href], [role="menuitem"], [role="treeitem"]'));
    if (links.length < 3) continue;
    const hasIcon = (l) => vis(l.querySelectorAll('svg, img, [class*="icon" i]')).length > 0;
    const without = links.filter((l) => !hasIcon(l)), withIcon = links.length - without.length;
    if (withIcon >= 2 && without.length && withIcon >= without.length) res.navIconMix.push(`${desc(nav).slice(0, 50)} ${withIcon}/${links.length} links have icons; missing: ${without.slice(0, 4).map((l) => (l.innerText || "").trim().slice(0, 20)).join(", ")}`);
  }
  for (const k of Object.keys(res)) if (Array.isArray(res[k])) res[k] = [...new Set(res[k])];
  return res;
};

// Tab through the page; record focus visibility, focus hidden under other UI, traps.
// A trap is only suspected when the same element keeps focus for 3 consecutive Tabs;
// always confirm suspected traps manually before reporting.
export async function KEYPASS(page, steps = 40) {
  const out = { stops: 0, noRing: [], hidden: [], focusClipped: [], suspectedTrap: null };
  await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  let prev = null, same = 0;
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(60);
    const info = await page.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return null;
      const s = getComputedStyle(el); const r = el.getBoundingClientRect();
      const ringOn = (st) => (st.outlineStyle !== "none" && parseFloat(st.outlineWidth) > 0) || (st.boxShadow && st.boxShadow !== "none");
      let ring = ringOn(s);
      if (!ring) for (const pseudo of ["::before", "::after"]) { const ps = getComputedStyle(el, pseudo); if (ps.content !== "none" && ringOn(ps)) ring = true; }
      const name = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 30);
      let covered = "";
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) covered = "offscreen";
      else { const top = document.elementFromPoint(x, y); if (top && !el.contains(top) && !top.contains(el)) { const host = top.closest("a,button,header,nav,footer,[role]") || top; covered = "covered by " + host.tagName.toLowerCase() + ((host.getAttribute("class") || "").trim() ? "." + host.getAttribute("class").trim().split(/\s+/)[0] : ""); } }
      // How far the ring reaches past the element on each side. Box-shadow rings use a
      // spread; shadows without spread are elevation, not a ring, so they're ignored.
      const reach = { l: 0, r: 0, t: 0, b: 0 };
      const grow = (k, v) => { if (v > reach[k]) reach[k] = v; };
      const addRing = (st, inset) => {
        if (st.outlineStyle !== "none" && parseFloat(st.outlineWidth) > 0) {
          const o = parseFloat(st.outlineWidth) + (parseFloat(st.outlineOffset) || 0);
          for (const k of ["l", "r", "t", "b"]) grow(k, o + inset[k]);
        }
        if (st.boxShadow && st.boxShadow !== "none") for (const sh of st.boxShadow.split(/,(?![^(]*\))/)) {
          if (/\binset\b/.test(sh)) continue;
          const [ox = 0, oy = 0, blur = 0, spread = 0] = (sh.replace(/[a-z-]+\([^)]*\)/gi, "").match(/-?[\d.]+px/g) || []).map(parseFloat);
          if (spread <= 0) continue;
          const e = spread + blur;
          grow("l", e - ox + inset.l); grow("r", e + ox + inset.r); grow("t", e - oy + inset.t); grow("b", e + oy + inset.b);
        }
      };
      if (ringOn(s)) addRing(s, { l: 0, r: 0, t: 0, b: 0 });
      for (const pseudo of ["::before", "::after"]) {
        const ps = getComputedStyle(el, pseudo);
        if (ps.content === "none" || !ringOn(ps) || !/absolute|fixed/.test(ps.position)) continue;
        const out = (v) => Math.max(0, -(parseFloat(v) || 0));
        addRing(ps, { l: out(ps.left), r: out(ps.right), t: out(ps.top), b: out(ps.bottom) });
      }
      let clipped = "";
      if (reach.l + reach.r + reach.t + reach.b > 0) {
        const ringBox = { l: r.left - reach.l, r: r.right + reach.r, t: r.top - reach.t, b: r.bottom + reach.b };
        // Follow the containing-block chain: overflow only clips descendants whose containing block is inside it.
        const traps = (st) => (st.transform !== "none" || st.filter !== "none" || st.perspective !== "none" || /paint|layout|strict|content/.test(st.contain || "") || (st.backdropFilter && st.backdropFilter !== "none") || ["translate", "rotate", "scale"].some((k) => st[k] && st[k] !== "none") || /transform|translate|rotate|scale|perspective|filter/.test(st.willChange || "") || (st.containerType && st.containerType !== "normal"));
        const cbMode = (st) => (st.position === "fixed" ? "fixed" : st.position === "absolute" ? "absolute" : "static");
        let mode = cbMode(getComputedStyle(el));
        for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
          const as = getComputedStyle(a);
          const isCb = mode === "static" || (mode === "absolute" ? as.position !== "static" || traps(as) : traps(as));
          if (!isCb) continue;
          mode = cbMode(as);
          if (as.display === "inline" || as.display === "contents") continue;
          const cx = as.overflowX !== "visible", cy = as.overflowY !== "visible";
          if (!cx && !cy) continue;
          if ((as.overflowX === "clip" || as.overflowY === "clip") && parseFloat(as.overflowClipMargin) > 0) continue;
          const ar = a.getBoundingClientRect();
          const box = { l: ar.left + a.clientLeft, t: ar.top + a.clientTop }; box.r = box.l + a.clientWidth; box.b = box.t + a.clientHeight;
          const cut = {
            l: cx ? Math.min(reach.l, Math.max(0, box.l - ringBox.l)) : 0, r: cx ? Math.min(reach.r, Math.max(0, ringBox.r - box.r)) : 0,
            t: cy ? Math.min(reach.t, Math.max(0, box.t - ringBox.t)) : 0, b: cy ? Math.min(reach.b, Math.max(0, ringBox.b - box.b)) : 0,
          };
          if (Object.values(cut).some((v) => v >= 1)) {
            const cls = (a.getAttribute("class") || "").trim().split(/\s+/)[0];
            const sides = Object.entries(cut).filter(([, v]) => v >= 1).map(([k, v]) => `${{ l: "left", r: "right", t: "top", b: "bottom" }[k]} ${Math.round(v)}px`).join(", ");
            clipped = `clipped by ${a.tagName.toLowerCase()}${a.id ? "#" + a.id : cls ? "." + cls : ""} (overflow ${as.overflowX}/${as.overflowY}): ${sides}`;
            break;
          }
        }
      }
      return { key: el.outerHTML.slice(0, 120), name: `${el.tagName.toLowerCase()} "${name}"`, ring, covered, clipped, frame: el.tagName === "IFRAME" };
    });
    if (!info) continue;
    if (info.frame && prev === info.key) { out.enteredIframe = info.name; break; } // focus moved into the frame's own document
    if (prev === info.key) { if (++same >= 2) { out.suspectedTrap = info.name; break; } } else same = 0;
    prev = info.key;
    out.stops++;
    if (!info.ring && !info.frame) out.noRing.push(info.name);
    if (info.frame) out.noRing.push(info.name + " (iframe: check wrapper ring manually)");
    if (info.covered) out.hidden.push(`${info.name} ${info.covered}`);
    if (info.ring && info.clipped) out.focusClipped.push(`${info.name} ${info.clipped}`);
  }
  out.noRing = [...new Set(out.noRing)]; out.hidden = [...new Set(out.hidden)]; out.focusClipped = [...new Set(out.focusClipped)];
  return out;
}

// --- Loading states. Mock data loads instantly, so spinners, skeletons and flashes are never
// seen. delayApi() holds API requests for latencyMs; LOADING_INIT records every spinner and
// skeleton from the first frame; LOADING_MID and LOADING_SETTLED run the loading detectors.
export async function delayApi(page, latencyMs, apiMatch) {
  const counter = { delayed: 0 };
  if (!latencyMs) return counter;
  const hold = async (route) => { counter.delayed++; await new Promise((r) => setTimeout(r, latencyMs)); await route.continue().catch(() => {}); };
  if (typeof apiMatch === "string" || apiMatch instanceof RegExp) await page.route(apiMatch, hold);
  else {
    const isApi = typeof apiMatch === "function" ? apiMatch : (req) => ["fetch", "xhr"].includes(req.resourceType());
    await page.route("**/*", (route) => (isApi(route.request()) ? hold(route) : route.continue().catch(() => {})));
  }
  return counter;
}

export const LOADING_INIT = () => {
  const SPIN = '[role="progressbar"]:not([aria-valuenow]), .fui-Spinner, [class*="spinner" i], [class*="loader" i]';
  const SKEL = '.fui-Skeleton, [class*="skeleton" i], [class*="shimmer" i], [data-skeleton]';
  const T = (window.__uicLoad = { items: [], shifts: [], SPIN, SKEL });
  const seen = new Map();
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput) continue;
        T.shifts.push({ at: Math.round(e.startTime), value: e.value, sources: (e.sources || []).map((s) => {
          const n = s.node; const d = n && n.nodeType === 1 ? `${n.tagName.toLowerCase()}${typeof n.className === "string" && n.className ? "." + n.className.trim().split(/\s+/)[0] : ""}` : "text";
          return `${d} dy=${Math.round(s.currentRect.y - s.previousRect.y)} dh=${Math.round(s.currentRect.height - s.previousRect.height)}`;
        }) });
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {}
  const visible = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false; } return true; };
  const label = (el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : ""}`;
  const tick = () => {
    const now = performance.now();
    for (const [kind, sel] of [["spinner", SPIN], ["skeleton", SKEL]]) {
      for (const el of document.querySelectorAll(sel)) {
        if (el.parentElement?.closest(sel) || !visible(el)) continue;
        let rec = seen.get(el);
        if (!rec) { rec = { kind, el: label(el), first: Math.round(now), last: Math.round(now) }; seen.set(el, rec); T.items.push(rec); }
        rec.last = Math.round(now);
      }
    }
    requestAnimationFrame(tick);
  };
  if (document.documentElement) requestAnimationFrame(tick); else document.addEventListener("readystatechange", () => requestAnimationFrame(tick), { once: true });
};

// Mid-load: spinners outside controls; remember each skeleton's box and what was already beside it.
export const LOADING_MID = () => {
  const T = window.__uicLoad; if (!T) return { error: "LOADING_INIT not installed" };
  const CONTROL = 'button, [role="button"], input, select, textarea, [role="combobox"], [role="searchbox"], [role="menuitem"], [role="tab"], [role="option"], a[href], label';
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && getComputedStyle(el).visibility !== "hidden"; };
  const label = (el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/)[0] : ""}`;
  const region = (el) => { const r = el.closest('main, [role="main"], section, article, [role="region"], aside, nav, [role="dialog"], form, table, ul, ol'); return r ? label(r) : "body"; };
  const spinnerInContent = [];
  for (const el of document.querySelectorAll(T.SPIN)) {
    if (el.parentElement?.closest(T.SPIN) || !visible(el) || el.closest(CONTROL)) continue;
    const r = el.getBoundingClientRect();
    spinnerInContent.push(`${label(el)} ${Math.round(r.width)}x${Math.round(r.height)} in ${region(el)}`);
  }
  const skeletons = [];
  let n = 0;
  for (const el of document.querySelectorAll(T.SKEL)) {
    if (el.parentElement?.closest(T.SKEL) || !visible(el) || !el.parentElement) continue;
    const p = el.parentElement, id = String(++n), r = el.getBoundingClientRect();
    p.setAttribute("data-uic-skel-parent", (p.getAttribute("data-uic-skel-parent") || "") + " " + id);
    for (const k of p.children) k.setAttribute("data-uic-old", "1");
    skeletons.push({ id, el: label(el), w: Math.round(r.width), h: Math.round(r.height) });
  }
  return { at: Math.round(performance.now()), spinnerInContent, skeletons };
};

// Settled: compare each skeleton with the content that replaced it, time every indicator, sum shifts.
export const LOADING_SETTLED = ({ mid, tolerance = 0.1, minDelayMs = 200, minShowMs = 300 }) => {
  const T = window.__uicLoad; if (!T) return { error: "LOADING_INIT not installed" };
  const now = performance.now();
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2; };
  const skeletonMismatch = [], skeletonUnmatched = [];
  for (const s of mid?.skeletons || []) {
    const p = document.querySelector(`[data-uic-skel-parent~="${s.id}"]`);
    if (!p) { skeletonUnmatched.push(`${s.el} ${s.w}x${s.h} (container re-rendered; compare the loading and settled screenshots)`); continue; }
    const fresh = [...p.children].filter((k) => !k.hasAttribute("data-uic-old") && shown(k));
    if (!fresh.length) { skeletonUnmatched.push(`${s.el} ${s.w}x${s.h} (no new content beside it; compare screenshots)`); continue; }
    const rs = fresh.map((k) => k.getBoundingClientRect());
    const w = Math.max(...rs.map((r) => r.right)) - Math.min(...rs.map((r) => r.left));
    const h = Math.max(...rs.map((r) => r.bottom)) - Math.min(...rs.map((r) => r.top));
    const dw = Math.abs(w - s.w) / Math.max(w, 1), dh = Math.abs(h - s.h) / Math.max(h, 1);
    if (dw > tolerance || dh > tolerance) skeletonMismatch.push(`${s.el} skeleton ${s.w}x${s.h} → content ${Math.round(w)}x${Math.round(h)} (${Math.round(Math.max(dw, dh) * 100)}% off)`);
  }
  const reqs = performance.getEntriesByType("resource").filter((e) => ["fetch", "xmlhttprequest"].includes(e.initiatorType)).map((e) => ({ start: e.startTime, end: e.responseEnd }));
  const flash = [], stillLoading = [], timeline = [];
  for (const it of T.items) {
    const ended = now - it.last > 250;
    const inflight = reqs.filter((q) => q.start <= it.first && q.end >= it.first).map((q) => q.start);
    const waitStart = inflight.length ? Math.min(...inflight) : 0;
    const after = Math.round(it.first - waitStart), shownFor = it.last - it.first;
    timeline.push({ ...it, afterWaitStart: after, shownFor, ended });
    if (!ended) { stillLoading.push(`${it.kind} ${it.el} still visible after the page settled`); continue; }
    if (after < minDelayMs) flash.push(`${it.kind} ${it.el} shown ${after}ms after the ${inflight.length ? "request" : "navigation"} started (no show delay)`);
    if (shownFor < minShowMs) flash.push(`${it.kind} ${it.el} visible for only ${shownFor}ms`);
  }
  const cls = T.shifts.reduce((a, s) => a + s.value, 0);
  const loadShift = cls > 0.05 ? [`CLS ${cls.toFixed(3)} from loading to loaded: ${[...new Set(T.shifts.flatMap((s) => s.sources))].slice(0, 4).join("; ")}`] : [];
  return { requests: reqs.length, indicators: T.items.length, cls: +cls.toFixed(3), skeletonMismatch, skeletonUnmatched, flash, stillLoading, loadShift, timeline };
};

// One loading pass on an open page (LOADING_INIT and delayApi must already be installed).
export async function loadingPass(page, url, { atMs = 600, shot, settleMs = 400 } = {}) {
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction((ms) => performance.now() >= ms, atMs, { polling: 50 }).catch(() => {});
  const mid = await page.evaluate(LOADING_MID);
  if (shot) await page.screenshot({ path: shot });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(settleMs + 300);
  const settled = await page.evaluate(LOADING_SETTLED, { mid });
  return { midAt: mid.at, spinnerInContent: mid.spinnerInContent, skeletons: (mid.skeletons || []).length, ...settled };
}
