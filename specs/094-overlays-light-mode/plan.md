# Implementation Plan: Overlays and Immersive Views in Light Mode (#84)

**Spec**: [spec.md](./spec.md)

## Approach

1. Add a `--scrim-alpha` token (0.42 light, 0.65 dark) and a Tailwind
   `scrim` colour.
2. `lib/scrimStack.ts`: a tiny external store of mounted overlays.
   `useIsTopScrim()` returns true only for the topmost one. Stacked Radix
   dialogs portal as siblings, so React context cannot detect nesting.
3. Dialog, AlertDialog and Sheet overlays use the hook; lower overlays turn
   transparent with a 200 ms colour transition, so the hand-off is a
   crossfade rather than a flash.
4. The fullscreen calendar and fullscreen Sonos backdrops join the same
   stack. The calendar panel becomes opaque, and both drop their full-page
   `backdrop-blur` (cheaper on kiosk hardware).
5. Screensaver: render photos `invisible` until `onLoad`, keep the last
   decoded photo underneath while the next loads, track failed URLs and
   call `goNext()` until all have failed. The crossfade transition now
   genuinely fades from the previous photo.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API, auth or data-path change. |
| LAN boundary | Unchanged. |
| Data | No schema or stored-data change; upgrade gate passed. |
| UI | Light and dark before/after screenshots reviewed; `design-taste` and `emil-design-eng` review recorded. |
| Testing | Scrim-stack test (stack, unstack) and screensaver tests (decode, underlay, failure skip, all-failed). Both fail on the previous code. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
