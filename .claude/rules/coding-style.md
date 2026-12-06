# Coding style: HARD RULES

## R0. Layout

```
manifest.json        # Manifest V2, Firefox only (decision 0001)
background.html/.js  # the persistent background page: owns all state, plays audio
engine.js            # Kokoro: loading, reading text into samples, GPU watchdog, MP3
store.js             # IndexedDB: saved audio per page
text.js              # selected text → units (pure, tested)
voices.js            # the voice list (pure)
get-selection.js     # injected into the page to read the selection
popup.html/.css/.js  # toolbar popup: a view on the background's state, no state of its own
icons/               # SVG
scripts/vendor.mjs   # fetches vendor/ (pinned)
test/                # node --test, pure logic only
vendor/              # third-party builds, not tracked
```

- The background page owns every piece of state. The popup asks for it (`status`
  message) and sends commands. It never keeps a copy that can drift.
- Pure logic (text handling, anything without `browser.*`, WebGPU, or audio) lives in
  modules that Node can import, and gets a test.

## R1. Plain modules, no build step

- Vanilla ES modules, loaded as they are. No bundler, no framework, no TypeScript.
  A build step needs a decision record.
- Runtime libraries are vendored and pinned (decision 0003), never `npm install`ed.
- Firefox's promise-based `browser.*` API. No `chrome.*`, no polyfill.

## R2. Naming

- `camelCase` functions and variables, `UPPER_SNAKE` constants, `kebab-case` files.
- Units in names where it matters: `FORGET_AFTER_MS`, `SCHEDULE_AHEAD_S`, `MAX_UNIT`
  (characters).
- CSS: custom properties for every colour (`--accent`, `--muted`), defined once in
  `:root` and again for `prefers-color-scheme: dark`.

## R3. Formatting

- Prettier settles it (`.prettierrc.json`: width 110, single quotes). `npm run format`;
  `npm run verify` fails on unformatted files. The claude-kit `web` hook runs it after
  edits if installed.
- `.editorconfig` holds indent and line endings.

## R4. Comments

- Short, plain English, and only where the *why* is not obvious.
- At most two consecutive `//` lines. A longer explanation belongs in
  `.claude/docs/architecture.md` or a decision record, with a pointer.
- No em dashes in comments. No rule codes like (R4) in code. No commented-out code.

## R5. No magic numbers

A literal with a meaning gets a named constant at the top of its module. Shared between
modules: export it from one (`engine.SAMPLE_RATE`, `text.GPU_MAX_CHARS`).

## R6. The popup

- Works in light and dark, follows `prefers-color-scheme`.
- Every control reachable by keyboard with a visible focus state; icon buttons have a
  `title`.
- Built with DOM calls, not `innerHTML` (AMO's linter flags it, and it is a
  script-injection path).

## R7. Errors

- The read path never fails silently: a sentence that could not be read is logged with
  its text, and the popup shows it.
- A GPU error or hang is fatal by design: the extension reloads (see architecture.md).
  Do not swallow one to "keep going": a broken device keeps returning garbage audio.
