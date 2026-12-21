# Phase 02 — Final Gates (T006)

**Status**: ✅

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | One significant finding, fixed during development: the first regex applied the `(?![\w-])` look-ahead after `[#`, so hex classes were never flagged, and a later edit unbalanced a group so the whole regex matched nothing. esquery gives no error in either case; the new unit test now guards the shipped rule. No remaining references to the removed `status-*` tokens or the `purple` badge variant outside specs. |
| UI review (`design-taste`, `emil-design-eng`) | See the table below; Spotify and Sonos widget settings captured in light and dark, plus the key pages attached by the new E2E test. |
| Upgrade gate | Passed: migrations 39 → 39, 31 tables, 0 FK violations ([02-upgrade-gate.log](./02-upgrade-gate.log)). |
| Lint gate | `pnpm lint` clean, zero warnings |

## UI review

| Before | After | Why |
| --- | --- | --- |
| Spotify/Sonos settings `text-white/40`, `border-white/10` in a light dialog | `text-muted-foreground`, `border-border`, `bg-muted/40` | Text and the account card were near-invisible in light mode |
| `text-green-400` / `text-red-400` status lines | `text-success-fg` / `text-danger-fg` | 400 shades fail 4.5:1 on light surfaces |
| To-do badges with paired `dark:` palette classes | `bg-<status>/15 text-<status>-fg` | One contrast-tested token pair replaces six hand-tuned classes |
| Amber breakpoint pill, `text-amber-400` | `bg-warning/15 text-warning-fg` | Readable in light mode; matches the Edit Mode pill's shape |
| Purple Google/birthday calendar badges | `outline` badge | Purple was the only untested hue; the type is already in the label |
| `text-white` on app shortcut colour tiles | `text-media-fg` over `bg-media/20` | Same look; now expressed in tokens |
