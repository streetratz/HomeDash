# Phase 01 — Implementation (T001–T005)

**Status**: ✅

- `linkBackgrounds.ts`: `linkForeground` / `linkForegroundContrast` pick
  light or dark hero text from the worst-case contrast across colour stops.
  Every preset plus white, yellow, navy and black reach at least 4.5:1.
- `components/ui/external-link.tsx`: one new-tab link with
  `noopener noreferrer`, an optional arrow and a screen-reader hint, adopted
  in App Shortcuts, Iframe, UniFi, About, Integrations, the timezone helper,
  the shell footer and both Markdown renderers.
- Internal "Add in Settings" links use an arrow icon; the Pi-hole picker
  link now uses `/settings?tab=integrations`.
- `tailwind.config.ts`: inline code chip without backticks; prose colours
  mapped to theme tokens (links use `--info-fg`).
- Weather stats bar: `Droplets`, `CloudRain`, `Wind` with `sr-only` labels.

| Check | Result | Log |
| --- | --- | --- |
| Frontend unit | 649 passed | [01-tests-frontend.log](./01-tests-frontend.log) |
| E2E | 49 passed, 1 skipped | [01-tests-e2e.log](./01-tests-e2e.log) |
| Typecheck + lint | clean | [01-typecheck-lint.log](./01-typecheck-lint.log) |
