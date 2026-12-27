# Portable npm package sources

**Branch:** 121-public-package-registry | **Issue:** #177

## User scenarios and acceptance

GitHub and new checkouts use public npm by default. Developers can select
a different registry without publishing local configuration. Image builds
accept an explicit registry. Existing package versions and hashes must not change.
