#!/usr/bin/env node
// Turn sweep.json (+ loading.json, probe.json) into summary.md: every number in the report must come from here.
// Usage: node summarize.mjs <evidence-dir>
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(process.argv[2] || ".");
const sweep = JSON.parse(fs.readFileSync(path.join(dir, "sweep.json"), "utf8"));
const probe = fs.existsSync(path.join(dir, "probe.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "probe.json"), "utf8")) : null;
const loading = fs.existsSync(path.join(dir, "loading.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "loading.json"), "utf8")) : null;
const L = [];
const ok = sweep.filter((r) => !r.failed);
L.push(`# Sweep summary`, ``, `States: ${sweep.length} (failed to run: ${sweep.length - ok.length}). Viewports: ${[...new Set(sweep.map((r) => r.vp))].join(", ")}.`, ``);

const failed = sweep.filter((r) => r.failed);
if (failed.length) { L.push(`## States that failed to run (verify: bug or state precondition?)`); for (const r of failed) L.push(`- ${r.vp}/${r.scheme}/${r.name}: ${r.failed}`); L.push(``); }

L.push(`## Horizontal overflow`);
const ov = ok.filter((r) => r.overflowX > 0);
if (!ov.length) L.push(`None.`);
for (const r of ov) L.push(`- ${r.vp} ${r.name}: +${r.overflowX}px — ${(r.wideEls || []).slice(0, 2).join("; ")}`);
L.push(``);

// For each list-valued check: unique item → where it occurs.
const checks = [
  ["smallTargets", "Targets < 24px"], ["touchSmall", "Touch targets < 44px (touch viewports)"], ["inputZoom", "Inputs < 16px on touch (iOS zoom)"],
  ["unnamed", "Unnamed controls"], ["contrast", "Contrast failures"], ["tinyText", "Text < 12px"], ["headings", "Heading skips"],
  ["imgNoAlt", "Images without alt"], ["hiddenScrollers", "Horizontal scrollers hiding content (is there a visible cue?)"], ["wrappedLabels", "Tab/nav/button labels that wrap"], ["truncatedNoTitle", "Ellipsis without full value"], ["sticky", "Sticky/fixed stack (does it eat the viewport?)"], ["errors", "Console errors"],
  // UX-law detectors (references/ux-laws.md): leads to confirm, not verdicts.
  ["noPeek", "Scrollers with no peek or fade (closure)"], ["modalNoScrim", "Modal dialogs without a scrim (figure–ground)"],
  ["manyChoices", "Large flat choice sets (Hick's law / choice overload)"], ["vagueErrors", "Errors that don't explain the fix"],
  ["noAutocomplete", "Personal-data fields without autocomplete"], ["longLines", "Lines over ~80 characters"],
  ["labelBeside", "Labels beside inputs on phones"], ["noSelectedState", "Selected/current state not exposed"],
  ["destructiveNearPrimary", "Destructive action next to a confirm action"], ["disabledNoReason", "Disabled controls with no reason"],
  ["navMisaligned", "Nav group headings not aligned with item icons"], ["sortNoState", "Sortable columns without aria-sort"],
  ["strictFormat", "Fields that reject spaces/dashes instead of normalising (Postel)"],
  ["chartNoAlt", "Charts/graphics without a name or text alternative"], ["navIconMix", "Nav links with icons on some items only"],
];
for (const [key, title] of checks) {
  const where = new Map();
  for (const r of ok) for (const item of r[key] || []) {
    const k = String(item).replace(/ \d+x\d+$/, (m) => m); // keep size
    if (!where.has(k)) where.set(k, new Set());
    where.get(k).add(`${r.vp}${r.scheme === "dark" ? "-dark" : ""}:${r.name}`);
  }
  const states = ok.filter((r) => (r[key] || []).length).length;
  L.push(`## ${title} — ${where.size} unique, in ${states} states`);
  for (const [k, w] of [...where].sort((a, b) => b[1].size - a[1].size).slice(0, 40)) L.push(`- ${k} — ${w.size}× (${[...w].slice(0, 4).join(", ")}${w.size > 4 ? ", …" : ""})`);
  if (where.size > 40) L.push(`- … ${where.size - 40} more (see sweep.json)`);
  L.push(``);
}
const h1 = ok.filter((r) => r.h1 !== 1);
L.push(`## Views without exactly one h1 — ${h1.length}`);
for (const r of h1.slice(0, 30)) L.push(`- ${r.vp} ${r.name}: ${r.h1}`);
L.push(``);

const h1s = new Map();
for (const r of ok.filter((r) => r.scheme === "light" && !r.name.startsWith("signed-out"))) for (const h of r.h1Text || []) { if (!h1s.has(h)) h1s.set(h, new Set()); h1s.get(h).add(r.name); }
L.push(`## Same h1 on several views (title should name the view)`);
for (const [h, n] of h1s) if (n.size > 2) L.push(`- "${h}" on ${n.size} views: ${[...n].slice(0, 8).join(", ")}`);
L.push(``);
const notUrl = ok.filter((r) => r.overlayNotInUrl);
L.push(`## Overlays opened without a URL change (Back will leave the page) — ${new Set(notUrl.map((r) => r.name)).size}`);
for (const n of new Set(notUrl.map((r) => r.name))) L.push(`- ${n} (decide: should this be linkable/Back-closable? menus usually not; viewers/sheets usually yes)`);
L.push(``);
L.push(`## Keyboard`);
for (const r of ok.filter((r) => r.keys)) {
  const k = r.keys;
  if (k.noRing.length || k.hidden.length || k.suspectedTrap || k.enteredIframe) L.push(`- ${r.vp} ${r.name}: stops=${k.stops}${k.noRing.length ? `; no ring: ${k.noRing.slice(0, 4).join(", ")}` : ""}${k.hidden.length ? `; hidden: ${k.hidden.slice(0, 3).join(", ")}` : ""}${k.suspectedTrap ? `; SUSPECTED TRAP (verify manually): ${k.suspectedTrap}` : ""}${k.enteredIframe ? `; pass stopped: focus entered ${k.enteredIframe} (audit the frame separately)` : ""}`);
}
L.push(``);

const clip = new Map();
for (const r of ok.filter((r) => r.keys)) for (const c of r.keys.focusClipped || []) { if (!clip.has(c)) clip.set(c, new Set()); clip.get(c).add(`${r.vp}:${r.name}`); }
L.push(`## Focus ring clipped — ${clip.size} unique`);
for (const [c, w] of [...clip].slice(0, 10)) L.push(`- ${c} — ${[...w].slice(0, 4).join(", ")}`);
if (clip.size > 10) L.push(`- … ${clip.size - 10} more in sweep.json (keys.focusClipped)`);
L.push(``);

L.push(`## Page heights (touch viewports, tallest 10)`);
for (const r of ok.filter((r) => r.touch && r.scheme === "light").sort((a, b) => b.docHeight - a.docHeight).slice(0, 10)) L.push(`- ${r.vp} ${r.name}: ${r.docHeight}px`);
L.push(``);

if (loading) {
  const lat = [...new Set(loading.map((r) => r.latencyMs))].join("/");
  L.push(`# Loading states (API requests held ${lat}ms; detectors mid-load and settled)`, ``);
  const bad = loading.filter((r) => r.failed);
  if (bad.length) { L.push(`## Loading states that failed to run`); for (const r of bad) L.push(`- ${r.vp} ${r.name}: ${r.failed}`); L.push(``); }
  const none = loading.filter((r) => !r.failed && !r.delayed);
  if (none.length) L.push(`No API request was delayed on: ${none.map((r) => `${r.vp}:${r.name}`).join(", ")} (data in the HTML, or set apiMatch).`, ``);
  for (const [key, title] of [
    ["spinnerInContent", "Spinners in content regions (skeleton at final size instead; spinners only inside controls)"],
    ["skeletonMismatch", "Skeletons more than 10% off the loaded content's size"],
    ["skeletonUnmatched", "Skeletons not matched automatically (compare loading and settled shots)"],
    ["flash", "Loading indicators with no show delay (< 200ms) or shown too briefly (< 300ms)"],
    ["stillLoading", "Indicators still visible after the page settled"],
    ["loadShift", "Layout shift from loading to loaded (CLS > 0.05)"],
  ]) {
    const hits = loading.filter((r) => (r[key] || []).length);
    L.push(`## ${title} — ${hits.length} states`);
    for (const r of hits) for (const x of r[key].slice(0, 6)) L.push(`- ${r.vp} ${r.name}: ${x}`);
    L.push(``);
  }
}

if (probe) {
  L.push(`# Probes`, ``, `## Space budget`);
  for (const s of probe.spaceBudget) L.push(s.failed ? `- ${s.vp} ${s.name}: FAILED ${s.failed}` : `- ${s.vp} ${s.name}: first content at ${s.firstContentTop}px of ${s.viewportH}; bottom bars ${s.bottomBars}px; chrome ${s.chromePct}%`);
  L.push(``, `## Cross-page stability (non-zero drift)`);
  for (const g of probe.stability) for (const [k, d] of Object.entries(g.drift)) {
    if (typeof d === "string") L.push(`- ${g.vp} ${g.group} ${k}: ${d}`);
    else if (d.dx || d.dy || d.dw || d.dh > 40 || d.missingOn.length) L.push(`- ${g.vp} ${g.group} ${k}: dx=${d.dx} dy=${d.dy} dw=${d.dw} dh=${d.dh}${d.dh > 40 ? ` (${d.heights})` : ""}${d.missingOn.length ? ` missing on ${d.missingOn.join(",")}` : ""}`);
  }
  L.push(``, `## Scroll restoration (Back from an opened item)`);
  for (const s of probe.scrollRestore || []) L.push(s.failed ? `- ${s.vp} ${s.name}: FAILED ${s.failed}` : `- ${s.vp} ${s.name}: scrollY ${s.before} → ${s.after} after Back (lost ${s.lost}px)${s.sameUrl ? "" : `; Back landed on ${s.backTo}`}`);
  L.push(``, `## Sticky identity column (tables scrolled fully sideways)`);
  for (const s of probe.stickyColumns || []) L.push(s.failed ? `- ${s.vp} ${s.name}${s.table != null ? ` table ${s.table}` : ""}: FAILED ${s.failed}` : s.note ? `- ${s.vp} ${s.name}: ${s.note}` : `- ${s.vp} ${s.name} table ${s.table} (${s.scroller}) "${s.identity}": left ${s.before} → ${s.after}${s.moved || s.covered || !s.visible ? " ✗" : " ✓"}${s.moved ? ` moved ${s.moved}px` : ""}${s.covered ? `; covered by ${s.covered}` : ""}${s.visible ? "" : "; out of view"}${s.controlCols ? `; ${s.controlCols} control column(s) before it` : ""}`);
  const lat = [...new Set(probe.shift.map((s) => s.latencyMs || 0))].join("/");
  L.push(``, `## Layout shift (CLS > 0; API latency ${lat}ms)`);
  for (const s of probe.shift.filter((s) => s.cls > 0).sort((a, b) => b.cls - a.cls)) L.push(`- ${s.vp} ${s.name}: ${s.cls} — ${s.sources.slice(0, 3).join("; ")}`);
}
fs.writeFileSync(path.join(dir, "summary.md"), L.join("\n") + "\n");
console.error(`→ ${path.join(dir, "summary.md")}`);
