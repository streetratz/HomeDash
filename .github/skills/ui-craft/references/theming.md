# Theme families (feasibility and plan)

Use when the user wants the app to adopt one or more named looks (a brand,
reference sites, a theme gallery). A **theme family** is more than colours:
typefaces, colour roles, shapes, surfaces, density and component variants.

## 1. Measure readiness

- Token coverage: count token definitions and uses vs raw values
  (`scripts/static-scan.sh`). Rough guide: > 85 % of colours/radii/spacing via
  tokens → themes are token sets + a few variants; < 60 % → tokenise first (its own
  slice).
- Where preferences live (local storage vs account), how light/dark/system is
  resolved, existing accent pickers. Server-stored enums may need a migration.

## 2. Decompose each reference look

For each family record:

| Axis              | Questions                                                               |
| ----------------- | ----------------------------------------------------------------------- |
| Ground & surfaces | Native mode (dark/light), ground colour, surface steps, wells           |
| Colour roles      | Primary signal, attention signal, success, danger, info, borders, focus |
| Type              | Display/text families, weights, tracking, numerals (tabular?), sizes    |
| Shape             | Radius scale, control height, pill vs square, borders vs fills          |
| Surface treatment | Flat, hairline, glass/blur, glow, frames/ticks, shadows                 |
| Density & rhythm  | Spacing scale, row heights                                              |
| Motion            | Easing, durations, signature transitions                                |
| Not transferable  | Marketing-only elements (hero imagery, illustrations, canvases)         |

Write OKLCH/hex values from the source, then **re-check contrast** for every role
pairing in every mode; reference sites often fail AA for small text.

## 3. Map to the app

- Implement as `[data-theme-family=x]` (or provider theme objects) setting the same
  semantic tokens; plus **component variants** only where shape/surface differ
  (button shape, card vs ruled list, tab style, frame decorations).
- Theme never changes layout, information or behaviour (except font metrics).
- Effects (glass, glow, grain, frames) never over primary content (photos, data,
  charts); provide flat fallbacks for `prefers-reduced-transparency`,
  `prefers-reduced-motion`, `forced-colors` and low-end devices.
- Fonts: self-host (licence check; no third-party font CDN for private apps);
  `font-display: swap`, metric-matched fallbacks (`size-adjust`) to avoid layout
  shift; subset.
- Decide with the user: do themes replace or coexist with accent pickers? Does
  each theme have light and dark colourways following the system, or is mode part
  of the theme choice? Is the current look kept as "Classic"?
- Migrate stored preferences to a default without errors.

## 4. Sequence

Layout/IA fixes first, then themes — otherwise every restyled screen is restyled
twice. Ship one family end-to-end (all screens, both modes) before the next.

## 5. Acceptance

- Sweep in every family × mode: zero contrast failures, zero overflow, identical
  geometry snapshots (probe) apart from font metrics.
- No external network requests for theme assets.
- Owner acceptance on real devices.
