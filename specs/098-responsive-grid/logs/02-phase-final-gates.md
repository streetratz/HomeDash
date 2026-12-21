# Phase 02 — Final Gates (T006)

**Status**: ✅

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | One finding, fixed before review closed: "Apply to Smaller Sizes" saves `lg` coordinates unchanged, which would overflow `md`/`sm` once those layouts render. Saved layouts are now used only when they fit their columns. The public view carries `layoutMode` (presentation only); a missing value falls back to `fit`. |
| UI review (`design-taste`, `emil-design-eng`) | See the table below; 820, 1024, 1440 and 1920 px, fixed mode, edit mode and the dialog captured in light and dark. |
| Upgrade gate | Passed: migrations 39 → 40, 31 tables, 0 FK violations ([02-upgrade-gate.log](./02-upgrade-gate.log)). |
| Lint gate | `pnpm lint` clean, zero warnings |

## UI review

| Before | After | Why |
| --- | --- | --- |
| 12-column dashboard scrolls sideways below 2316 px | Tiles shrink to 147 px at 1920; `md` layout at 1440; `sm` at 1024 and 820 | Content should fit the screen; sideways scrolling hides tiles |
| Edit mode on a 2316 px canvas at 1440 | 12 columns at 107 px, overlay matching | Dragging while scrolling is error-prone |
| One fixed behaviour for every screen | "Fit to screen" default, "Fixed canvas (wall display)" opt-in with a one-line explanation | Wall displays keep pixel-exact layouts; everyone else gets the sensible default |
| Fixed canvas scrolled the page | Scrolls inside the grid only | Header stays put |
| — | Leftover space stays on the right | Grid stays aligned with the header logo; centring would shift layouts that already fit |
