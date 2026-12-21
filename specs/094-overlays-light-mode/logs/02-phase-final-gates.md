# Phase 02 — Final Gates (T006)

**Status**: ✅

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | One significant finding, fixed: the first screensaver draft swapped the underlay out at the same moment the new photo started fading in, so "crossfade" faded from the gradient. Decoded photos are now tracked as latest and previous, and a test covers both transitions. The draft also called `goNext()` inside a state updater (double-skip under StrictMode); moved out. No other issues; overlays unmount through Radix Presence, so the stack cannot leak entries. |
| UI review (`design-taste`, `emil-design-eng`) | See the table below; light and dark before/after screenshots reviewed (stacked picker, fullscreen calendar). |
| Upgrade gate | Passed: migrations 39 → 39, 31 tables, 0 FK violations ([02-upgrade-gate.log](./02-upgrade-gate.log)). |
| Lint gate | `pnpm lint` clean, zero warnings |

## UI review

| Before | After | Why |
| --- | --- | --- |
| Two `bg-black/80` scrims under the widget picker | One theme scrim, painted by the topmost overlay | The page stays legible, so the user keeps their place |
| Same 80% black scrim in both themes | 42% light, 65% dark (`scrim` token) | A light theme should dim, not black out |
| Lower scrim vanishes instantly | `transition-colors 200ms` hand-off | Crossfade instead of a flash when stacking or unstacking |
| Calendar panel `bg-background/90` plus blur | Opaque `bg-background` | Grid lines no longer compete with the dashboard behind |
| Full-page `backdrop-blur` on calendar and Sonos | Removed | Expensive on kiosk GPUs and redundant behind an opaque panel |
| Screensaver broken-image glyph, flash to black between photos | Hidden until decoded; last photo held underneath | No broken display; crossfade really crossfades |
