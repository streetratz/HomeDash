# Changelog

## 1.0.0

- New skill: one entry point for component-stack correctness, with stack detection,
  version pinning, live lookup and per-stack review checklists.
- Stacks: `fluent-v9` (moved from the retired `fluentui-v9` skill 1.0.0, unchanged
  rules), `tailwind-radix` (Tailwind v3/v4, Radix Primitives, shadcn/ui, Headless UI),
  `astro` and `mui`.
- `refresh.sh <stack|all> [--write]` regenerates each stack's `INDEX.md` from its
  official source.
