# Implementation Plan: Reduced Motion and Pause Controls (#63)

**Spec**: [spec.md](./spec.md)

## Approach

1. `state/motion.ts` (new): a small store, like the theme store. It
   combines `prefers-reduced-motion` with the device choice
   (`homedash_reduce_motion`) and toggles `reduce-motion` on `<html>`. It
   exposes `useReducedMotion`, `useMotionPreference` and
   `setDeviceReduceMotion`, follows OS and cross-tab changes, and is
   imported from `main.tsx`.
2. `public/theme-init.js`: apply the same class before first paint.
3. CSS: replace the `@media (prefers-reduced-motion)` blocks in `index.css`
   and `header-animations.css` with `:root.reduce-motion` rules, so one
   class drives everything. Add weather and Pi-hole ping rules, and cover
   every `header-anim-*` effect.
4. `MarqueeText`: use `useReducedMotion` instead of a one-off `matchMedia`
   read, so it follows changes.
5. Settings → General: a **Reduce motion** switch under Theme.
6. `PhotoFrameWidget`: separate hover and user pause; add a named button.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only; no endpoint, data or auth change. The pre-paint script stays a file, so the CSP is unchanged. |
| LAN boundary | Unchanged. |
| Data | None (device `localStorage` only). Upgrade gate run against a `main` database. |
| UI | New Settings row and Photo Frame button; reviewed in light and dark. |
| Testing | `state/__tests__/motion.test.tsx` (device switch, live OS change, restore on load). `PhotoFrameWidget.test.tsx` (pause and resume, no button for one photo). E2E: device switch stops header animation. |
| Docs/SemVer | README Photo Frame row and Display section; CHANGELOG `Added`; Main Version patch bump. |

**Result**: PASS.
