# Phase 1: Implementation ✅

| Check | Result |
| --- | --- |
| Frontend unit (`vitest run`) | 695 passed (2 new, 1 updated) |
| E2E (`test:e2e`) | 64 passed, 1 skipped (1 new) |
| `pnpm typecheck && pnpm lint` | pass, 0 warnings |

- `mediaCompact.spec.ts` places 2×6 Spotify and Sonos tiles and checks, in
  light and dark, that the art fits inside the tile and stays square, that
  focusing **Play** leaves the tile unscrolled, and that Enter on the opener
  expands the player.
- Run against the previous widget code it fails (art 1098 px wide in a
  372 px tile); it passes with the fix.
