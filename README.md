# Kokoro Read Aloud

A Firefox extension that reads selected text aloud with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M),
a small neural voice that sounds natural, generated on your own GPU through WebGPU.
No server, no account, no cost per word, and nothing you read leaves your computer.

Desktop Firefox and its forks (such as Zen). English voices only.

## Use

- Select text, then right-click → **Read aloud**, or press **Alt+Shift+R**.
- **Alt+Shift+R** with nothing selected pauses and resumes; **Alt+Shift+S** stops.
  Change the keys in about:addons → ⚙ → Manage Extension Shortcuts.
- The toolbar popup: read, pause, stop; pick one of 28 voices (▶ plays a sample); set
  the speed. The default voice is Sky.

The first start downloads the voice model once (about 325 MB, from huggingface.co); the
toolbar badge shows the progress. After that it loads from the browser's storage when the
browser starts, so reading begins right away.

## Audio per page

Every sentence read is saved with its page and plays instantly when the same text is
read again there. It survives a browser restart for tabs that come back, and is deleted
30 seconds after you close the page (close its tab, or go to another address). The popup
shows how much is saved for the current page, with a button to clear it.

## Privacy

- Your selected text and the audio made from it stay on your computer.
- The only network traffic is the one-time download of the model and voice files from
  huggingface.co.
- No analytics, no telemetry.

## Install

Not on addons.mozilla.org yet. Build it yourself:

```sh
npm run vendor   # fetch kokoro-js, ONNX Runtime and lamejs, each pinned by SHA-256
npm run build    # → dist/kokoro-read-aloud.xpi
```

Then about:addons → ⚙ → **Install Add-on From File…**. Unsigned add-ons install only where
`xpinstall.signatures.required` can be set to `false` in about:config: Zen, Firefox
Developer Edition, Nightly, ESR. Firefox release needs a signed build.

WebGPU must be on (`dom.webgpu.enabled`). Without it the voice runs on the CPU, slowly,
and the popup says why.

## Develop

```sh
npm run vendor   # once per clone
npm test         # unit tests (node --test)
npm run verify   # format check, tests, web-ext lint: what CI runs
npm run format   # apply Prettier
```

To try changes without installing: about:debugging → This Firefox → **Load Temporary
Add-on** → `manifest.json`. A temporary add-on loses its storage when the browser closes.

How it works, and why it is built this way: [`.claude/docs/architecture.md`](.claude/docs/architecture.md)
and [`.claude/docs/decisions/`](.claude/docs/decisions/). Branches: `feat/*` → `development` → `main`
([`.claude/rules/git.md`](.claude/rules/git.md)).

## Shared narration

[Voice](https://github.com/TTS-Read/Voice) supplies the common text preparation
and code narration used by Readest too. The tracked `shared/voice/` snapshot ships
inside the extension. Edit the Voice repository, then update this checkout with:

```sh
node ../Voice/scripts/sync.mjs .
node ../Voice/scripts/sync.mjs --check .
```

Use the actual Voice path when working in a worktree. No separate checkout is
needed to build or run ReadAloud. Markdown inline code and fenced code are read
literally; HTML code-node extraction is not implemented yet.

## Licence

MIT, see [LICENSE](LICENSE). Free to use, change and share; keep the copyright notice.

Third-party files, fetched into `vendor/` and shipped in the extension unmodified:

| Library                                                   | Licence    |
| --------------------------------------------------------- | ---------- |
| [kokoro-js](https://github.com/hexgrad/kokoro) 1.2.1      | Apache-2.0 |
| ONNX Runtime Web (from `@huggingface/transformers` 3.5.1) | MIT        |
| [lamejs](https://github.com/breezystack/lamejs) 1.2.7     | LGPL-3.0   |

The Kokoro-82M model weights (Apache-2.0) are downloaded at run time, not shipped.
