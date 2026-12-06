# ReadAloud: Kokoro Read Aloud for Firefox

A Firefox / Zen extension that reads selected text aloud with the Kokoro neural voice,
generated on the user's own GPU through WebGPU. No server, no account, no cost. Built for
Lars's own use first; it **may be published on addons.mozilla.org later**, so everything
here has to make sense to someone who was never in the chat.

**Read `.claude/docs/product.md` first**, then `.claude/docs/architecture.md`.
`.claude/docs/decisions/` records why each choice was made. Read it before you undo one.

## Status

Working, installed in Lars's Zen browser, running on the GPU. Version 0.1.0 on `main`.
Not published. Distribution (0007) and license (0008) are open.
Work in progress lives in `.claude/dev/active/`.

## Commands

```bash
npm run vendor       # fetch the pinned libraries into vendor/ (needed once per clone)
npm test             # node --test on the pure logic
npm run verify       # format check + tests + web-ext lint; must pass before a PR
npm run format       # apply Prettier
npm run build        # dist/kokoro-read-aloud.xpi
```

Install the build: about:addons → ⚙ → Install Add-on From File. Zen needs
`xpinstall.signatures.required = false` first (`.claude/docs/known-issues.md`).

## Quick context

- **Speed is the product.** The time from "Read aloud" to the first sound, and no gaps
  after it. Any change that touches the read path says what it does to both.
- **Nothing is read before the user asks** (decision 0005). No speculative generation
  on selection or page load.
- **Private by construction.** Selected text and audio never leave the PC. The only
  network traffic is the model and voice files from huggingface.co (security.md S2).
- **Firefox only, desktop only.** Manifest V2 with a persistent background page
  (decision 0001). Chrome is out of scope.
- **English only.** Kokoro's web build ships American and British voices.

## Where to read before acting

| Task type                               | Read first                                         |
| --------------------------------------- | -------------------------------------------------- |
| Understanding the project               | `.claude/docs/product.md`                          |
| How the pieces fit                      | `.claude/docs/architecture.md`                     |
| Why something is the way it is          | `.claude/docs/decisions/`                          |
| Something odd in the browser            | `.claude/docs/known-issues.md`                     |
| Any code change                         | `.claude/rules/coding-style.md`                    |
| Permissions, network, CSP, publishing   | `.claude/rules/security.md`                        |
| Branches, commits, PRs                  | `.claude/rules/git.md`                             |
| Multi-session work                      | `.claude/dev/` (`proposed/` → `active/` → `done/` → `closed/`) |

## Hard rules (do not violate)

1. **A reason for every choice.** A new library, permission, or structural pattern needs a
   decision record in `.claude/docs/decisions/` (use `/decision`). Name the cost.
2. **No remote code.** Every script and WASM file ships inside the extension. Only model
   weights and voice files are downloaded. See `.claude/rules/security.md`.
3. **Nothing leaves the PC.** No analytics, no telemetry, no sending text anywhere.
4. **Publishing is done by a human.** Claude never signs, uploads, or submits to
   addons.mozilla.org. It prepares the release and writes the steps (`/release`).
5. **No secrets in git.** AMO API keys live in the environment or `.env` (gitignored).
6. **Plans live on disk.** Multi-step work gets `.claude/dev/active/<slug>/PLAN.md`
   before implementation. Move between stages with `git mv`.
7. **Git.** Small commits, one-line Conventional Commits, no scope parentheses, no emojis,
   **no Claude co-author trailer or "Generated with" footer**. Work on `feat/*` / `fix/*`
   branches off `development`. See `.claude/rules/git.md`.
8. **Say what was verified where.** Node tests cover the pure logic only. Anything that
   touches the browser, the GPU, or audio is verified in the browser, or the change says
   it was not.
9. **Knowledge does not live in chat.** A non-obvious bug or browser quirk goes into
   `docs/known-issues.md` or `docs/architecture.md` the same session.

## Folder map (.claude/)

```
.claude/
├── CLAUDE.md               # this file, always loaded
├── README.md               # human-facing overview of this folder
├── settings.json           # shared (tracked): permissions, plugins
├── settings.local.json     # personal (gitignored)
├── agents/                 # subagents (code-reviewer)
├── commands/               # slash commands (/decision, /release)
├── dev/                    # work notes: proposed/ → active/ → done/ → closed/
├── docs/                   # product, architecture, known issues, decisions/
├── hooks/                  # project-local hooks (none yet)
└── rules/                  # hard rules
```
