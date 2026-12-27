# 11 — Widget save

[Back to Logs Index](readme.md) · [Commands Run](#commands-run) · [Errors & Fixes](#errors--fixes) · [Phase Checkpoint](#phase-checkpoint)

## Overview
T015: Visible actions, unsaved edits and collapsed calendar display controls.

## Commands Run
1. [Unit](11-phase-widget-save/unit-run-1.log): 720 passed. [Browser](11-phase-widget-save/playwright-run-1.log): 10 passed. [Lint](11-phase-widget-save/eslint-run-1.log): failed.
2. [Editor unit](11-phase-widget-save/unit-run-2.log): 6 passed. [Browser](11-phase-widget-save/playwright-run-2.log): 10 passed. [Lint](11-phase-widget-save/eslint-run-2.log): passed.

## Errors & Fixes
React refs cannot supply render state. Capture the original container in state instead. The closing flag is read only on navigation.

## Phase Checkpoint
PASS. Verified Escape and Back preserve edits when requested, the footer stays visible on mobile, and the updated bundle is served locally.
