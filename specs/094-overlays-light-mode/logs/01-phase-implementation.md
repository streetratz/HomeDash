# Phase 01 — Implementation (T001–T005)

**Status**: ✅

## Changes

| Area | Change |
| --- | --- |
| Tokens | `--scrim-alpha` (0.42 light, 0.65 dark) and the Tailwind `scrim` colour. |
| Scrim stack | `frontend/src/lib/scrimStack.ts`: `useIsTopScrim()` registers each mounted overlay; only the topmost paints `bg-scrim`, lower ones go `bg-transparent` with a 200 ms colour transition. |
| Radix overlays | `dialog.tsx`, `alert-dialog.tsx` and `sheet.tsx` drop `bg-black/80` and use the stack. |
| Fullscreen calendar | Backdrop joins the stack; the panel is opaque `bg-background`; both full-page blurs are removed. |
| Fullscreen Sonos | Backdrop joins the stack (was `bg-media/40` plus blur); the dark panel is documented as an immersive surface. |
| Screensaver | Photos stay `invisible` until `onLoad`; the last decoded photo stays underneath while the next loads, and remains under the incoming photo for the crossfade transition; failed photos are dropped and skipped with `goNext()` until all have failed. Replaces the old `prevUrl` effect, which never actually showed the previous photo. |

## Tests

| Suite | Result |
| --- | --- |
| Frontend unit | 603 passed ([01-tests-frontend.log](./01-tests-frontend.log)) |
| E2E | 47 passed, 1 skipped ([01-tests-e2e.log](./01-tests-e2e.log)) |
| Typecheck and lint | Clean ([01-typecheck-lint.log](./01-typecheck-lint.log)) |

New tests: `components/ui/__tests__/scrimStack.test.tsx` (sibling dialogs
paint one scrim; closing the top restores the lower one) and
`components/__tests__/ScreensaverOverlay.test.tsx` (hidden until decoded,
underlay for crossfade and Ken Burns, failure skip, all-failed stop). Both
fail against the previous code. Backend unchanged.
