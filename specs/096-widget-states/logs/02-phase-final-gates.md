# Phase 02 — Final Gates (T006)

**Status**: ✅

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | One significant finding, fixed: To-do Retry used the combined `isFetching` of every list, so it read "Retrying…" and stayed disabled while an unrelated list was still loading; it now tracks and refetches only failed lists. Check order verified in every widget (not set up → error without data → loading → empty); no remaining references to `WidgetErrorState`. |
| UI review (`design-taste`, `emil-design-eng`) | See the table below; error and not-set-up states captured in light and dark. |
| Upgrade gate | Passed: migrations 39 → 39, 31 tables, 0 FK violations ([02-upgrade-gate.log](./02-upgrade-gate.log)). |
| Lint gate | `pnpm lint` clean, zero warnings |

## UI review

| Before | After | Why |
| --- | --- | --- |
| "Failed to …", "… unavailable", "Configure … in Settings" | "Couldn’t load X", "No X set up" + where to fix it | One voice; the detail line tells the user what to do next |
| Error text in `text-danger-fg`, no action | Warning icon, muted message, Retry button | A transient upstream failure is not a red alarm, and it is recoverable |
| `h-8 w-8 opacity-40` icons, `h-6` spinners, pulsing text | One `h-5 w-5` icon per state; spinner only with `motion-safe` | Consistent hierarchy; no motion for reduced-motion users |
| Spotify green pill, Sonos accent pill as setup CTAs | Shared outline button linking to Settings → Integrations | Brand colour stays in the player, not in setup chrome |
| Custom retry buttons with three different styles | One button: `min-h-8`, focus ring, `active:scale-[0.97]` | Same press feedback everywhere |
| Pi-hole/UniFi blank tile with no data | Empty state with an icon and message | A blank tile reads as broken |

Skeleton loaders (Calendar, Docker, Spotify, Stocks, Sonos artwork) are kept;
they preview the layout and avoid a jump when data arrives.
