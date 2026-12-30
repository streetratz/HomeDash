# MUI (Material UI)

Durable rules for Material UI (`@mui/material`) and its theme system. Exact props and
new components are looked up live. MUI renames and removes APIs at each major, so the
pinned version decides which examples are valid.

## How to use this file

1. **Pin the version.** Read `@mui/material` in `package.json` (or
   `node_modules/@mui/material/package.json`) and state the major. Majors in use
   recently: v5, v6, v7 and v9 (there is no v8). Open the upgrade guide for each major
   between an example's version and yours before copying it.
2. Note related packages and their versions: `@mui/icons-material`, `@mui/lab`, and
   MUI X (`@mui/x-data-grid`, `@mui/x-date-pickers`…). MUI X has its own versions and
   licence tiers.
3. Apply the durable rules, look up anything exact live, then run the checklist.

---

## Durable rules

### Packages: use these, ban the rest

- ✅ `@mui/material`, `@mui/icons-material`, `@mui/system`, `@mui/lab` (lab is for
  incubating components; check whether a component has graduated to `@mui/material`).
- 🚫 `@material-ui/*` is v4 and earlier. Never use it in new code.
- 🚫 `@mui/styles` (JSS, `makeStyles` / `withStyles`) is legacy. Use `sx` or `styled`.
- MUI X: the free (MIT) packages are fine. **Pro and Premium features need a paid
  licence key.** Don't add a `-pro` / `-premium` import, or a feature that needs one,
  without confirming the repo has a licence.

### Theme first

- Wrap the app in `ThemeProvider` with a theme from `createTheme()`, and add
  `CssBaseline` once.
- Colours, typography, spacing, breakpoints and shape come from the theme
  (`theme.palette.*`, `theme.spacing()`, `theme.breakpoints.*`). No raw hex or pixel
  values in components where a theme value exists.
- Light/dark: use the theme's colour schemes (and CSS variables mode where the repo
  enables it) instead of two hand-maintained themes.
- Component-wide changes go in the theme's `components` overrides (`defaultProps`,
  `styleOverrides`, `variants`), not in copies of the same `sx` across files.

### Styling

- `sx` for one-off, theme-aware styles on a single instance.
- `styled()` for a reusable styled component.
- Avoid inline `style={{…}}` for themed values, and avoid global CSS that targets
  generated `Mui*` class names unless it's in the theme overrides.
- Customise inner parts with `slots` / `slotProps`. The older `components` /
  `componentsProps` and per-part props (for example `TransitionComponent`,
  `PaperProps`) have been deprecated and then removed across recent majors.

### Layout

- `Grid` changed meaning between majors: v7 renamed the old `Grid` to `GridLegacy`
  and moved `Grid2` to `Grid`; v9 removed `GridLegacy`. Use the API for the pinned
  major (`size` prop on the current `Grid`).
- `Stack` for one-dimensional layout; `Box` as the generic themed container.
- Use theme breakpoints in `sx` (`{ xs: …, md: … }`) rather than ad-hoc media queries.

### Imports and bundles

- Named imports from the package root are fine with modern bundlers. Icons are the
  exception in dev builds: import `@mui/icons-material/<Name>` paths if the repo shows
  slow dev startup.

### Accessibility

- MUI components are accessible when used as documented. Keep `label` on inputs (via
  `TextField` or `FormControl` + `InputLabel`), `aria-label` on `IconButton`, and a
  title on dialogs (`DialogTitle`).
- Don't disable the focus ripple / focus-visible styles without a visible replacement.

---

## Staying current

1. **Official docs:** `mui.com/material-ui`. `INDEX.md` maps components to their
   Markdown docs pages; the site also publishes `llms.txt`.
2. **Installed types:** `node_modules/@mui/material/**/*.d.ts` are the exact API for
   this repo; they win over docs for another major.
3. **Migration guides** and codemods (`npx @mui/codemod`) for any major jump.

If a component isn't in `INDEX.md`, the index is stale. Look it up live. Refresh with
`./refresh.sh mui` from the `ui-stacks` folder.

---

## Review checklist (MUI)

- [ ] Stated the `@mui/material` major; examples checked against its migration guide.
- [ ] No `@material-ui/*` or `@mui/styles` in new code.
- [ ] No MUI X Pro/Premium features without a confirmed licence.
- [ ] App wrapped in `ThemeProvider` + `CssBaseline`; values come from the theme.
- [ ] Repeated styling lives in theme `components` overrides.
- [ ] `slots` / `slotProps` used instead of removed per-part props.
- [ ] `Grid` API matches the pinned major.
- [ ] Inputs labelled, icon buttons named, dialogs titled, focus visible.
