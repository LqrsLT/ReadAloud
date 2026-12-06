# Git: HARD RULES

## G1. Commit your work

Commit without waiting to be asked. One commit per unit of work, and keep it small.

## G2. Commit message format

- One line. No body unless the *why* is genuinely not obvious from the diff.
- Conventional Commits prefix: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `style:`.
- No scope parentheses: `feat: ...`, never `feat(popup): ...`.
- No emojis.
- No `Co-Authored-By` trailer and no "Generated with" footer, in commits or PR bodies.

## G3. Pushing

- Claude may push `feat/<slug>` and `fix/<slug>` branches to `origin` once a piece of work
  is ready for review.
- `main` and `development` are pushed by a human, or by Claude only when explicitly asked
  in that session.
- Never `--force`, `--all`, `--mirror`, `--delete`, or a bare `git push` that relies on
  whatever branch is checked out.

`.claude/settings.json` enforces the same shape at the permission layer.

## G4. Pull requests

- Base is always `development`. A PR into `main` is a release, opened by a human.
- Say what changed, what was verified (node tests, in the browser, on the GPU), and what
  is still open.
- Claude never merges a PR unless explicitly asked.

## G5. Branch model

Each branch has an audience:

| Branch            | Holds                                         | Audience                 |
| ----------------- | --------------------------------------------- | ------------------------ |
| `main`            | released versions; each one tagged `vX.Y.Z`   | users (later: AMO)       |
| `development`     | finished work, installed and tried in Zen     | Lars, before a release   |
| `feat/*`, `fix/*` | work in progress                              | the developer            |

Flow: `feat/<slug>` → `development` → `main`. Name the slug after its plan folder
(`.claude/dev/active/<slug>`). Prefer fast-forward merges so the history stays readable.
A release bumps `version` in `manifest.json` and `package.json` together.

## G6. Worktrees

Several Claude sessions may run in this repo at once. For multi-step work, take a worktree
(`git worktree add -b feat/<slug> .claude/worktrees/<slug> development`) instead of
switching the shared checkout. Run `npm run vendor` in a new worktree: `vendor/` is not
tracked.

## G7. What never gets committed

- `.env`, AMO API keys (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`), any credential.
- `vendor/` (fetched by `npm run vendor`, pinned by hash, decision 0003).
- Build output (`dist/`, `*.xpi`), `node_modules/`.
- Anyone's saved audio or browser profile data.

Run `git status` before every commit and read it. If something surprising is staged, stop.

## G8. Review feedback

When a change addresses review feedback, say per comment what changed and why. Don't fix
silently.
