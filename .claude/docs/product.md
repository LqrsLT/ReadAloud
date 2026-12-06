# Product

## What it is

A Firefox extension that reads selected text aloud with Kokoro-82M, a small neural voice
that sounds far more natural than the system voices. Kokoro runs on the user's own GPU
inside the browser (WebGPU), so there is no server, no account, and no cost per word.

## Who it is for

Lars, first: reading articles, mail, and docs by ear on his desktop, in Zen (a Firefox
fork). Later possibly anyone on desktop Firefox, through addons.mozilla.org (decision
0007). Not for phones: the model wants a desktop GPU.

## What it must do

1. **Read on request.** Select text, then right-click → Read aloud, a keyboard shortcut,
   or the toolbar popup. Pause, resume, stop.
2. **Start fast.** The first sound follows the request in about a second or less, on a
   desktop GPU, once the model is loaded.
3. **No gaps.** Sentences follow each other with natural pauses, never with waits.
4. **Remember per page.** Audio once read is saved with its page and plays instantly
   when the same text is read again there, also after a browser restart while the tab
   comes back. It is deleted when the page is closed (decision 0004).
5. **Choose the voice.** All 28 English voices, with a sample of each, filters for
   accent and gender, and a speed setting. Default voice: Sky.
6. **Never read ahead of the user.** No text is generated before the user asks
   (decision 0005).
7. **Stay private.** Selected text and audio never leave the PC.

## What "done" means for a change

- `npm run verify` passes.
- For anything on the read path: tried in the browser on the GPU, and the popup's
  numbers (speed ×, start time) noted in the PR or the plan.
- The docs in `.claude/docs/` still describe what the code does.

## Out of scope

- Chrome and other Chromium browsers (decision 0001).
- Languages other than English (Kokoro's web build has none).
- Word highlighting and reading whole pages without a selection: not wanted for now.
- Phones.
