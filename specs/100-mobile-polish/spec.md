# Feature Specification: Mobile Polish (#58)

**Feature Branch**: `100-mobile-polish`
**Status**: Complete
**Issue**: #58 (part of epic #55)

## Problem

- In the stacked phone layout (≤ 480 px) widgets have no fixed height. The
  Photo Frame's image is absolutely positioned inside an `h-full` box, so the
  frame collapsed to zero height and showed as a thin line (audit U04).
- Mobile Settings showed two identical ☰ buttons: the app menu and the
  settings-section drawer.

## User Story

As a household member on a phone, I see my photos, and in Settings I can
tell the app menu from the section picker.

### Acceptance Scenarios

1. **Given** a Photo Frame in the stacked phone layout, **then** it renders
   at a 4:3 aspect ratio; on the grid it still fills its tile.
2. **Given** Settings below 1024 px, **then** there is one ☰ (the app menu)
   and a full-width button naming the current section ("Group · Section")
   opens the section drawer.
3. **Given** Settings at 1024 px or wider, **then** the rail is unchanged.

## Out of Scope

- Photo Frame pause control (U11) and source handling (tracked separately).
