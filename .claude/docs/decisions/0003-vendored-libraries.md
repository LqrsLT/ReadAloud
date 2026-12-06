# 0003. Vendored libraries, pinned by hash

- Status: accepted
- Date: 2026-12-06
- Decided by: Claude, as the default when building. Lars: supersede if you disagree.

## Context

The extension needs kokoro-js, the ONNX Runtime WASM files it loads, and an MP3 encoder.
Extensions may not load code from the web (security.md S1), so all of it ships in the
package. There is no build step (coding-style.md R1).

## Options

1. **npm dependencies and a bundler.** Normal for web apps. But `kokoro-js` pulls in
   `@huggingface/transformers`, which pulls in `onnxruntime-node` and `sharp` (native
   binaries, hundreds of MB) that the extension never uses. And a bundler is a build step
   to maintain.
2. **Commit the files.** Simple, but 24 MB of minified third-party code in git history,
   and every update grows the repo.
3. **A script fetches the exact files, pinned by SHA-256.** `scripts/vendor.mjs` downloads
   them from jsDelivr and refuses a file whose hash differs. `vendor/` is gitignored.

## Decision

Option 3. The pinned builds are the ones the Readest fork runs: `kokoro-js` 1.2.1
(`kokoro.web.js`), `@huggingface/transformers` 3.5.1's `ort-wasm-simd-threaded.jsep.mjs`
and `.wasm` (the ONNX Runtime build that kokoro-js loads; any other build breaks), and
`@breezystack/lamejs` 1.2.7.

## Consequences

- A fresh clone needs `npm run vendor` (and network) before it runs.
- Updating a library: change the version and hash in `scripts/vendor.mjs`, try the read
  path on the GPU, record why (security.md S7).
- The ONNX Runtime files must match the transformers.js version inside `kokoro.web.js`.
  Update them together or not at all.
- Licences: kokoro-js Apache-2.0, ONNX Runtime MIT, lamejs LGPL-3.0 (shipped unmodified,
  as a separate file). Listed in the root README.
