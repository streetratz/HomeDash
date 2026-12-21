# Implementation Plan: Minimum Text and Target Sizes (#64)

**Spec**: [spec.md](./spec.md)

## Approach

1. Replace every `text-[0px]`–`text-[11px]` class in `frontend/src` with
   `text-xs` (151 occurrences in 43 files), and drop the now-redundant
   `sm:text-xs` in `SonosRightPanel`.
2. ESLint: add a tiny-text selector (px below 12, rem below 0.75) to the
   existing theme guard-rail `no-restricted-syntax` block, so the rule
   still has a single configuration.
3. `index.css`: add a `.touch-target` utility (24 px minimum, 44 px on
   coarse pointers).
4. Apply it to Pi-hole, Docker, calendar Sync and Sonos group buttons. Add
   names and let the Pi-hole trays wrap.
5. Check the dense widgets in light and dark on desktop and phone.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | Frontend only; no endpoint, data or auth change. |
| LAN boundary | Unchanged. |
| Data | None. Upgrade gate run against a `main` database. |
| UI | Text and target sizes only; reviewed in light and dark, desktop and phone. |
| Testing | `piholeTargets.test.tsx` (named Cancel, touch targets, cancel closes the tray). Lint rule probed with failing and passing samples. Full unit and E2E suites. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
