# Phase 1: Implementation ✅

## Changes

| Issue | Change |
| --- | --- |
| #155 | `lib/useOverlayParam.ts`. Tile settings (`?tile=`) on the dashboard and in Settings → Widgets, the widget picker (`?picker=1`), and Create User / Create Dashboard / Import Dashboard (`?dialog=`). |
| #156 | `lib/changelogReleases.ts`. About shows the latest 3 releases as collapsible sections, with the GitHub link beside the heading. |
| #160 | Dashboard card actions in a ⋯ menu (L-7); wrapped backup commands (L-3); `.scroll-cue-x` on the jobs table (L-4); wrapped tile names (L-5); mobile-menu icons and a labelled theme row (L-6). Won't-fix reasons for L-2, L-8, L-10 and L-11 are in `spec.md`. |

## Tests

| Command | Result | Log |
| --- | --- | --- |
| `pnpm typecheck` | Pass | `01-typecheck.log` |
| `pnpm --filter frontend test:unit` | 89 files, 713 tests passed | `01-tests-unit.log` |
| `pnpm --filter frontend test:e2e` | 85 passed, 1 skipped (pre-existing skip) | `01-e2e.log` |

New tests:
- `useOverlayParam.test.tsx`: Back, a double close, and a deep link
- `changelogReleases.test.ts`
- `overlayBack.spec.ts`: dashboard tile, picker stack, Settings dialogs, deep links
- `overlayBack.mobile.spec.ts`
- `aboutChangelog.spec.ts`: 3 releases, one h1, under 3,000 px at 390 px

Updated tests:
- `importExport.spec.ts`: Export moved into the ⋯ menu
- `settingsNavigation.spec.ts`: About no longer shows the changelog intro
- Router wrappers for `PlaceholderConfigDialog`, `WidgetsTab` and `UsersTab`

Backend tests were not run: there are no backend changes.

## Issues found during implementation

- The first lint run flagged:
  - `react-hooks/set-state-in-effect` in the picker auto-open
  - `react-hooks/globals` in the hook test's probe
  - an `any` assignment from `location.state`
  - an `import()` type annotation
- All were fixed:
  - The pending flag is now cleared during render.
  - The probe writes from an effect.
  - `location.state` is cast to `unknown`.
  - The annotation is now a type import.
- Unit, typecheck and lint were then rerun.
- The PR1 44 px touch minimum made the 5-icon dashboard card overflow a 360 px
  phone. This is fixed by L-7.

## ui-craft re-sweep (m360, m390, t768, d1440)

| Signal | Before (after PR1) | After |
| --- | --- | --- |
| Horizontal overflow | None (but the dashboard card was visibly clipped at 360 px) | None; the card fits |
| Ellipsis without full value | 1 | 0 |
| Heading skips / views without one h1 | 0 / 0 | 0 / 0 |
| About height at m390 | ~35,800 px | Not in the 10 tallest pages; the tallest is 1,070 px |
| Hidden horizontal scroller | 1, no cue | 1, with an edge shadow (`scroll-cue-x`) |
| Overlays without a URL change | Tile, picker and Settings dialogs | Only the mobile menu (menus stay unlinked by design) |

Screenshots reviewed:
- Settings Dashboards at 360 px
- the mobile menu at 390 px
- About at 390 px

Evidence is kept outside Git in `.local/2026-12-25-ui-craft-audit/evidence-pr2`.
