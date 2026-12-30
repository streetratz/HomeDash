# Adapters: other stacks

Always fix with the system's own primitives and tokens. Check the installed major
version before giving API advice; fetch docs live for exact props. The `ui-stacks`
skill holds the version-correct API rules for Tailwind/Radix/shadcn, Astro and MUI;
this file covers only design pitfalls.

## Tailwind / Radix / shadcn / Headless UI

- Tokens: `tailwind.config.*` theme (v3) or `@theme` in CSS (v4) — don't mix
  guidance across majors. CSS variables (`--…`) often back shadcn themes.
- Grep: arbitrary values `\[[0-9.]+px\]`, raw `#hex` in className, `text-\[1[0-5]px\]`,
  `outline-none` without `focus-visible:ring`, scattered `sm: md: lg: xl:` vs a
  consistent responsive plan.
- Radix: `Dialog.Title` present; `AlertDialog` for destructive; `Tabs` with
  `activationMode` set deliberately; menus/popovers portal and collision-aware.
- Mobile: `min-h-dvh`, `pb-[env(safe-area-inset-bottom)]`, `text-base` (16 px)
  on inputs at small screens, `scroll-mt-*`/`scroll-pb-*` for fixed bars.
- Tables: `@tanstack/react-table` is common; still enforce one wrapper (P4).

## MUI

- Tokens: `createTheme` (palette, typography, spacing, shape, breakpoints,
  components overrides). Raw `sx` colours/px are the consistency smell.
- Defaults: `TextField` 16 px (good); `size="small"` fields drop to 14 px on mobile
  → iOS zoom. Icon buttons small size < 44 px.
- `DataGrid` (MUI X) on phones: check overflow, column visibility model for narrow
  screens.
- `Drawer` (temporary/persistent) for P5/P6; `Dialog fullScreen` on phones for long
  forms.

## Plain CSS / CSS-in-JS / other frameworks (Vue, Svelte, Angular)

- Find the token source (`:root` custom properties, SCSS variables, theme object).
  Measure coverage: count token uses vs raw values (`scripts/static-scan.sh`).
- Angular Material: density and typography configs; `mat-form-field` font size on
  mobile; CDK a11y (`FocusTrap`, `LiveAnnouncer`).
- Vue/Svelte: same rendered checks; look for router-level focus management and
  overlay URL state.

## Astro / server-rendered multi-page apps (MPA)

- Each page is a full navigation: URL state is natural, so check that filters and
  tabs use query strings and that forms post and redirect (PRG) without losing input
  on validation errors.
- Islands: interactive components hydrate late. Probe layout shift on load
  (`probe.mjs` shift) and that controls are not clickable-but-dead before hydration.
- View transitions (`<ViewTransitions />`/`ClientRouter`): focus must move to the new
  page's `h1` or main region, and reduced motion must disable the animation.
- Shared layout components: run the stability probe over sibling pages; MPAs drift
  when each page renders its own header slightly differently.
- Styles: scoped `<style>` blocks per component make raw values easy. Run
  `static-scan.sh` and look for duplicated font sizes and colours across `.astro` files.
- No Playwright in the project: borrow one with `--from` (see SKILL.md).

## Dashboards and widget grids (react-grid-layout, gridstack, etc.)

See pattern P13. Additionally check: widget loading/error states are per widget (one
failing source must not blank the board); auto-refresh does not steal focus or
reset scroll; numbers use `tabular-nums` and units; charts have a text alternative.

## Native-feel web (PWA)

- `viewport-fit=cover` + safe-area insets; no `user-scalable=no`.
- Standalone mode: Back behaviour relies entirely on history — overlays must push
  history (P7).
