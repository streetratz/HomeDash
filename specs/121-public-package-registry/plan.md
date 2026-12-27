# Implementation Plan: Portable npm sources

Remove the repository registry override. Use public default build arguments
and pass an optional local registry into both upgrade builds. Regenerate
integrity-only registry entries with pnpm and compare against main.

## Constitution Check

No runtime, permission, storage or UI changes. No credentials in build
arguments. Keep local configuration out of Git and check frozen installs.
