# .claude/

Claude Code configuration for Kokoro Read Aloud. Everything here except
`settings.local.json` is checked in, because it is project documentation as much as tool
config. A new maintainer should read it whether or not they use Claude.

## What lives where

- **`CLAUDE.md`**: loaded into every Claude conversation. Top-level rules and pointers.
- **`rules/`**: hard rules: git, coding style, security.
- **`docs/`**: durable knowledge.
  - `product.md`: what the extension is for, and what "done" and "fast" mean.
  - `architecture.md`: how the files fit together, and the read path step by step.
  - `known-issues.md`: browser quirks and limits, with workarounds.
  - `decisions/`: one numbered record per decision, with the reason and the cost.
- **`dev/`**: work notes, `proposed/` → `active/` → `done/` → `closed/`.
- **`agents/`**: `code-reviewer`, an independent read of a diff.
- **`commands/`**: `/decision` (write a decision record), `/release` (release steps).
- **`hooks/`**: project-local hooks. None yet.

## Onboarding

1. Clone the repo, then `npm run vendor`.
2. Read `docs/product.md`, `docs/architecture.md`, then `docs/decisions/` in order.
3. Copy `settings.local.json.example` to `settings.local.json` if you want extra
   permissions for yourself.
4. Build and install it. See the root `README.md`.

## Shared configuration (optional)

`settings.json` enables plugins from Lars's private `claude-kit` marketplace (Prettier and
comment-lint hooks, writing skills). They are a convenience, not a dependency: **this
repo must work without them** (decision 0006). Without access, delete
`extraKnownMarketplaces` and `enabledPlugins` from `settings.json`. Nothing else depends
on them: formatting is enforced by `npm run verify` too.

## Updating

New convention or a non-obvious bug? Update the matching `rules/*.md` or `docs/` file in
the same change. Don't let knowledge live only in chat.
