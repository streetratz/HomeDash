# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Changes

- Settings labels and helper text: `text-muted-foreground/70`, `/50` and
  `text-foreground/70` → `text-muted-foreground`. Empty-state icons stay
  dimmed but are now `aria-hidden`.
- Status colours: `green-500` / `red-500` / yellow shades → `success-fg`,
  `danger-fg`, `warning-fg`; warning panels use `bg-warning/10`–`/15` with
  `border-warning/40`; status dots use the `-fg` tokens; the Spotify connect
  button uses `bg-success text-success-on` with a darkening hover.
- Light-mode `--success-fg`, `--warning-fg`, `--danger-fg`, `--info-fg`
  darkened so each reaches 4.5:1 on a 15% tint of its fill.
- `navItemState.ts` shared by `SettingsNav` and `SettingsSubNav`: semibold
  current item with a 2 px primary leading bar.
- Selected screensaver source count no longer forces muted text.

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit (`npx vitest run`) | 510 passed ([log](./01-tests-frontend.log)) |
| E2E (`pnpm --filter frontend test:e2e`) | 47 passed, 1 skipped ([log](./01-tests-e2e.log)) |
| Typecheck + lint | clean ([log](./01-typecheck-lint.log)) |

New tests: tinted-panel contrast for every status token in both themes
(`themeTokens.test.ts`; light mode failed at 3.7–4.5:1 before the token
change) and `settingsContrast.test.ts`, which rejects raw status palette
colours and opacity-dimmed readable text in `components/settings`.
