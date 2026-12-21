# Feature Specification: Semantic Theme Tokens and Focus Ring

**Feature Branch**: `088-theme-tokens`
**Status**: Complete
**Issue**: #79 (part of epic #68)

## Problem

- In light mode, input and select borders (zinc-200 on white, about 1.2:1)
  were nearly invisible.
- In dark mode, cards and popovers used the same colour as the page, so
  surfaces had no depth.
- Focus was shown by a 1 px ring in a near-black or near-white colour,
  defined separately in each component and easy to miss.
- There were no status colour tokens, so widgets each picked their own
  greens, ambers and reds.
- The `--widget-*` tokens were defined but never used.
- The slider was always white, so it disappeared on a white light-mode card.

## User Story

As a user in either theme, I can see form controls and the keyboard focus
clearly, and surfaces read as layered.

### Acceptance Scenarios

1. **Given** light mode, **then** input, select and textarea borders reach
   at least 3:1 against the page and cards.
2. **Given** dark mode, **then** popovers are lighter than cards, and cards
   are lighter than the page.
3. **Given** any focusable control, **when** I focus it with the keyboard,
   **then** a 2 px outline in the ring colour (at least 3:1) appears.
4. **Given** a slider on a normal card, **then** it uses the primary
   colour; sliders on media surfaces keep the light-on-dark look.

## Requirements

- **FR-001**: Add semantic tokens `success`, `warning`, `danger` and `info`
  (fill, `-fg` for text, `-on` for text on the fill), `border-strong`,
  and the media tokens `surface-media`, `on-media` and `on-media-muted`.
- **FR-002**: `--input` uses `--border-strong`; `--ring` is a blue that
  reaches 3:1 in both themes.
- **FR-003**: Show focus with one global `:focus-visible` outline instead of
  per-component 1 px rings.
- **FR-004**: Remove the dead `--widget-*` tokens.
- **FR-005**: Give the slider `default` and `media` variants.
- **FR-006**: A unit test checks the contrast of the token pairs in both
  themes.
