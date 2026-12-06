# Security and privacy: HARD RULES

The extension reads whatever the user selects, on any page. That text can be private: a
mail, a bank page, a work document. The rules keep it on the PC.

## S1. No remote code

- Every script and WASM file ships inside the extension package. AMO rejects remote code,
  and it is a supply-chain hole.
- `env.wasmPaths` points ONNX Runtime at `vendor/kokoro/`, never at a CDN.
- The CSP allows `'wasm-unsafe-eval'` and nothing looser. Never `'unsafe-eval'`, never a
  remote `script-src`.

## S2. Nothing leaves the PC

- The only network traffic: the model and voice files from `huggingface.co` (and its
  `*.hf.co` file hosts). They are data, not code.
- Selected text, generated audio, and the list of pages are never sent anywhere. No
  analytics, no telemetry, no crash reporting.
- A new network destination needs a decision record and a line in the README.

## S3. Permissions

- Ask for the least. Prefer `activeTab` (granted by a click or shortcut) over host
  permissions on all sites.
- Every new permission needs a decision record saying why `activeTab` is not enough.
- No content script on every page. Selection is read on demand with
  `tabs.executeScript`.

## S4. Saved audio

- Stays in the extension's own IndexedDB. Deleted when its page closes (decision 0004).
- Keyed by URL. The URL is never logged with the text.

## S5. Secrets

- AMO API keys (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`) live in the environment or
  `.env` (gitignored). Never in a file that is tracked, never printed into chat or a log.

## S6. Publishing is done by a human

Claude may build, lint, and test, and write the release steps (`/release`). Claude may
**not**, without the user explicitly asking in that session: sign the extension
(`web-ext sign`), upload or submit to addons.mozilla.org, or create or rotate API keys.
`settings.json` denies `web-ext sign`.

## S7. Dependencies

- Vendored files are pinned by SHA-256 in `scripts/vendor.mjs`. A changed hash fails the
  fetch.
- Updating one is a decision (`/decision`): what changed upstream, why update, and that
  the read path was tried on the GPU afterwards.
