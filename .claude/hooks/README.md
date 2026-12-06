# hooks/

Project-local Claude Code hooks. None yet.

Formatting and comment-lint come from the optional `web@claude-kit` plugin (decision
0006), and `npm run verify` checks formatting without it. Put a script here only if it is
specific to this repo, for example a guard that blocks edits to `vendor/`. Wire it in
`.claude/settings.json` and document it here.

Reference: https://code.claude.com/docs/en/hooks
