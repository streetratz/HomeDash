# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Changes

| Area | Change |
| --- | --- |
| Lint rule | `eslint.config.mjs`: `no-restricted-syntax` (error) on `frontend/src` strings and template literals for raw palette, `white`/`black`, retired `status-*` and hex colour classes. Tests, `sonos-theme.ts` and `ScreensaverOverlay.tsx` are excluded. |
| Config forms | `SpotifyConfigForm`, `SonosWidgetConfig` and `ConnectionPicker` use `border`, `muted`, `foreground` and status tokens instead of `white/xx` and palette shades. |
| Small sites | To-do priority and due badges, System Status dots, the breakpoint pill, the dashboard import warning, the edit-grid cells and the calendar source chip use tokens. |
| Media surfaces | App shortcut tiles on a custom colour, photo captions and the `media` slider use `media`/`media-fg`. |
| Legacy tokens | About 60 `status-*` classes in 29 files move to `success`/`warning`/`danger`/`info`; the `--status-*` variables, Tailwind colours and the `purple` badge variant are removed. |

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit | 629 passed ([01-tests-frontend.log](./01-tests-frontend.log)) |
| E2E | 49 passed, 1 skipped ([01-tests-e2e.log](./01-tests-e2e.log)) |
| Typecheck and lint | Clean ([01-typecheck-lint.log](./01-typecheck-lint.log)) |

New tests:

- `tests/unit/themeColourLint.test.ts` runs the shipped rule through ESLint's
  `Linter`: 7 raw-colour cases are flagged and 3 token or look-alike cases
  are not. It failed against an intermediate draft whose regex was invalid
  and silently matched nothing.
- `tests/unit/themeTokens.test.ts` adds the 20% status tint.
- `tests/e2e/themeContrast.spec.ts` covers the dashboard, Settings and login
  in both schemes. It was verified to report offenders when the threshold
  was temporarily raised.

Backend unchanged.
