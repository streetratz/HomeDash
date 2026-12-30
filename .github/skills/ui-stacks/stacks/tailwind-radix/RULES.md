# Tailwind CSS + Radix + shadcn/ui

Durable rules for utility-first styling with Tailwind, headless behaviour from Radix
Primitives (or Headless UI), and shadcn/ui as copied-in components. Exact class names,
props and new components are looked up live; this file holds the judgement.

## How to use this file

1. **Pin the versions.** Read `package.json` (or the installed
   `node_modules/<pkg>/package.json`) for `tailwindcss`, `radix-ui` / `@radix-ui/react-*`,
   `tailwind-merge` and `class-variance-authority`. State them. Tailwind v3 and v4 are
   configured differently, so never mix their syntax.
2. If `components.json` exists, the repo uses shadcn/ui. Read it for the style, the
   aliases (`@/components/ui`, `@/lib/utils`) and the CSS file that holds the tokens.
3. Apply the durable rules below, look up anything exact live, then run the review
   checklist.

---

## Durable rules

### Tailwind: know the major version

| | v3 | v4 |
|---|---|---|
| Entry CSS | `@tailwind base; @tailwind components; @tailwind utilities;` | `@import "tailwindcss";` |
| Theme | `tailwind.config.{js,ts}` → `theme.extend` | `@theme { --color-*: …; }` in CSS |
| Build | PostCSS plugin | `@tailwindcss/vite` or `@tailwindcss/postcss` |
| JS config | Normal | Only via `@config`; prefer CSS-first |

- Several utilities were renamed between v3 and v4, and some defaults changed (border
  colour, ring width, placeholder colour). Check the official upgrade guide before
  copying a class from a v3 example into a v4 repo, or the reverse.
- Don't hand-edit both a `tailwind.config` theme and an `@theme` block for the same
  tokens.

### Tokens, not literals

- Colours, radii, fonts and shadows come from the theme (CSS variables in v4 `@theme`,
  or `theme.extend` in v3, usually pointing at CSS variables for light/dark).
- Arbitrary values (`bg-[#1a2b3c]`, `p-[13px]`) are a smell. Allow them only for a
  genuine one-off, and never for a colour that belongs in the palette.
- Dark mode uses one strategy across the repo (`class` / `selector` or `media`). Check
  which before adding `dark:` variants.

### Composing classes

- Merge conditional classes with the repo's `cn()` helper (`clsx` + `tailwind-merge`),
  so a later class wins over a conflicting earlier one. Don't concatenate strings.
- Variants belong in `cva()` (class-variance-authority) or the repo's equivalent, not
  in ternaries scattered across call sites.
- Never build class names dynamically (`` `text-${color}-500` ``): Tailwind's scanner
  only sees complete class strings. Map to full class names instead.
- Prefer components over `@apply`. Use `@apply` sparingly, in the base layer, for
  things that can't be a component (for example prose defaults).

### shadcn/ui

- shadcn components are **source code copied into the repo**, not a dependency. Add or
  update them with the CLI (`npx shadcn@latest add <name>`), then review the diff.
  Local edits are allowed but make future updates harder; keep them small and noted.
- Import from the repo alias (for example `@/components/ui/button`), never from a
  `shadcn` package.
- Theme through the CSS variables the generated CSS defines (`--background`,
  `--primary` and so on), not by editing every component.

### Radix Primitives

- Radix supplies behaviour and accessibility, with no styles. Style it with Tailwind
  using its `data-state`, `data-side`, `data-disabled` and similar attributes
  (`data-[state=open]:…`).
- Packages are either the single `radix-ui` package or individual `@radix-ui/react-*`
  packages. Use whichever the repo already uses; don't mix both for the same primitive.
- Dialogs and alert dialogs need a `Title` (visually hidden if necessary) and should
  have a `Description`, or Radix warns and screen readers announce nothing useful.
- Use `asChild` to put behaviour on your own element instead of nesting a button
  inside a button. The child must forward refs and spread props.
- Overlays render in a `Portal`. Make sure the portal container inherits the theme
  class (dark mode) and that z-index comes from the token scale.
- Headless UI is the equivalent for some repos. Same rules: behaviour from the
  library, styles from Tailwind, never re-implement focus traps by hand.

### Accessibility

- Radix and Headless UI handle roles, focus traps and Esc. Don't override them with
  custom key handlers.
- Keep visible focus: use `focus-visible:` ring utilities, and never `outline-none`
  without a replacement ring.
- Icon-only buttons need an `aria-label` or visually hidden text (`sr-only`).

---

## Staying current

1. **Official docs:** `tailwindcss.com/docs`, `radix-ui.com/primitives/docs`,
   `ui.shadcn.com/docs`. `INDEX.md` maps entries to URLs.
2. **Installed types:** `node_modules/@radix-ui/*/dist/*.d.ts` and the shadcn source
   in the repo are the exact API for this project. When docs and installed code
   disagree, the installed version wins.
3. **Upgrade guides** (Tailwind v3 → v4) before mixing syntax.

If something isn't in `INDEX.md`, the index is stale. Look it up live. Refresh with
`./refresh.sh tailwind-radix` from the `ui-stacks` folder.

---

## Review checklist (Tailwind / Radix / shadcn)

- [ ] Stated the Tailwind major and used only that version's syntax.
- [ ] No raw hex or one-off pixel values where a theme token exists.
- [ ] Classes merged with `cn()` / `tailwind-merge`; no dynamically built class names.
- [ ] Variants in `cva()` (or the repo's pattern), not inline ternaries.
- [ ] shadcn components added with the CLI and imported from the repo alias.
- [ ] Radix dialogs have a `Title`; `asChild` children forward refs.
- [ ] Portalled overlays get the theme class and a token z-index.
- [ ] Visible `focus-visible` ring on every interactive element; icon buttons named.
- [ ] Dark mode checked with the repo's strategy.
