---
description: Prepare a release and write the steps a human follows to put it out
argument-hint: <version, e.g. 0.2.0>
---

Claude does not publish. This command prepares the release on a branch and writes the
steps that let a human do the rest safely (security.md S6).

For version `$ARGUMENTS`:

1. On `fix/release-$ARGUMENTS` off `development`: bump `version` in `manifest.json` and
   `package.json` together. Commit `chore: release $ARGUMENTS`.
2. Run `npm run vendor && npm run verify && npm run build`. Report the result and the
   size of `dist/kokoro-read-aloud.xpi`.
3. Write `RELEASE.md` in the plan folder of the main change (or in the chat if there is
   none) with:
   - **What changes**, in one paragraph a user could follow.
   - **Steps**, numbered, each a thing the human does: merge the PR into `development`,
     open and merge the release PR `development` → `main`, tag `v$ARGUMENTS` on `main`,
     and (once decision 0007 is settled) sign or submit. Name where the AMO keys come
     from, never their values.
   - **Rollback**: the previous tag, and how to reinstall its `.xpi`.
   - **Verify after**, in a real profile: model loads on the GPU, a first read, a voice
     preview, saved audio survives a browser restart, closing a tab clears its audio.
4. Tell the user the riskiest step and what to watch for.

Do not merge, tag, push `main`, sign, or upload.
