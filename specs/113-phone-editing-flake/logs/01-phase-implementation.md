# Phase 1: Implementation ✅

| Check | Result |
| --- | --- |
| Reproduction (old test, `--repeat-each=20`, WebKit) | 1 failed, 19 passed |
| Fixed test, `--repeat-each=20`, WebKit | 20 passed (`01-tests-repeat.log`) |
| Layout save delayed 1.5 s, 3 runs | old test: 3 failed; fixed test: 3 passed |
| E2E (`test:e2e`) | 64 passed, 1 skipped |
| `pnpm typecheck && pnpm lint` | pass, 0 warnings |

- On the failed run, the page snapshot showed the tiles in the saved order
  (Charlie, Alpha, Bravo) with no titles. On a passing run the matched text
  was inside the phone editor, which was hidden from the accessibility tree
  but still in the DOM.
