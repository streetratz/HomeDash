# Phase 1: Implementation ✅

| Check | Result |
| --- | --- |
| Backend (`pnpm --filter backend test`) | 948 passed (8 new) |
| Frontend unit (`vitest run`) | 693 passed (4 new, WidgetsTab tests rewritten) |
| E2E (`test:e2e`) | 63 passed, 1 skipped (1 new) |
| `pnpm typecheck && pnpm lint` | pass, 0 warnings |

- The re-sync-on-reopen test fails against the previous dialog and passes now.
- `tileConfigLive.spec.ts` saves a title from the gear in light and dark,
  reloads, confirms geometry through the API, and checks the gear is gone in
  edit mode.
