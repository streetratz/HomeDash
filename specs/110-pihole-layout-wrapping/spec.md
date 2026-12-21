# Feature Specification: Pi-hole Layout and Text Wrapping (#28)

**Feature Branch**: `110-pihole-layout-wrapping`
**Status**: Complete
**Issue**: #28 (epic #59, Accessibility)

## Problem

- **Auto** layout switched panels side by side on the *screen* breakpoint
  (`sm:`), so a narrow tile on a desktop squeezed three panels into one row.
- **Side by Side** never wrapped, so on a phone each panel was about 100 px
  wide.
- Stat labels and values could break onto separate lines; the Load value
  (`1.25 / 0.75 / 0.50`) split mid-row.
- `formatNumber` showed `1000.0K` for counts from 999,950 to 999,999.

## User Stories

1. As a user with a narrow Pi-hole tile, panels stack instead of squeezing.
2. As a user with a wide tile, panels sit side by side and use the space.
3. As any user, each stat's label and value stay on one line.

## Acceptance Scenarios

1. **Auto** puts panels side by side only when the *tile* gives each panel
   about 13 rem (28 rem for two panels, 42 rem for three); otherwise they stack.
2. **Side by Side** keeps panels in a row but wraps one to the next line
   when it would drop below 12 rem. **Stacked** is unchanged.
3. A stat panel at least 26 rem wide shows its rows in two columns.
4. Labels truncate with a tooltip; values never wrap.
5. Counts read `950`, `12.3K`, `1.0M` or `1.2B`, never `1000.0K`.
6. At 360, 390, 768, 1280 and 1920 px, in light and dark, nothing overflows
   horizontally and no row wraps (Playwright `piholeResponsive.spec.ts`).

## Out of Scope

- The compact layout (tiles 200 px or narrower), which already truncates.
- New stats or Pi-hole API changes.
