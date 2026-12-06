# 0004. Audio saved per page, deleted when the page closes

- Status: accepted
- Date: 2026-12-06
- Decided by: Lars

## Context

Lars: "store the audio per page, so a sentence downloaded once doesn't need to be done
again, but when I close the page it disappears." Then: "keep the data while I close the
entire browser, because my tabs come back."

## Options

1. **In memory, per tab.** Simple, but gone on every browser restart, while the restored
   tabs come back without their audio.
2. **On disk, per URL, deleted when the page closes; kept across a restart.** Needs page
   tracking and a cleanup for pages that do not come back.
3. **On disk, kept forever (a cache with a size limit).** Never re-reads anything, but
   keeps text-derived audio of every page ever read. Not what was asked, and a privacy
   cost.

## Decision

Option 2. Stored in IndexedDB as 48 kbps mono MP3 (about 21 MB per hour of speech), keyed
by the URL without `#hash` and by voice, speed and text.

- Closing a tab or moving it to another URL forgets that page after a 30 s grace (a
  reopened tab or a reload keeps it), unless another tab has the page open.
- A closing window keeps its tabs' audio, since the browser may be quitting.
- 60 s after browser start, audio of pages not open in any tab is deleted.

## Consequences

- Two tabs on one URL share audio.
- Single-page apps that change the URL as you scroll lose their audio at each change.
- A session restore slower than 60 s would lose audio of tabs still restoring
  (known-issues.md).
- MP3 encoding costs a little CPU per clip; storing raw samples would be 8× larger.
