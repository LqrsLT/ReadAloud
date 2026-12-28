# 0010. Shared Voice library

- Status: accepted
- Date: 2026-12-28
- Requested by: Lars

## Decision

Use the dependency-free Voice ES modules for text preparation and code narration.
Voice is maintained in https://github.com/TTS-Read/Voice. The extension adapter
`text.js` keeps the public imports used by background.js and engine.js.

A tracked snapshot in `shared/voice/` includes the source revision, file hashes
and MIT license. Update it with Voice's `scripts/sync.mjs`, then commit the
snapshot. The XPI build includes `shared/`; Firefox loads no remote code. A fresh
clone works without the Voice checkout. Existing pinned third-party downloads
under `vendor/` are unchanged.

## Cost and alternatives

Snapshots require an explicit sync and consumer commit for updates, but preserve
the extension's plain modules and independent builds. An npm workspace or bundler
would add a build system; direct sibling imports would fail inside the extension.

## Behavior

Markdown code is narrated before normalization and sentence splitting, so code
line breaks are not mistaken for wrapped prose. Ordinary prose keeps the same
preparation and model chunk sizes. This adds only synchronous text processing;
GPU generation, prefetch and playback scheduling are unchanged. Browser/GPU
latency and voice quality still require a listening check.

The selection extractor still returns plain text. Native HTML code-node context
is a follow-up adapter change. Model execution and audio encoding remain local
to the extension for this first extraction.
