# Phase 01 — Implementation (T001–T005)

**Status**: ✅

- `gridFit`: `phoneOrder` (saved `xxs` order when complete and valid, else
  lg reading order), `stackPhoneLayout` and `moveInOrder`, with unit tests.
- `DashboardGrid`: the stacked phone view renders in `phoneOrder`; editing at
  ≤ 480 px renders `PhoneEditList` instead of the canvas.
- `PhoneEditList`: ordered list of cards (colour stripe, name, widget count,
  public count) with Move up/down, Configure and Delete (40 px targets,
  names include the container). Focus stays on the moved card, handing over
  to the other arrow at either end; a polite status announces the position.
- `useEditMode`: `setPhoneOrder` rewrites only `xxs` for every draft;
  `addPlaceholder` appends to an existing phone order.
- E2E: `phoneEditing.mobile.spec.ts` (iPhone 13) reorders, checks focus and
  the announcement, saves, checks the phone view order and that lg positions
  are unchanged through the API. It failed without the change (no list).
- Existing flaky test fixed: `calendarAgendaResponsive.spec.ts` at 1920 px
  failed on `main` as well (3 of 5 runs) because fit-mode tiles render rows
  at 35.99998 px against a `>= 36` check. It now allows sub-pixel rounding
  (`>= 35.5`) and passed 5/5.

## Results

| Suite | Result |
| --- | --- |
| Frontend unit | 662 passed ([01-tests-frontend.log](./01-tests-frontend.log)) |
| E2E | 53 passed, 1 skipped ([01-tests-e2e.log](./01-tests-e2e.log)) |
| Typecheck + lint | Clean ([01-typecheck-lint.log](./01-typecheck-lint.log)) |
| Backend | Not run; no backend change (`xxs` layouts were already accepted) |
