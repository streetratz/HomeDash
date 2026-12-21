# Phase 1: Implementation ✅

| Check | Result |
| --- | --- |
| Frontend unit (`vitest run`) | 688 passed |
| E2E (`test:e2e`) | 57 passed, 1 skipped |
| `pnpm typecheck && pnpm lint` | pass, 0 warnings |

New tests:
- `state/__tests__/motion.test.tsx` (3): the device switch sets and clears
  the class and storage; a live OS change applies with the switch off; a
  saved choice is restored on load.
- `PhotoFrameWidget.test.tsx` (2): pause and resume from the named button;
  no button for a single photo.
- `auroraEffects.spec.ts`: the device switch stops header animation without
  an OS setting, and turning it off removes the class.

The weather rules ship in the lazy `WeatherWidget` CSS chunk; checked in the
built output.
