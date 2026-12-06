# Publish on addons.mozilla.org

- Status: proposed
- Branch: feat/publish-on-amo
- Started: not yet

## Goal

Anyone on desktop Firefox can install the extension from addons.mozilla.org and get
updates, without changing about:config. Decision 0007 option 3.

## Open questions

- Listed (findable, human review) or unlisted (signed only)? Decision 0007.
- Whose AMO account? It holds the API keys and receives review mail.
- Does AMO accept fp32's 325 MB download from huggingface.co on first run without a
  prompt? Probably needs a first-run notice in the popup.

## Steps

- [ ] 1. `npm run verify` clean, including every `web-ext lint` warning looked at.
- [ ] 2. PNG icons (48, 96, 128) next to the SVG; AMO's listing wants PNG.
- [ ] 3. First-run notice: "downloads a 325 MB voice model from huggingface.co once".
- [ ] 4. Privacy statement for the listing: no data collected; the one network
      destination; what is stored and when it is deleted.
- [ ] 5. Source-code submission package: the repo at the tag, plus the build steps
      (`npm run vendor && npm run build`) for the minified `kokoro.web.js`.
- [ ] 6. Write the release steps with `/release`; a human signs and submits (security.md S6).

## Verification

Install the signed build in a clean Firefox release profile: model download, first read,
restart, saved audio still there.

## Log

- 2026-12-06: parked; Lars uses it unsigned in Zen for now.
