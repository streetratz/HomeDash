# Feature Specification: Widget Polish (#67)

**Feature Branch**: `097-widget-polish`
**Status**: Complete
**Issue**: #67 (part of epic #65)

## Problem

- Links hero tiles always used light text on a 20% dark scrim. On white,
  yellow and the green, orange, sunset and ocean gradients the worst-case
  contrast was 1.5–3.0:1.
- Links that open a new tab were built by hand in twelve places. The arrow
  cue was hover-only in the Links list, missing in the grid, and the UniFi
  console link was an icon with no accessible name. Internal "Add in
  Settings" links used the external-link icon, and the Pi-hole one pointed
  at `/settings#integrations`, which Settings ignores.
- Markdown inline code showed the typography plugin's literal backticks, and
  prose colours ignored the theme tokens.
- Weather's stats bar used emoji (💧 🌧 💨) that render differently per
  platform and are read out by screen readers.

## User Story

As a household member, every tile is readable whatever colour I pick, and
links behave and announce themselves the same way everywhere.

### Acceptance Scenarios

1. **Given** a hero tile with any preset gradient or hex colour, **then** its
   title and subtitle reach at least 4.5:1 against every colour stop.
2. **Given** any link that opens a new tab, **then** it uses
   `rel="noopener noreferrer"`, and screen readers hear "opens in a new tab"
   unless the visible text already says so.
3. **Given** the Links list, **then** the arrow cue is always visible; **given**
   the grid with labels hidden, **then** each link still has a name.
4. **Given** the UniFi gateway header, **then** the console link is named
   "Open <gateway> console" and has a 32 px target.
5. **Given** Markdown inline code, **then** it renders as a muted chip
   without backticks, and prose colours follow the theme in both modes.
6. **Given** Weather data, **then** humidity, precipitation and wind use
   Lucide icons with screen-reader labels.

## Decisions

- **Tone from luminance.** `linkForeground` compares light text over a 20%
  dark scrim with dark text over a 20% light scrim and picks the one with
  the higher worst-case contrast across colour stops.
- **One component.** `components/ui/external-link.tsx` owns `target`, `rel`,
  the arrow and the screen-reader hint. Markdown, hero, grid and Iframe hide
  the arrow; Iframe also hides the hint because its text says "Open in new
  tab".
- **Spotify connect links stay same-tab.** They start the OAuth redirect; the
  icon is now hidden from screen readers.

## Out of Scope

- Spotify compact opener and Sonos artwork overflow (#120).
