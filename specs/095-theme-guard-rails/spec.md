# Feature Specification: Theme Guard-Rails (#85)

**Feature Branch**: `095-theme-guard-rails`
**Status**: Complete
**Issue**: #85 (part of epic #68)

## Problem

- Epic #68 moved most of the UI onto contrast-tested theme tokens, but nothing
  stopped new code from reintroducing raw Tailwind palette, `white`/`black`
  or hex colour classes.
- Several files still used them. The Spotify and Sonos widget settings painted
  `text-white/40` and `border-white/10` inside light-mode dialogs, which made
  them nearly invisible.
- About 60 classes still used the legacy `status-*` palette, which had no
  contrast coverage and duplicated the `success`/`warning`/`danger`/`info`
  tokens.
- No end-to-end test showed the key pages in both themes.

## User Story

As a maintainer, the build tells me when a change uses a colour that ignores
the theme. As a household member, every page stays readable whether I use the
light or the dark theme.

### Acceptance Scenarios

1. **Given** a frontend source file outside the allow-list, **when** it uses a
   raw palette (`text-red-500`), `white`/`black` (`bg-white/10`), retired
   `status-*` or hex (`border-[#fff]`) colour class, **then** `pnpm lint`
   fails with a message naming the theme tokens to use.
2. **Given** the immersive Sonos palette or the screensaver, **then** the rule
   does not apply; both stay dark in either theme by design.
3. **Given** the status tokens, **then** unit tests hold each `-fg` text colour
   to 4.5:1 on its 15% and 20% tint, in both themes.
4. **Given** the dashboard, Settings and login pages, **when** rendered in the
   light and dark schemes, **then** an E2E test attaches a screenshot of each
   and finds no visible text below 3:1 against the opaque background behind
   it.
5. **Given** the Spotify and Sonos widget settings in light mode, **then**
   their text, borders and status messages are readable.

## Decisions

- **Legacy `status-*` tokens retired.** All uses moved to the
  `success`/`warning`/`danger`/`info` tokens; the CSS variables, the Tailwind
  colours and the `purple` badge variant are removed. Google and birthday
  calendar badges use the `outline` variant.
- **Media surfaces use tokens.** App shortcut tiles on a custom colour, photo
  captions and the media slider use `media`/`media-fg` instead of
  `black`/`white`, so they need no exemption.
- **No pixel baselines.** Screenshots are attachments only: pixel baselines
  differ between macOS and the Linux CI runner. The contrast assertion is the
  pass/fail signal.

## Out of Scope

- Restyling the immersive Sonos player or the screensaver.
- Contrast of user-chosen colours (app shortcut tiles, calendar source
  colours); these carry a scrim or are chosen by the user.
