# Feature Specification: Phone Calendar Month View (#88)

**Feature Branch**: `102-phone-calendar-month`
**Status**: Complete
**Issue**: #88 (part of epic #55)

## Problem

- On phones the month view header wrapped unpredictably: the month title,
  arrows, Today buttons (including "Browser Today (provider events)") and
  Close shared one `flex-wrap` row.
- Day cells (about 50 px wide) tried to show event chips and collection names,
  which truncated to unreadable fragments.
- The source badge used the custom source colour as text colour, so pale
  colours (for example `#FFFFFF` or `#FEF08A`) were unreadable in light mode.

## User Story

As a household member on a phone, I can scan the month for busy days and
read the selected day's events, whatever colours my calendar sources use.

### Acceptance Scenarios

1. **Given** the month view below 640 px, **then** row one holds Previous,
   the month title, Next and Close; the Today buttons take a full-width row
   below; nothing scrolls sideways.
2. **Given** a day with events below 640 px, **then** the cell shows up to
   three source-coloured dots (a ring for collections) and "+N" for the rest;
   chips and collection names are hidden; the selected-day list below shows
   the full details. The day button's accessible name still states the counts.
3. **Given** any source colour, **then** the source badge text uses the
   muted foreground colour with a coloured dot beside it.
4. **Given** 640 px or wider, **then** the grid, chips and header are as before.

## Out of Scope

- Agenda (widget) view colours; collection icons (graphics, not text).
