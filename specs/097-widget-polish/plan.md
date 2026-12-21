# Implementation Plan: Widget Polish (#67)

**Spec**: [spec.md](./spec.md)

## Approach

1. Add `linkForeground` and `linkForegroundContrast` to `linkBackgrounds.ts`
   (hex stops from presets or a hex colour, WCAG relative luminance, 20%
   scrim blend) and use them in `LinkHero` for text, subtitle, icon tone and
   scrim.
2. Add `ExternalLink` in `components/ui/external-link.tsx` and adopt it in
   App Shortcuts (list, hero, grid), Iframe, UniFi, About, Integrations,
   the timezone helper, the shell footer and both Markdown renderers.
   Internal Settings links use an arrow icon; fix the Pi-hole picker URL.
3. Extend the typography theme in `tailwind.config.ts`: theme-token prose
   colours and an inline-code chip without pseudo-element backticks.
4. Replace Weather emoji with `Droplets`, `CloudRain` and `Wind` plus
   `sr-only` labels.

## Constitution Check

| Gate | Assessment |
| --- | --- |
| Security (§I) | No API or auth change. Every new-tab link keeps `noopener noreferrer` through one component; background values are still restricted to presets and hex. |
| LAN boundary | Unchanged. |
| Data | No schema or stored-data change; upgrade gate passed. |
| UI | Light and dark screenshots of hero tiles, the Links list, Markdown and the Weather stats bar reviewed; `design-taste` and `emil-design-eng` review recorded. |
| Testing | `linkBackgrounds` contrast tests for every preset and sample colours; App Shortcuts tests for dark-on-light hero, new-tab cue and grid names. |
| Docs/SemVer | CHANGELOG `Changed`; Main Version patch bump. |

**Result**: PASS.
