# Phase 1: Implementation ✅

- #159: New users get `themeMode: 'system'`. The database default is unchanged,
  so there is no migration. `theme-init.js` follows `prefers-color-scheme`
  unless light or dark is stored.
- #153: `FieldRow` generates the control id (or names a `role=group`). Every
  label in General, Appearance, Dashboards, Timezone, the clock picker, the
  cron builder and the iCal form is linked to its control. Inputs stay 16 px
  on coarse pointers. Account fields have `autocomplete`. Muted `/60` text is
  now full `text-muted-foreground`.
- #154: Skip link and a focusable `<main id="main-content">`. One h1 per view:
  "Settings · <leaf>", the dashboard name (sr-only), "HomeDash" on login. Tab
  title is `<view> · <site>`. Settings sections are h2. Markdown headings keep
  their size but get `aria-level` below the page heading. Live dashboard tiles
  are focused in visual (y, x) order.
- #157: A coarse-pointer `.touch-comfort` scope sizes buttons and text fields
  to 44 px in the header, Settings, login and every dialog/sheet. Menu options
  are 44 px tall. Switches, checkboxes, breadcrumbs and the live-tile Configure
  badge get invisible 44 px hit areas. The Theme picker wraps under its label
  at 360 px; it previously overflowed the card.

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit (`01-tests-unit.log`) | 708 passed |
| Typecheck (`01-typecheck.log`) | pass |
| E2E (`01-e2e.log`) | 81 passed, 1 skipped; includes the new `settingsA11y.spec.ts` (17 tests) |
| Backend (`01-backend-tests.log`) | 946 passed, 4 failed in `artCacheService.test.ts`. Environmental: `example.com` does not resolve on this network, so the URL validator rejects it. No backend code in that area changed. |

## ui-craft re-sweep (touch widths m360, m390, t768)

| Detector | Before (`5300da5`) | After |
| --- | --- | --- |
| Inputs < 16 px on touch | 14 | 0 |
| Contrast failures | 1 | 0 |
| Heading skips | 6 | 0 |
| Views without exactly one h1 | 24 | 0 |
| Personal-data fields without `autocomplete` | 3 | 0 |
| Unnamed controls | 5 | 1 (false positive: Radix Select's hidden native `<select aria-hidden>`; the visible trigger is labelled) |
| Touch targets < 44 px | 222 | 38 |

The remaining 38 touch-target hits are:
- 7 false positives: the breadcrumb "Home" and the live-tile Configure badges
  have 44 px `::before` hit areas, but the detector measures the element box.
- 31 edit-mode tile toolbar buttons, deferred to #161.
