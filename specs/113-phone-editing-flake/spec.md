# Feature Specification: Deterministic Phone Editing E2E (#134)

**Feature Branch**: `113-phone-editing-flake`
**Status**: Complete
**Issue**: #134

## Problem

`phoneEditing.mobile.spec.ts` failed on all three attempts in one CI job
after **Save Dashboard**: `getByText(/^(Alpha|Bravo|Charlie)$/)` matched no
elements. Running it 20 times locally on WebKit reproduced it once.

## Root Cause

- While the menu closes, the phone editor is hidden from the accessibility
  tree but stays in the DOM until the save finishes. The
  `getByRole('list', { name: 'Phone order' })` check therefore passed at once,
  before edit mode had ended.
- The title assertion then matched the editor's names, not the dashboard.
  Empty tiles show no title in view mode, so once the save finished nothing
  matched. The test passed only when it ran before the save completed.

## Acceptance Scenarios

1. The test waits for the layout save to succeed and for the editor to leave
   the DOM.
2. It checks the saved phone order on the dashboard through each tile's
   named **Configure** button.
3. It passes 20 out of 20 runs on WebKit, and still passes when the save
   is delayed by 1.5 s. The old test fails 3 out of 3 runs with that delay.

## Out of Scope

- App behaviour is unchanged. Whether empty tiles should show their title in
  view mode is a separate product question.
- Failure artifacts are already uploaded by the E2E job
  (`playwright-report/` and `test-results/`), with traces on first retry.
