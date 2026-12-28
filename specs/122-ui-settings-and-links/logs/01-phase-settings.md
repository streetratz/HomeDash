# Phase 01 — Settings drafts, keyboard and Links

## Overview

T001–T003, 2026-12-28. Compare synthetic data before and after the settings changes.
Final candidate based on 45603e2 (#184). No connected account was used.

## Commands Run

| # | Command | Outcome | Log File |
|---|---|---|---|
| 1 | Focused dialog and Links unit tests | 13 passed | [Unit](01-phase-settings/unit-run-1.log) |
| 2 | `pnpm lint` | Initial failure | [Lint](01-phase-settings/lint-run-2.log) |
| 3 | `pnpm lint` | Passed under Node 24 | [Lint](01-phase-settings/lint-run-3.log) |
| 4 | Focused Vitest suites | 19 passed | [Unit](01-phase-settings/unit-run-4.log) |
| 5 | Chromium and mobile WebKit | 38 passed on repeat | [Browser](01-phase-settings/browser-run-5.log) |
| 6 | Typecheck, frontend unit tests and production build | Passed, 733 tests | [Integrated](01-phase-settings/integrated-run-6.log) |
| 7–8 | Full Playwright suite | 404 during concurrent rebuild; 96 passed, one skipped on stable assets | [Initial](01-phase-settings/browser-run-7.log), [rerun](01-phase-settings/browser-run-8.log) |
| 9–11 | UI Craft sweep and keyboard checks | 62 states, six widths | [Sweep](01-phase-settings/sweep-run-9.log), [focus](01-phase-settings/focus-run-10.log), [Tab](01-phase-settings/keyboard-run-11.log) |
| 12–13 | Podman upgrade | Corrected archive root, then passed | [Initial](01-phase-settings/upgrade-run-12.log), [fresh](01-phase-settings/upgrade-run-13.log) |
| 14 | `pnpm lint` | Passed, Node 24 | [Lint](01-phase-settings/lint-run-14.log) |
| 15 | Podman upgrade with portable backup | 31 tables preserved, zero FK violations | [Restore](01-phase-settings/upgrade-run-15.log) |

## Run 1: UI Craft

At 390px the baseline hid the Branding warning; at 1440px switching to Clock Strip
lost the edit. The candidate showed status without horizontal overflow at 360, 390,
768, 1024, 1440 and 1920px. Ten synthetic Links measured 44px per row on touch and
32px on fine pointers. At 390 and 1440px Escape returned focus to Create and Tab
from Styling reached the title input. Screenshots remain local.

## Run 2: Editor inventory

Appearance, profile, password, public defaults, dashboard dialogs, user/group
editors, connection forms, labels, folder sources, calendar sources and custom
events use explicit commits. Theme, reduced motion, membership actions and other
immediate changes must not trigger confirmation. Widget editing owns its own
navigation blocker. No draft values are persisted by the guard.

## Errors & Fixes

1. Wrap the router reset method in a callback to preserve its receiver.
2. The widget test matched two panels. Assert the actual Title input receives focus.
3. Move the custom-event cancel callback below its state declarations.
4. The broader browser run encountered the Update Available fallback before Clock
   Strip loaded. Repeat against a fresh build without changing timeout or assertions.
5. Of 206 audit states, 12 were explicitly inapplicable; two mobile Add Widget
   and four Screensaver interactions timed out. These are not counted as passes.

## Phase Checkpoint

The final scoped sweep rendered all 62 states without horizontal overflow, contrast
failures or console errors. DOM focus continued past all 18 suspected traps (false
positives). Escape restored focus at every width. Branding, Jobs and Users each
measured zero layout shift at 390 and 1440px with 1500ms API latency. The generic
Back probe found no in-page link; Playwright exercised the actual dialog history.
The mobile dashboard still shifted (CLS 0.204); dashboard and kiosk loading are
outside #178. The sweep does not certify unrelated controls or the entire app.
