# 0006. claude-kit is optional

- Status: accepted
- Date: 2026-12-06
- Decided by: Lars (public repo), following cabgotaxi's decision 0003

## Context

Lars's projects share Claude Code config (Prettier and comment-lint hooks, writing skills)
through the private `LqrsLT/claude-kit` plugin marketplace. This repo is public: other
contributors will not have access to it.

## Options

1. **Depend on claude-kit.** No duplication, but contributors get a config that points at
   a repo they cannot read, and formatting depends on a hook they do not have.
2. **Vendor the hooks and skills here.** Self-contained, but copies that drift.
3. **Enable claude-kit as a convenience, depend on nothing in it.** Rules, docs, agents
   and commands live here. Formatting is enforced by `npm run verify` and CI, with the
   config (`.prettierrc.json`) in the repo.

## Decision

Option 3.

## Consequences

- Without access, delete `extraKnownMarketplaces` and `enabledPlugins` from
  `.claude/settings.json`. Nothing essential is lost.
- Never move a rule from this repo into claude-kit.
