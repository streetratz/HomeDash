---
name: ui-craft
version: 1.4.4
description: Use for any web UI work, whether building, reviewing, auditing, restructuring, theming or animating, so it is crisp and intentional, not generic "AI slop". Routes by task. Covers taste (hierarchy, type, spacing, colour, anti-slop tells), UX laws with measurable checks (Hick, Fitts, figure–ground, choice overload, forms and errors, scroll restoration, selected states, destructive actions, empty states), motion craft and review (transitions, micro-interactions, springs, gestures), and an evidence-first audit that renders every route and overlay at six widths and measures overflow, space budget, targets, contrast, focus and layout stability. Adapters for Fluent UI v9, Tailwind/Radix/shadcn, MUI and plain CSS. Use for "build this page", "polish this", "make it look premium", "the design feels off", "audit the UI", "mobile/tablet is bad", "review this PR's UI", "this animation feels off", "restructure settings", "add themes", or before shipping a frontend.
---

# UI Craft

One skill for making an interface **clean** (nothing unnecessary, nothing
inconsistent), **crisp** (sharp hierarchy, exact alignment, deliberate type, colour
and motion) and **functional** (works by touch, keyboard and screen reader at every
width). It replaces opinion with measurement wherever it can: findings are backed by
a screenshot, a number or a code location.

## Route by task (load only what the row lists)

| Task | Typical asks | Load | Output | Writes code? |
| --- | --- | --- | --- | --- |
| **Build** | "build/design this page or component", "make it look premium" | `references/taste.md`; `references/ux-laws.md` §3 for forms and flows; the stack adapter; `references/motion.md` §1–4 if anything moves (and §2 for every state change); `references/components.md` for charts, timelines, streaks, chat, voice, maps or form controls; `references/patterns.md` P15 for landing pages, only on the pages the user picks (ask) | Code that passes `references/checklist.md` §Ship | Yes (your own work) |
| **Review** | A PR or diff touching UI | `references/checklist.md`, `references/ux-laws.md`; `references/motion.md` §9 if motion changed; `references/components.md` for the component types in the diff; the stack adapter | Findings on the diff, using §Severity | No |
| **Audit** | "audit the UI", "what's wrong with mobile" | Workflow below + `scripts/`, `references/checklist.md`, `references/ux-laws.md`, `references/report-template.md` | `report.md` + evidence folder | No |
| **Motion** | "animate this", "this transition feels off", "review the animations" | `references/motion.md` (§9 for reviews) | Motion code, or a Before/After/Why table + verdict | Build: yes; review: no |
| **Restructure** | "settings is a mess", "too much chrome", "tables inconsistent" | Audit, then `references/patterns.md` | Audit + proposals | Only if asked, after the repo's planning gates |
| **Theme** | "add themes", "make it look like X" | `references/theming.md`, `references/taste.md` | Feasibility + token/variant plan | Only if asked |

- When it's unclear: use **Build** for new UI and **Audit** for an existing app.
- Audits and reviews are read-only: never edit source, commit, install packages or
  change global settings as part of one.
- Tasks combine. For example, Build a settings page, then run the Audit sweep on it
  before calling it done.

## Related skills

- `web-performance`: load, render and interaction speed (LCP, INP, CLS budgets,
  bundles). This skill only touches performance where it affects UI.
- `ui-stacks`: exact, version-correct APIs for Fluent UI v9, Tailwind/Radix/shadcn,
  Astro and MUI. This skill owns design quality; `ui-stacks` owns library correctness.
- `code-review-standard`: severity contract and the list of things not to flag, for
  non-UI code in the same diff.
- Repository instructions (AGENTS.md, Spec Kit, constitution) always win over this
  skill on process. Respect their planning and approval gates and their privacy rules.

## Workflow (Audit / Restructure / Theme)

### 0. Frame

- Record the **exact revision** (`git rev-parse --short HEAD`), branch and whether the
  working tree is clean. Every line number and screenshot is tied to it; prior
  audits at other revisions have stale line numbers, so re-verify before reusing them.
- Identify the stack and design system (see _Adapters_). Read the
  repository's UI instructions and design docs.
- Decide the evidence folder. Keep it out of Git if the repository has private data
  rules (for example `.local/…/evidence/<date>-ui-audit/`).
- **Data**: use synthetic fixtures, seeded test servers, storybook or mocks.
  Never screenshot real user/household/customer data into a report that might be shared.

### 1. Inventory

List every **route**, every **overlay/state** (dialogs, drawers, sheets, menus,
popovers, viewer/lightbox, selection mode, filter panels, toasts, empty/loading/
error, signed-out), and every **list/table**. Sources: router config, nav
components, `grep -n "Dialog\|Drawer\|Sheet\|Popover\|Menu"`. Missing a state is the
most common cause of a shallow audit.

### 2. Render sweep (measured, not eyeballed)

Run `scripts/sweep.mjs` with a config (copy `scripts/audit.config.example.mjs`).
Defaults: widths 360, 390, 768 (touch), 1024, 1440 and 1920; light at all widths;
dark at 390 and 1440; every route plus every interaction. It records, per state:

- horizontal overflow and the element causing it
- targets under 24 px, and under 44 px on touch layouts
- unnamed controls
- WCAG contrast
- text under 12 px
- inputs under 16 px on touch (iOS zoom)
- heading order and h1 count
- images without alt text
- ellipsis truncation with no full value available
- UX-law detectors (`references/ux-laws.md`):
  - scrollers with no peek or fade
  - modal dialogs without a scrim
  - large flat choice sets
  - errors that don't explain the fix
  - personal-data fields without `autocomplete`
  - lines over ~80 characters
  - labels beside inputs on phones
  - selected or current state not exposed
  - destructive actions next to confirm actions
  - disabled controls with no reason
  - formatted values rejected instead of normalised (phone, card, postcode)
- horizontal scrollers hiding content (chip rows, tab strips)
- tab/nav/button labels that wrap onto two lines
- nav group headings not aligned with the item icons
- sortable tables without `aria-sort`
- nav links where only some items have icons
- charts and data graphics with no name or text alternative
- the same h1 on many views (the title doesn't name the view)
- overlays opened without a URL change (Back leaves the page)
- sticky/fixed stack
- console errors
- a keyboard Tab pass: focus ring present, ring clipped by an overflow ancestor
  (`focusClipped`), focus hidden under fixed UI (for example a bottom tab bar),
  suspected focus trap; the pass stops when focus enters
  an iframe (audit the frame separately)

Loading pass: for each route, API requests are held for `latencyMs` (default 1500)
and the page is measured mid-load (about 600 ms) and settled. It records spinners in
content regions, skeletons that don't match the loaded size, indicators that flash
(no ~200 ms delay, or shown < 300 ms), indicators left showing, and the
loading → loaded layout shift (`loading.json`, `shots/loading-*`). Set `apiMatch` if
the app's data requests aren't fetch/XHR; a route where nothing was delayed is listed.

Detectors only fire on states you render. If a defect needs data or a state (four
active filters, a long list, a failed job, a form with errors, an empty list), add
that state as an interaction. The UX-law detectors are heuristics: confirm each hit
against the rule in `references/ux-laws.md` before reporting it.

It uses the project's own Playwright (`--from <dir with node_modules>`), so nothing
is installed. If the app under audit has no Playwright (for example an Astro or
server-rendered app), point `--from` at any other local project that has
`playwright` or `@playwright/test` and cached browsers; the sweep only needs a URL.
Then run `scripts/summarize.mjs <evidence>` to get `summary.md`, the only source
of numbers for the report.

### 3. Probes (the things users actually complain about)

Run `scripts/probe.mjs` for:

- **Space budget.** Pixels of chrome above the first content item, and the
  percentage of the first screen that is chrome, per breakpoint, unfiltered and
  filtered/active.
- **Cross-page stability.** Positions of headings, tab rows, content columns and
  primary actions across sibling pages (for example every Settings page, every tab
  of an entity). Any movement is a finding; large panel-height differences (`dh`,
  with per-page heights) explain why actions and the page bottom jump.
- **Layout shift.** CLS and the elements that shifted, per route, with API requests
  held for `latencyMs` so the loading → loaded change is included.
- **Density.** Total page height for realistic list sizes (for example 25 rows) on
  a phone.
- **Scroll restoration.** Scroll a list, open an item, go Back: is the position
  kept?
- **Sticky identity column.** Scroll every sideways-scrolling table fully across
  at 360 px: does the identity cell keep its left edge, and is nothing covering it?
  List every table variant, including selectable ones.

### 4. Look

Open the screenshots. At minimum, compare:

- each route at 360, 768 and 1440
- each overlay at 390, 768 and 1920
- dark mode
  Automated checks miss overlap, hierarchy, clipping, double headers, misaligned
  columns and "too much chrome"; looking catches them. Note what is good too.

### 5. Static review

Run `scripts/static-scan.sh <src> [token-file-glob]` (for example `'**/tokens.css'`). The
token glob keeps token files out of the raw-colour counts; that needs ripgrep, and
without it the output says the token files are included. It counts:

- breakpoints and their values
- raw colours outside the token files
- font sizes, radii and z-index values
- removed outlines (`outline: none`) without a replacement
- `!important` usage
- token usage
- tables versus ad-hoc list patterns
  Then read the code behind each high-severity finding and cite `file:line`. Check what
  rendering can't show:
- URL state (does Back close overlays? do deep links work?)
- focus management on route change
- live regions for status changes
- debounce on search/filters
- virtualisation
- image dimensions

### 6. Verify (mandatory)

- Re-derive every number in the report from `sweep.json` / `probe.json` (run
  `scripts/summarize.mjs`). Never write a number from memory.
- Reproduce every suspected keyboard trap, focus loss or overlap manually in a
  single focused script. Mark disproved items as **false positive** in the report;
  don't drop them silently.
- Separate screenshot artefacts from defects. Full-page captures paint fixed bars
  mid-page, and some controls only exist in certain states.
- Label each finding with the viewport where it was measured.
- For every table that scrolls sideways, scroll it all the way across at 360 px and
  check that the identity column's left edge hasn't moved and nothing overlaps it
  (`stickyColumns` in `probe.json`). Check every table variant, including ones with
  a selection column, not just the first table found.

### 7. Report

Use `references/report-template.md`. Findings first, ranked by severity. Each finding
gives: ID, location (route plus `file:line`), devices affected, evidence (screenshot
or number), impact and fix. Then: what's clean (keep it), restructure proposals,
theme feasibility if asked, and a suggested sequence. When a previous audit exists,
review it too: what it got right, what it missed, and what is stale.

### 8. Hand-off

Do not implement from an audit. Offer the next step under the repository's process
(spec/plan/tickets). Ask the user to choose scope with a structured question, and
write out all the options in visible text first.

## Severity

| Severity     | Use for                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Critical** | Users can't complete a core task, or data is lost or exposed                                                                                                                                                                                                                                                                              |
| **High**     | A core task is blocked or seriously degraded on a common device or for a user group. Examples: content covered or overlapped, horizontal page scroll, iOS zoom on every input, no keyboard access, contrast failure on body text, over 40 % of the first mobile screen spent on chrome, Back leaves the app instead of closing an overlay |
| **Medium**   | Works, but with friction or inconsistency. Examples: targets 24–43 px on touch, focus hidden under a fixed bar, layout moves between sibling pages, inconsistent tables or pagers, missing announcements, scattered breakpoints                                                                                                           |
| **Low**      | Polish, such as tracked small capitals, hover scale, radius drift or one-off spacing                                                                                                                                                                                                                                                      |

Rules 1–3 of the checklist (accessibility, interaction feedback, stability) are
usually High. Taste issues never outrank functional ones.

## Principles (what "clean, crisp, functional" means)

1. **Content first.** Chrome is a cost. On phones the first content item should
   start within about 15 % of the screen height, and chrome should collapse on scroll.
2. **One of each.** One table/list component, one page-header pattern, one pager,
   one breakpoint set, one radius scale, one elevation language. Inconsistency is
   what users feel as "everything moves around".
3. **Stable geometry.** Switching tabs or pages must not move navigation, headers
   or primary actions. Reserve space for async content.
4. **Shallow navigation.** At most one tab row visible at once on a phone. Use
   list-first navigation for settings-like areas. Every view has a URL, and Back
   undoes the last navigation, including opening an overlay.
5. **Status, not decoration.** Show state (filters active, selection, progress,
   errors) in one compact, consistent place. Decoration never covers content.
6. **Touch and keyboard are first class.** 44 px touch targets and inputs of at
   least 16 px on mobile. Visible focus that is never hidden. Esc closes overlays,
   and focus returns to where it was.
7. **Tokens all the way down.** Colour, type, space, radius, elevation and motion
   come from tokens, so themes are cheap and consistent.

## Adapters

Detect the design system from `package.json` and imports, then read the matching
reference before judging components.

- **Fluent UI v9** (`@fluentui/react-components`): `references/fluent-v9.md`.
- **Tailwind / Radix / shadcn / Headless UI**: `references/stacks.md` §Tailwind.
- **MUI**: `references/stacks.md` §MUI.
- **Astro**: `references/stacks.md` §Astro.
- **Plain CSS / CSS-in-JS / other**: `references/stacks.md` §Plain.

For exact, version-correct APIs in any of these stacks, use the `ui-stacks` skill.
Fix advice must use the system's own components and tokens, never one-off CSS
  that fights the system.

## Pitfalls learned the hard way

- Linting one stylesheet and screenshotting five screens is not an audit; it misses
  overlays, tablet widths, keyboard use and cross-page consistency.
- Line numbers from an audit at another revision are often wrong. Re-pin them.
- Mobile emulation needs `hasTouch` and `isMobile`, or touch-only CSS
  (`pointer: coarse`) never applies.
- Some controls only exist in certain states (for example "More" appears only when
  filters are active). A failed interaction step is not automatically a bug.
- Automated contrast checks skip text over images and gradients. Check those by eye.
- `:first-child` sticky rules pin the checkbox, not the name, in selectable tables.
  A PR reviewer caught this after the sweep passed, because the sweep never scrolled
  the table sideways.
- Agents don't add transitions unless asked, so built UI feels static. In Build, go
  through `references/motion.md` §2 for every state change (submit, tab switch,
  open, navigate, error).
- "Focus ring present" doesn't mean the ring is visible. A scroller wrapper clipped
  every tab's ring, and a code review caught it after the sweep passed; check
  `focusClipped`.
- Mock or fixture data loads instantly, so loading states are never audited. Always
  run one sweep with added latency.
- Keep the evidence folder; a re-run after the fixes proves they worked.
- Stop any test servers you started, and delete temporary scripts outside the
  evidence folder.
