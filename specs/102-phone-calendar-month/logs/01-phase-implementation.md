# Phase 01 — Implementation ✅

- `FullScreenCalendar.tsx`: two-row phone header; `DayDots` (decorative,
  `sm:hidden`); chips and collection names from 640 px; source badge uses
  `text-muted-foreground` with a colour dot; shared `DEFAULT_COLOR`.
- Unit test "shows phone day dots and keeps custom source colours off text
  (#88)" and mobile E2E `calendarMonth.mobile.spec.ts`; both fail on the
  previous code.

| Check | Result |
| --- | --- |
| Frontend unit (`vitest run`) | 663 passed |
| E2E (`test:e2e`) | 54 passed, 1 skipped |
| `pnpm typecheck && pnpm lint` | Pass, 0 warnings |
