# Phase 2: Final Gates ✅

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | No significant findings. New users are created with `system` in both insert paths (sign-up and admin create), and the service never relies on the database default. `layouts` has an entry for every breakpoint, so the focus-order sort has no undefined path. The coarse-pointer option/menu-item rule is global because those lists are portalled; in widgets, only config forms (opened in dialogs) use them. |
| UI review (`ui-craft`) | Re-sweep and screenshots below. Fine-pointer layouts are unchanged apart from the system-theme default and a 4 px shorter breadcrumb bar. |
| Upgrade gate (Podman) | Migrations 40 → 40; 31 tables preserved; 0 FK violations (`02-upgrade-gate.log`) |
| Lint gate (`pnpm lint`, Node 24) | Pass, 0 warnings (`02-lint.log`). The first run flagged `react/display-name` in `markdownHeadings.tsx`; fixed and rerun. |

## UI review

| Before | After | Why |
| --- | --- | --- |
| Labels not linked to controls (Settings, cron, iCal, timezone, screensaver) | Every label names its control or group; segmented pickers expose `aria-pressed` | Screen readers name each field; tapping a label focuses it |
| Inputs 14 px on phones | 16 px on coarse pointers, 14 px with a mouse | iOS no longer zooms on focus |
| Same "Settings" h1 everywhere; tab title never changes | h1 "Settings · <leaf>" (leaf sr-only); title "<leaf> · Settings · <site>" | Each view is named for assistive tech and in tabs and history |
| No skip link | "Skip to content" is the first tab stop, 44 px when shown, and focuses `<main>` | Keyboard users bypass the header |
| Section titles h3 under h1; markdown h1s inside tiles | Sections h2; markdown headings keep their size but get `aria-level` below the page | Heading outline has no skips and a single h1 |
| Live tiles focused in data order | Focused in visual (row, column) order | WCAG 2.4.3 focus order |
| Buttons 32–36 px on touch | 44 px in the header, Settings, login and dialogs; menu options 44 px; switches/checkboxes get invisible 44 px hit areas | Touch targets |
| Theme picker overflowed the card at 360 px | Wraps under its label | No clipped control |
| New users always dark | New users follow the OS | Respects the device setting |

Screenshots checked: Settings General, Dashboards create dialog, login and mobile menu at 360 px; Settings General at 1440 px compared with the baseline. Evidence is kept outside Git in `.local/2026-12-25-ui-craft-audit/evidence-pr1*`.
