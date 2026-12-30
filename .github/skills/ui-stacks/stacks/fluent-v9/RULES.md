# Fluent UI React v9

Grounds an agent to write **correct, current** Fluent UI **v9** code without copying
prop tables that go stale. The rule of this file: **durable judgment lives here;
volatile facts (exact props, new components) are fetched live.** Never hardcode a
component's prop list into this file.

## How to use this file
1. Apply the **durable rules** below — these define correct v9 and rarely change.
2. **Pin to the installed version.** If the repo has it, read
   `node_modules/@fluentui/react-components/package.json` → `version` so you know which
   v9.x you are targeting. State it.
3. For any **exact prop signature, new component, or recent API**, do a **live lookup**
   (see "Staying current"). Do not invent props.
4. Before finishing, run the **review checklist**.

---

## Durable rules (the part that doesn't go stale)

### Packages — use these, ban the rest
- ✅ **`@fluentui/react-components`** — the v9 component library. This is "Fluent UI v9".
- ✅ **`@fluentui/react-icons`** — icons (e.g. `import { Add24Regular } from '@fluentui/react-icons'`).
- 🚫 **`@fluentui/react`** — this is **v8** (legacy, different API: `Stack`, `mergeStyles`,
  `initializeIcons`, `PrimaryButton`). Do **not** mix it into new v9 code.
- 🚫 **`@fluentui/react-northstar`** — **EOL July 2025**. Never use.
- 🚫 `office-ui-fabric-react` — old name for v8. Never use.

> Quick tell: v9 imports come from `@fluentui/react-components` and use `<Button appearance="primary">`.
> v8 uses `<PrimaryButton>` from `@fluentui/react`. If you see `PrimaryButton`, `Stack`,
> `initializeIcons`, or `mergeStyles`, you are in v8 — stop and convert.

### App must be wrapped in a provider
```tsx
import { FluentProvider, webLightTheme } from '@fluentui/react-components';

<FluentProvider theme={webLightTheme}>
  <App />
</FluentProvider>
```
Themes: `webLightTheme`, `webDarkTheme`, `teamsLightTheme`, `teamsDarkTheme`,
`teamsHighContrastTheme`. Dark mode = swap the `theme` prop. Custom brand themes use
`createLightTheme`/`createDarkTheme` from a `BrandVariants` ramp.

### Styling — Griffel, not inline styles
- Style with **`makeStyles`** (returns a hook) + **`mergeClasses`** to combine.
- **Always use design `tokens`** for color/spacing/radii/typography — never raw hex,
  never magic pixel colors.
```tsx
import { makeStyles, tokens, mergeClasses } from '@fluentui/react-components';

const useStyles = makeStyles({
  card: {
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    padding: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusMedium,
  },
});

function Card() {
  const styles = useStyles();
  return <div className={styles.card} />;
}
```
- Shorthands (border, padding, margin, etc.): older v9 needed `shorthands.*`; current v9
  accepts standard CSS shorthand in `makeStyles`. If targeting an older pinned version and
  the build complains, import `shorthands` from `@fluentui/react-components`. **Verify
  against the installed version** rather than assuming.

### Component conventions
- Buttons: `<Button appearance="primary|secondary|outline|subtle|transparent">`.
- Most interactive components are **controlled** via `value`/`selectedOptions` +
  `onChange`/`onOptionSelect`; check the live doc for the exact handler name.
- Composition components (`Menu`, `Dialog`, `Popover`, `Accordion`, `Combobox`) use a
  Trigger + surface sub-component pattern. Confirm sub-component names in live docs.
- Icons are sized/styled components: `<Add24Regular />`; bundle-size matters, import only
  what you use.

### Accessibility
Fluent v9 is accessible by default — don't fight it. Use `<Label>` bound to inputs, keep
`FluentProvider` at the root (it provides theme + portal context), and prefer built-in
components over hand-rolled ARIA.

---

## Staying current (how upstream updates are handled)

This skill ships **pointers, not snapshots**. When you need a fact that can change between
releases, fetch it:

1. **Official docs (preferred):** `https://react.fluentui.dev` — Storybook docs per
   component. See `INDEX.md` for the URL map. Pattern:
   `https://react.fluentui.dev/?path=/docs/components-<name>--docs`.
2. **`microsoft-docs` MCP** (if configured): query Microsoft Learn for Fluent UI React.
   This is first-party and always current.
3. **The installed source of truth:** the repo's own
   `node_modules/@fluentui/react-components` — types in `dist/*.d.ts` are the *exact* API
   for the version in use. When docs and installed version disagree, the installed version
   wins for that repo.
4. **Icons:** `@fluentui/react-icons` names (for example `Add24Regular`) are listed in the
   icons catalog (`https://storybooks.fluentui.dev/react/?path=/docs/icons-catalog--docs`)
   and in the upstream `icons_regular.md` / `icons_filled.md` lists
   (`github.com/microsoft/fluentui-system-icons`). Never guess an icon name; check the
   catalog or the installed package's types.
5. **Repo for behavior/issues:** `github.com/microsoft/fluentui` (deepwiki MCP works well
   here).

If a component is **not** in `INDEX.md`, that means the index is stale, **not** that
the component doesn't exist — fall back to a live search. Never refuse a real component
just because it's missing from the local index.

### Refreshing the local index
Run `./refresh.sh fluent-v9` (in the `ui-stacks` skill folder) to re-pull the current component list from the
docs Storybook index and diff it against `INDEX.md`. It reports **added** / **removed**
entries so you can update the map and bump this stack's `verified` date in the `ui-stacks` SKILL.md. The index is convenience;
correctness always comes from live lookup.

---

## Review checklist (before finishing Fluent v9 work)
- [ ] All imports from `@fluentui/react-components` / `@fluentui/react-icons` — **no** v8 (`@fluentui/react`) or Northstar.
- [ ] App (or test render) wrapped in `<FluentProvider theme={...}>`.
- [ ] No inline hex/spacing — colors, spacing, radii come from `tokens`.
- [ ] Styling via `makeStyles` + `mergeClasses`, not `style={{...}}` for themed values.
- [ ] Controlled-component handlers match the **live doc** for the pinned version (not guessed).
- [ ] Stated which `@fluentui/react-components` version this targets.
- [ ] Dark mode considered (theme swap), not hardcoded light colors.
