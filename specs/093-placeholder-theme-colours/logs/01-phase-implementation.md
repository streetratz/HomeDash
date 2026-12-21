# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Changes

| Area | Change |
| --- | --- |
| Backend validation | `ThemeColorSchema` = hex or `token:` + one of `foreground`, `muted-foreground`, `border`, `border-strong`, `primary`, `card`, `muted`, `success`, `warning`, `danger`, `info`. Applied to placeholder create, update, layout and import; the import `backgroundColor` is no longer free text. |
| Resolver | `frontend/src/lib/themeColor.ts`: tokens resolve to `hsl(var(--x))`, alpha uses `color-mix`, unknown values fall back to a theme token, and pure white borders adapt to `foreground`. |
| Picker | Optional "Follows theme" swatch row; the hex input is empty while a token is selected. |
| Dialog | Border tokens: Contrast, Strong border, Border, Primary, Info, Success, Warning, Danger. Background tokens: Card (= default), Muted, Primary, Info, Success, Warning, Danger. The preview pill now matches the real pill instead of white text on the border colour; the header tint uses the resolver instead of `${hex}33`, which was invalid for 3-digit hex. |
| Rendering | `PlaceholderWidget` and the edit grid resolve border and background. |
| CSS | Dead `background-color` removed from `.light-card-readability`, because the inline style always won. |

Computed borders in the Playwright check (legacy white, `token:border-strong`,
`#3b82f6`):

- light: `rgb(9, 9, 11)`, `rgb(138, 138, 147)`, `rgb(59, 130, 246)`
- dark: `rgb(250, 250, 250)`, `rgb(113, 113, 122)`, `rgb(59, 130, 246)`

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit | 597 passed ([log](./01-tests-frontend.log)) |
| Backend | 938 passed ([log](./01-tests-backend.log)) |
| E2E | 47 passed, 1 skipped ([log](./01-tests-e2e.log)) |
| Typecheck + lint | clean ([log](./01-typecheck-lint.log)) |
