# Phase 2: Final Gates ✅

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | One finding, fixed: in `theme-init.js` a storage error also skipped the OS check, so it's now read outside the `try`. Residual: Tailwind `motion-safe:` and `motion-reduce:` variants still follow the OS only. They're used just for the loading spinner (kept on purpose) and one popover. |
| UI review (`design-taste`, `emil-design-eng`) | Done, below. Checked in light and dark. |
| Upgrade gate (Podman) | Migrations 40 → 40; 31 tables preserved; 0 FK violations |
| Lint gate (`pnpm lint`, Node 24) | pass, 0 warnings |

## UI review

| Before | After | Why |
| --- | --- | --- |
| Rain, snow and lightning kept moving under reduced motion | Particles stop; falling rain, snow and flashes are hidden; the sky stays as a still backdrop | Frozen raindrops read as glitches; a still sky keeps the mood |
| Header gradient, glow and underline kept animating | All `header-anim-*` effects hold still | Constant motion in the header is the most visible trigger |
| Pi-hole "Active" ping ring pulsed forever | Ring hidden; the solid dot remains | The ring duplicates the dot |
| Photo Frame paused only on mouse hover | 44 px pause/resume button with a 32 px visible disc, fading in over 150 ms on hover or focus, always shown on touch and while paused | Touch and keyboard users get the same control without clutter on idle tiles |
| No per-device choice | **Reduce motion** switch under Theme, with a hint; disabled and on when the OS already asks | Wall tablets can be calmed without changing the OS |
