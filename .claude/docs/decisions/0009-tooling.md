# 0009. Tooling: Prettier, node --test, web-ext lint, CI

- Status: accepted
- Date: 2026-12-06
- Decided by: Claude, as the default when building. Lars: supersede if you disagree.

## Context

Checks must hold without the claude-kit hooks (decision 0006), and the repo has no npm
dependencies (decision 0003). `main` is protected and needs a check to require.

## Options

- **Formatter:** Prettier 3.10.1 (what Lars's other web projects use) run through `npx`
  at a pinned version, or Biome. Chose Prettier, width 110, single quotes.
- **Tests:** `node --test`, built in, no dependency. Only pure modules (`text.js`) are
  testable this way; browser behaviour is checked in the browser (product.md).
- **Extension lint:** `web-ext lint` (Mozilla's own, the same checks AMO runs).
- **CI:** GitHub Actions, free for public repos. Runs `npm run vendor` and
  `npm run verify` on every PR and on pushes to `main` and `development`. Its job,
  `verify`, is the required check on `main`.

## Decision

As above. `npm run verify` (format check, tests, web-ext lint) must pass before a PR.

## Consequences

- No lockfile: the tools run through `npx` at pinned versions. Add a lockfile when the
  first real dev dependency arrives.
- No ESLint yet. Revisit if the code grows past a few modules.
