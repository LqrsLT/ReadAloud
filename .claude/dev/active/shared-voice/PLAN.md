# Shared Voice setup

## Goal
Create a standalone Voice library used by Readest and ReadAloud. Keep book/browser extraction, playback, storage and UI in their respective applications.

## Steps
- [x] Inspect existing code and GitHub repositories.
- [x] Rename local reader checkout from Read to readest.
- [x] Extract dependency-free text preparation from ReadAloud into Voice.
- [x] Add literal code narration and source-preserving structured content.
- [x] Bundle a tracked, revision-pinned snapshot into both apps with a repeatable sync command.
- [x] Verify shared tests, app integrations, formatting and extension packaging.
- [x] Commit work on feature branches and prepare GitHub repositories under TTS-Read.

## Boundaries
This first step shares narration and text preparation. Kokoro loading, GPU watchdogs, audio encoding, playback and caches remain in the applications. HTML code-node extraction is a follow-up; this step supports explicit structured code and Markdown code. Existing Readest math narration remains in Readest.

## GitHub
Target: TTS-Read/Readest, TTS-Read/ReadAloud, TTS-Read/Voice. Preserve current repository visibility. Organization creation requires the account owner through GitHub's website. Do not transfer until the organization exists and ownership is verified.

## Verification
Voice: 13 Node tests passed. ReadAloud: npm run verify passed (8 tests, formatting, Firefox lint with zero errors; existing vendor warnings and data-collection notice remain). XPI built and confirmed to include shared modules and license. Both snapshots match the committed Voice revision; a temporary modification was correctly rejected by --check and restored.

New narration tests failed on old behavior before integration. No browser/GPU listening check was performed. Reload the built extension and read ordinary prose plus Markdown code to verify latency and voice quality.

GitHub organization TTS-Read is created. Existing repositories were transferred preserving visibility, and Voice was created private. Voice is published on main. ReadAloud is published in draft PR https://github.com/TTS-Read/ReadAloud/pull/2, which is mergeable. Readest update/build verification is tracked in its own shared-voice plan.

Merged current origin/development, retaining the faster-start path and its 100-character units. Voice accepts an application-specific unit limit; the extension supplies its GPU limit. Re-ran npm run verify successfully after the merge.
