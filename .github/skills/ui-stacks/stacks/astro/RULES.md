# Astro

Durable rules for Astro sites: server-first `.astro` components, islands for
interactivity, content collections and built-in assets. Astro releases a major
version roughly every year and removes deprecated APIs each time, so pinning the
version matters more here than for most stacks.

## How to use this file

1. **Pin the version.** Read `astro` in `package.json` (or the installed
   `node_modules/astro/package.json`) and state the major. Then open the official
   upgrade guide for that major (`INDEX.md` → "Astro upgrade guides") and check that
   nothing you plan to use was removed or renamed.
2. Note the integrations in `astro.config.*` (UI frameworks, Tailwind, MDX, sitemap,
   adapter). They decide which component syntax and styling rules apply. If a UI
   framework island uses Tailwind, also read `stacks/tailwind-radix/RULES.md`.
3. Apply the durable rules, look up anything exact live, then run the checklist.

---

## Durable rules

### Server first, islands on purpose

- `.astro` components render on the server (or at build time) and ship **no
  JavaScript** by default. Keep it that way for static content.
- Interactivity goes in framework components (React, Svelte, Vue, Solid…) rendered
  as islands with a `client:*` directive. Pick the cheapest one that works:
  - `client:visible` or `client:idle` for most widgets;
  - `client:load` only for things needed immediately on load;
  - `client:media` for widgets that only exist at some widths;
  - `client:only="<framework>"` only when it can't render on the server.
- A framework component with no `client:*` directive renders as static HTML. Missing
  interactivity is usually a missing directive.
- Props passed to islands must be serialisable. Functions can't cross the boundary.
- For small behaviour (a menu toggle, copy button), a `<script>` in the `.astro`
  component is lighter than a framework island.

### Content

- Use content collections with a schema for structured content (posts, pages,
  products). Define them in the content config file for the pinned major, with a
  loader, and query them with `getCollection()` / `getEntry()`.
- Older patterns such as `Astro.glob()` and legacy (non-loader) collections have been
  removed in recent majors. Check the upgrade guide before copying old examples.
- Validate frontmatter with the schema instead of defensive checks in templates.

### Assets and performance

- Use `astro:assets` (`<Image />`, `<Picture />`) for local images: it sizes,
  converts and sets width/height (no layout shift). Remote images need allowed domains
  in the config.
- Put images that should be processed in `src/`; `public/` is served as-is.
- Fonts, third-party scripts and analytics: load them once in the layout, and defer
  or partytown-style offload where the repo already does.

### Routing, layouts and transitions

- File-based routes in `src/pages/`. Shared chrome lives in layouts, not copied per page.
- Dynamic routes use `getStaticPaths()` for static output. With an adapter and
  on-demand rendering, check which pages opt in or out of prerendering.
- View transitions use the `<ClientRouter />` component from `astro:transitions` in
  recent majors (it replaced `<ViewTransitions />`). Scripts that must re-run after a
  client-side navigation need the `astro:page-load` event, not `DOMContentLoaded`.

### Styling

- `<style>` in a `.astro` file is scoped to that component. Use `is:global` or a
  global stylesheet only for real globals.
- Tokens as CSS custom properties in one global file, consumed everywhere.
- Don't mix several styling systems on one page without a reason.

### Accessibility

- Layouts set `<html lang>`, a unique `<title>` per page and one `<h1>`.
- Client-side navigation (`ClientRouter`) must move focus and announce the new page;
  verify it rather than assuming.
- Every `<Image />` needs `alt` (empty only for decorative images).

---

## Staying current

1. **Official docs:** `docs.astro.build`. `INDEX.md` maps the reference pages,
   guides and per-major upgrade guides.
2. **Installed types:** `node_modules/astro` types are the exact API for this repo;
   they win over docs written for another major.
3. **Integrations:** each `@astrojs/*` integration has its own docs page and version;
   pin it as well.

If something isn't in `INDEX.md`, the index is stale. Look it up live. Refresh with
`./refresh.sh astro` from the `ui-stacks` folder.

---

## Review checklist (Astro)

- [ ] Stated the Astro major and checked its upgrade guide for removed APIs.
- [ ] Static content stays in `.astro` with no client JavaScript.
- [ ] Each island has the cheapest `client:*` directive that works; props serialisable.
- [ ] Content comes from typed collections, not ad-hoc file reads.
- [ ] Local images use `astro:assets` with `alt` and intrinsic size.
- [ ] Transitions use `ClientRouter`; scripts re-run on `astro:page-load`.
- [ ] Scoped styles by default; tokens in one global file.
- [ ] Unique `<title>`, one `<h1>`, `lang` set; focus handled on client navigation.
