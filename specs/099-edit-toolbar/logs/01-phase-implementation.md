# Phase 01 — Implementation (T001–T005)

**Status**: ✅

- `ShellLayout`: Add Widget, Add Container and Apply to Smaller Sizes render
  inline at `xl` (≥ 1280 px) and in a "More edit actions" dropdown below it.
  The title link gets `min-w-0` so its text truncates; the action group is
  `shrink-0`; the "Edit Mode" badge no longer wraps.
- Measured before the fix: header 834 px wide at 820 px, Save clipped. After:
  no overflow at 820, 1024 or 1280 px.
- `tests/e2e/editToolbar.spec.ts`: at 820 px Cancel and Save fit, the header
  does not overflow, and Add Container works from the menu. Fails without the
  fix (Save right edge 833.9 px).
- Opening Add Widget from the menu keeps focus inside the dialog (checked
  with a temporary spec).

## Results

| Suite | Result |
| --- | --- |
| Frontend unit | 657 passed ([01-tests-frontend.log](./01-tests-frontend.log)) |
| E2E | 51 passed, 1 skipped ([01-tests-e2e.log](./01-tests-e2e.log)) |
| Typecheck + lint | Clean ([01-typecheck-lint.log](./01-typecheck-lint.log)) |
| Backend | Not run; no backend change |
