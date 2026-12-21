# Phase 02 — Final Gates (T006)

**Status**: ✅

| Gate | Result |
| --- | --- |
| Code review (`code-review-standard`) | One finding, fixed: Markdown links without a URL would have received `href=""` and opened the current page in a new tab; `href` is now optional and passed through unchanged. Every `target="_blank"` in `src/components` now goes through `ExternalLink`. |
| UI review (`design-taste`, `emil-design-eng`) | See the table below; hero tiles, Links list, Markdown and Weather captured in light and dark. |
| Upgrade gate | Passed: migrations 39 → 39, 31 tables, 0 FK violations ([02-upgrade-gate.log](./02-upgrade-gate.log)). |
| Lint gate | `pnpm lint` clean, zero warnings |

## UI review

| Before | After | Why |
| --- | --- | --- |
| Light text on every hero background (1.5:1 on white) | Dark text and a light scrim on light backgrounds | Readable on any colour the user picks; drop shadow only for light text |
| List arrow `opacity-0` until hover | Always-visible muted arrow that brightens on hover | Touch users never hover; the cue must be there before the tap |
| Grid with labels hidden named only by `title` | `sr-only` name | Icon-only links need a name |
| UniFi 12 px icon link, no name | 32 px target, "Open <gateway> console" | Discoverable and tappable |
| External icon on internal Settings links | Arrow icon | The icon should promise what the link does |
| `` `code` `` with literal backticks | Muted chip, medium weight | Reads as code, not punctuation |
| 💧 🌧 💨 emoji | Lucide icons, `sr-only` labels | Consistent icon language; screen readers say "Humidity", not "droplet" |
