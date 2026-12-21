# Feature Specification: Tablet Edit Toolbar (#87)

**Feature Branch**: `099-edit-toolbar`
**Status**: Complete
**Issue**: #87 (part of epic #55)

## Problem

- At 820 px the desktop edit toolbar (Edit Mode badge, Add Widget, Add
  Container, Apply to Smaller Sizes, Cancel, Save) was 834 px wide, so Save
  was cut off and the header scrolled sideways.
- The title link could not shrink, so a longer site title made it worse at
  1024 px, and the "Edit Mode" badge wrapped onto two lines.

## User Story

As the admin editing a dashboard on a tablet, I can always reach Cancel and
Save.

### Acceptance Scenarios

1. **Given** edit mode at 768–1279 px, **then** Cancel and Save are fully
   visible and the header does not scroll sideways.
2. **Given** edit mode below 1280 px, **then** Add Widget, Add Container and
   Apply to Smaller Sizes are in a "More edit actions" menu (keyboard
   accessible, disabled while saving).
3. **Given** edit mode at 1280 px or wider, **then** the toolbar is unchanged.
4. **Given** a long site title, **then** it truncates instead of pushing the
   actions off screen.

## Out of Scope

- The phone (< 768 px) sheet menu, which already lists every action.
- Phone-friendly editing (#57).
