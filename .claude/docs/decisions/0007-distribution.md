# 0007. Distribution

- Status: proposed
- Date: 2026-12-06
- Decided by: open

## Context

Firefox release only installs signed add-ons. Zen allows unsigned ones after
`xpinstall.signatures.required = false` (known-issues.md). Today the extension is
installed in Lars's Zen from `dist/kokoro-read-aloud.xpi`.

## Options

1. **Unsigned, from a release file.** Works in Zen, Firefox Developer Edition, Nightly,
   and ESR or unbranded builds with the pref off. Not in Firefox release. Free, no
   review.
2. **Signed, unlisted on addons.mozilla.org** (`web-ext sign --channel=unlisted`).
   Installs in every Firefox; the `.xpi` is attached to a GitHub release. Free, automatic
   review, needs an AMO account and API keys. Updates need an `update_url` or a manual
   reinstall.
3. **Listed on addons.mozilla.org.** Findable, automatic updates, human review. The
   minified `kokoro.web.js` means a source-code submission with build steps
   (`npm run vendor && npm run build`), and a privacy note (the model download from
   huggingface.co).

## Decision

Open. Option 1 now (Lars's own use). Plan for 3: `.claude/dev/proposed/publish-on-amo/`.

## Consequences

To be written when decided.
