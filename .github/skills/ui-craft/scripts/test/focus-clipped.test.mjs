// Fixture test for the keyboard pass's focusClipped check.
// Usage: node scripts/test/focus-clipped.test.mjs --from <dir with playwright>
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { KEYPASS, loadPlaywright, parseArgs } from "../lib.mjs";

const args = parseArgs(process.argv.slice(2));
const { chromium } = loadPlaywright(args.from || process.cwd(), createRequire);
const here = path.dirname(fileURLToPath(import.meta.url));

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.goto(pathToFileURL(path.join(here, "focus-clipped.html")).href);
  const res = await KEYPASS(page, 14);
  const clipped = res.focusClipped.join("\n");
  assert.equal(res.noRing.length, 0, `every tab has a ring: ${res.noRing}`);
  assert.match(clipped, /"Clipped tab" clipped by div\.scroller \(overflow auto\/auto\): left 2px, top 2px, bottom 2px/);
  assert.doesNotMatch(clipped, /Roomy tab/, "4px padding with -4px margin leaves room for the ring");
  assert.doesNotMatch(clipped, /Clip margin tab/, "overflow: clip with overflow-clip-margin is skipped");
  for (const n of ["Fixed", "Abs", "Inline link", "Contents"]) assert.doesNotMatch(clipped, new RegExp(`"${n}" clipped`), `${n}: that overflow box is not in its containing-block chain`);
  assert.match(clipped, /"Abs in positioned" clipped by div\.box/, "a positioned overflow box does clip its absolute child");
  assert.match(clipped, /"Fixed in translated" clipped by div\.box/, "the standalone translate property makes a containing block for fixed children");
  console.log("ok focusClipped:", res.focusClipped);
} finally {
  await browser.close();
}
